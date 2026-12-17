import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createMaterialLibrary, type MaterialLibrary } from "./textures";
import { buildDust2Map } from "./buildMap";
import { buildDust2Props } from "./buildProps";
import { buildEnvironment, type BuiltEnvironment } from "./buildEnvironment";
import { buildInteractiveLayer, type InteractiveLayer } from "./buildInteractive";
import { mergeStaticMeshes } from "./geometryHelpers";
import { DUST2_LOCATIONS, LOCATION_BY_ID, OVERVIEW_CAMERA } from "./locations";
import type {
  AnimatedCloth,
  CameraTelemetry,
  CutawayEntry,
  EngineCallbacks,
} from "./types";

interface CameraTransition {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endTarget: THREE.Vector3;
  elapsed: number;
  duration: number;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export class Dust2Engine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private mats: MaterialLibrary;
  private env: BuiltEnvironment;
  private interactive: InteractiveLayer;
  private cloths: AnimatedCloth[];
  private cutaways: CutawayEntry[];
  private cutawayMats: THREE.Material[];

  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2(-99, -99);
  private pointerDownPos = { x: 0, y: 0 };
  private isPointerInside = false;
  private isDragging = false;
  private pointerDirty = false;

  private hoveredId: string | null = null;
  private selectedId: string | null = null;
  private manualCutaway = false;
  private cutawayProgress = 0;
  private markersVisible = true;
  private lastCastShadowState = true;

  private transition: CameraTransition | null = null;
  private rafId = 0;
  private lastTime = performance.now();
  private elapsedTotal = 0;
  private disposed = false;

  private labelElements = new Map<string, HTMLElement>();
  private projVec = new THREE.Vector3();
  private lastTelemetry: CameraTelemetry = {
    x: 0,
    z: 0,
    yaw: 0,
    targetX: 0,
    targetZ: 0,
    distance: 120,
  };
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const isMobile = Math.min(width, height) < 768 || navigator.maxTouchPoints > 1;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.cursor = "grab";
    container.appendChild(this.renderer.domElement);

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.8, 680);
    const initial = this.getResponsiveOverview(width, height);
    this.camera.position.copy(initial.position);

    // OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(initial.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.95;
    this.controls.panSpeed = 0.85;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 12;
    this.controls.maxDistance = isMobile ? 195 : 165;
    this.controls.maxPolarAngle = Math.PI * 0.472;
    this.controls.minPolarAngle = 0.14;
    this.controls.update();

    this.controls.addEventListener("start", () => {
      this.transition = null;
      this.isDragging = true;
    });
    this.controls.addEventListener("end", () => {
      this.isDragging = false;
      this.pointerDirty = true;
    });

    // Build shared materials & world
    this.mats = createMaterialLibrary();
    this.env = buildEnvironment(this.scene, this.mats, isMobile);
    mergeStaticMeshes(this.env.group, new Set());
    this.scene.add(this.env.group);

    const builtMap = buildDust2Map(this.mats);
    this.cutaways = builtMap.cutaways;
    const cutawaySet = new Set<THREE.Object3D>(this.cutaways.map((c) => c.object));
    mergeStaticMeshes(builtMap.group, cutawaySet);
    for (const c of this.cutaways) {
      mergeStaticMeshes(c.object, new Set());
    }
    this.scene.add(builtMap.group);
    const matSet = new Set<THREE.Material>();
    for (const c of this.cutaways) {
      for (const m of c.materials) matSet.add(m);
    }
    this.cutawayMats = Array.from(matSet);

    const builtProps = buildDust2Props(
      this.mats,
      builtMap.vigaMatrices,
      builtMap.lanternPositions
    );
    this.cloths = builtProps.cloths;
    const clothSet = new Set<THREE.Object3D>(this.cloths.map((c) => c.mesh));
    mergeStaticMeshes(builtProps.group, clothSet);
    this.scene.add(builtProps.group);

    this.interactive = buildInteractiveLayer();
    this.scene.add(this.interactive.group);

    // Events
    const dom = this.renderer.domElement;
    dom.addEventListener("pointermove", this.handlePointerMove);
    dom.addEventListener("pointerdown", this.handlePointerDown);
    dom.addEventListener("pointerup", this.handlePointerUp);
    dom.addEventListener("pointerleave", this.handlePointerLeave);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Emit initial telemetry & begin render loop
    this.emitTelemetry(true);
    this.lastTime = performance.now();
    this.animate(this.lastTime);
  }

  private getResponsiveOverview(w: number, h: number) {
    const aspect = w / Math.max(1, h);
    const scale = aspect < 1.1 ? Math.min(1.62, 1.18 / Math.max(0.55, aspect)) : 1.0;
    const target = new THREE.Vector3(...OVERVIEW_CAMERA.target);
    const basePos = new THREE.Vector3(...OVERVIEW_CAMERA.position);
    const offset = basePos.sub(target).multiplyScalar(scale);
    return { position: target.clone().add(offset), target };
  }

  public registerLabelElement(id: string, el: HTMLElement | null) {
    if (el) {
      this.labelElements.set(id, el);
    } else {
      this.labelElements.delete(id);
    }
  }

  public setManualCutaway(active: boolean) {
    this.manualCutaway = active;
  }

  public setMarkersVisible(visible: boolean) {
    this.markersVisible = visible;
    this.interactive.setMarkersVisible(visible);
    if (!visible) {
      for (const el of this.labelElements.values()) {
        el.style.opacity = "0";
      }
    }
  }

  public setExternalHover(id: string | null) {
    if (this.hoveredId !== id) {
      this.hoveredId = id;
    }
  }

  public selectLocation(id: string | null, moveCamera = true) {
    const loc = id ? LOCATION_BY_ID[id] ?? null : null;
    this.selectedId = loc ? loc.id : null;
    this.callbacks.onSelectChange(this.selectedId);

    if (loc && moveCamera) {
      this.startTransition(
        new THREE.Vector3(...loc.cameraPos),
        new THREE.Vector3(...loc.cameraTarget),
        0.95
      );
    }
  }

  public resetCamera(clearSelection = true) {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const ov = this.getResponsiveOverview(w, h);
    this.startTransition(ov.position, ov.target, 0.95);
    if (clearSelection && this.selectedId !== null) {
      this.selectedId = null;
      this.callbacks.onSelectChange(null);
    }
  }

  private startTransition(
    endPos: THREE.Vector3,
    endTarget: THREE.Vector3,
    duration = 0.9
  ) {
    this.transition = {
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
      elapsed: 0,
      duration,
    };
  }

  private updatePointerNDC(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerMove = (e: PointerEvent) => {
    this.isPointerInside = true;
    this.updatePointerNDC(e);
    if (!this.isDragging) {
      this.pointerDirty = true;
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
    this.updatePointerNDC(e);
  };

  private handlePointerUp = (e: PointerEvent) => {
    // Only treat as a click/tap if the user didn't drag-orbit/pan
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );
    if (dist > 6 || (e.pointerType === "mouse" && e.button !== 0)) return;

    this.updatePointerNDC(e);
    const hitId = this.pickLocation();
    if (hitId) {
      this.selectLocation(hitId, true);
    }
  };

  private handlePointerLeave = () => {
    this.isPointerInside = false;
    this.pointerDirty = false;
    if (this.hoveredId !== null) {
      this.hoveredId = null;
      this.renderer.domElement.style.cursor = "grab";
      this.callbacks.onHoverChange(null);
    }
  };

  private pickLocation(): string | null {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(
      this.interactive.raycastTargets,
      false
    );
    if (hits.length === 0) return null;

    // Prefer direct 3D marker pin hits when markers are visible
    if (this.markersVisible) {
      for (const h of hits) {
        if (h.object.userData?.priority === 1 && h.object.userData?.locationId) {
          return h.object.userData.locationId as string;
        }
      }
    }
    for (const h of hits) {
      if (h.object.userData?.priority === 2 && h.object.userData?.locationId) {
        return h.object.userData.locationId as string;
      }
    }
    return null;
  }

  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private updateClothAnimation(time: number) {
    for (const c of this.cloths) {
      const pos = c.mesh.geometry.attributes.position;
      const base = c.basePositions;
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const pinFactor = Math.min(1, Math.max(0, bx / c.width));
        const wave =
          Math.sin(time * 3.1 - bx * 1.45 + c.phase) * c.amplitude * pinFactor +
          Math.sin(time * 5.2 - bx * 2.3 + by * 1.2 + c.phase) * 0.08 * pinFactor;
        pos.setZ(i, wave);
        pos.setY(i, by + Math.sin(time * 2.4 + bx + c.phase) * 0.05 * pinFactor);
      }
      pos.needsUpdate = true;
    }
  }

  private updateDustParticles(time: number) {
    const pos = this.env.dustPoints.geometry.attributes.position;
    const base = this.env.dustBasePositions;
    const spd = this.env.dustSpeeds;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      const drift = spd[i * 3];
      const freq = spd[i * 3 + 1];
      const phase = spd[i * 3 + 2];
      const wx = ((bx + time * drift + 58) % 116 + 116) % 116 - 58;
      const wz = ((bz - time * drift * 0.55 + 58) % 116 + 116) % 116 - 58;
      const wy = by + Math.sin(time * freq + phase) * 0.75;
      pos.setXYZ(i, wx, wy, wz);
    }
    pos.needsUpdate = true;
  }

  private updateCutawayRoofs(dt: number) {
    const selectedNeeds = this.selectedId
      ? Boolean(LOCATION_BY_ID[this.selectedId]?.needsCutaway)
      : false;
    const target = this.manualCutaway || selectedNeeds ? 1 : 0;
    const diff = target - this.cutawayProgress;
    if (Math.abs(diff) < 0.002) {
      this.cutawayProgress = target;
    } else {
      this.cutawayProgress += diff * (1 - Math.exp(-dt * 6.5));
    }

    const eased = easeInOutCubic(this.cutawayProgress);
    const visible = this.cutawayProgress < 0.96;
    const shouldCast = this.cutawayProgress < 0.25;

    for (const m of this.cutawayMats) {
      m.opacity = Math.max(0, 1 - eased * 1.12);
      m.depthWrite = this.cutawayProgress < 0.15;
    }

    for (const entry of this.cutaways) {
      entry.object.visible = visible;
      if (visible) {
        entry.object.position.y = entry.baseY + eased * entry.liftHeight;
      }
      if (shouldCast !== this.lastCastShadowState) {
        entry.object.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = shouldCast;
          }
        });
      }
    }
    this.lastCastShadowState = shouldCast;
  }

  private updateProjectedLabels(camDist: number) {
    if (!this.markersVisible) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;

    for (const loc of DUST2_LOCATIONS) {
      const el = this.labelElements.get(loc.id);
      if (!el) continue;
      const anchor = this.interactive.markerWorldAnchors.get(loc.id);
      if (!anchor) continue;

      this.projVec.copy(anchor).project(this.camera);
      const inFront = this.projVec.z >= -1 && this.projVec.z <= 1;
      const sx = (this.projVec.x * 0.5 + 0.5) * w;
      const sy = (-this.projVec.y * 0.5 + 0.5) * h;
      const onScreen = inFront && sx > -60 && sx < w + 60 && sy > -40 && sy < h + 40;

      if (!onScreen) {
        el.style.opacity = "0";
        continue;
      }

      const isActive = loc.id === this.hoveredId || loc.id === this.selectedId;
      const isSite = loc.category === "bombsite";
      let opacity = 0;

      if (isActive) {
        opacity = 1;
      } else if (isSite) {
        opacity = 0.94;
      } else {
        // Reveal location labels smoothly as user zooms in!
        const globalZoomAlpha = Math.min(1, Math.max(0, (98 - camDist) / 28));
        const localDist = this.camera.position.distanceTo(anchor);
        const localAlpha = Math.min(1, Math.max(0, (66 - localDist) / 22));
        opacity = Math.max(globalZoomAlpha * 0.9, localAlpha * 0.94);
      }

      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.opacity = opacity.toFixed(3);
    }
  }

  private emitTelemetry(force = false) {
    const t = this.controls.target;
    const p = this.camera.position;
    const dx = t.x - p.x;
    const dz = t.z - p.z;
    // yaw = 0 when looking North (-Z), positive clockwise toward East (+X)
    const yaw = Math.atan2(dx, -dz);
    const distance = p.distanceTo(t);

    const prev = this.lastTelemetry;
    if (
      force ||
      Math.abs(p.x - prev.x) > 0.08 ||
      Math.abs(p.z - prev.z) > 0.08 ||
      Math.abs(yaw - prev.yaw) > 0.012 ||
      Math.abs(distance - prev.distance) > 0.1
    ) {
      this.lastTelemetry = {
        x: p.x,
        z: p.z,
        yaw,
        targetX: t.x,
        targetZ: t.z,
        distance,
      };
      this.callbacks.onTelemetry(this.lastTelemetry);
    }
  }

  private animate = (now: number) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsedTotal += dt;
    const time = this.elapsedTotal;

    // 1. Smooth camera fly-to transition
    if (this.transition) {
      this.transition.elapsed += dt;
      const t = Math.min(1, this.transition.elapsed / this.transition.duration);
      const e = easeInOutCubic(t);
      this.camera.position.lerpVectors(
        this.transition.startPos,
        this.transition.endPos,
        e
      );
      this.controls.target.lerpVectors(
        this.transition.startTarget,
        this.transition.endTarget,
        e
      );
      if (t >= 1) {
        this.transition = null;
      }
    }

    // 2. OrbitControls update + ground/bounds clipping prevention
    this.controls.update();
    this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x, -46, 46);
    this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z, -46, 46);
    this.controls.target.y = THREE.MathUtils.clamp(this.controls.target.y, 0.8, 14);
    const groundH = this.env.getTerrainHeight(
      this.camera.position.x,
      this.camera.position.z
    );
    const minCamY = Math.max(2.8, groundH + 2.4);
    if (this.camera.position.y < minCamY) {
      this.camera.position.y = minCamY;
    }

    // 3. Throttled pointer raycast when pointer moved and not dragging
    if (this.pointerDirty && this.isPointerInside && !this.isDragging) {
      this.pointerDirty = false;
      const hitId = this.pickLocation();
      if (hitId !== this.hoveredId) {
        this.hoveredId = hitId;
        this.renderer.domElement.style.cursor = hitId ? "pointer" : "grab";
        this.callbacks.onHoverChange(hitId);
      }
    }

    // 4. Subtle sunlight & ambient atmospheric breathing
    const sunShift = Math.sin(time * 0.14);
    this.env.sunLight.position.set(
      this.env.baseSunPos.x + sunShift * 2.2,
      this.env.baseSunPos.y + Math.cos(time * 0.11) * 1.4,
      this.env.baseSunPos.z - sunShift * 1.6
    );
    this.env.sunLight.intensity = 2.72 + Math.sin(time * 0.22) * 0.08;
    this.env.hemiLight.intensity = 0.98 + Math.cos(time * 0.18) * 0.03;

    // 5. Animate flags, dust particles, cutaway roofs & interactive markers
    this.updateClothAnimation(time);
    this.updateDustParticles(time);
    this.updateCutawayRoofs(dt);
    this.interactive.update(time, dt, this.hoveredId, this.selectedId);

    // 6. Update projected 2D labels & minimap camera cone
    const camDist = this.camera.position.distanceTo(this.controls.target);
    this.updateProjectedLabels(camDist);
    this.emitTelemetry(false);

    // 7. Render
    this.renderer.render(this.scene, this.camera);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener("pointermove", this.handlePointerMove);
    dom.removeEventListener("pointerdown", this.handlePointerDown);
    dom.removeEventListener("pointerup", this.handlePointerUp);
    dom.removeEventListener("pointerleave", this.handlePointerLeave);
    this.controls.dispose();
    this.interactive.dispose();

    // Dispose all scene geometries cleanly
    const disposedGeos = new Set<THREE.BufferGeometry>();
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
        disposedGeos.add(mesh.geometry);
        mesh.geometry.dispose();
      }
    });
    this.mats.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
