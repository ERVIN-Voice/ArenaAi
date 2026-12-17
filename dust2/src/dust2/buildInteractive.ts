import * as THREE from "three";
import { DUST2_LOCATIONS } from "./locations";
import type { LocationCategory } from "./types";

interface MarkerEntry {
  id: string;
  category: LocationCategory;
  group: THREE.Group;
  diamond: THREE.Mesh;
  diamondMat: THREE.MeshStandardMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  stemMat: THREE.MeshBasicMaterial;
  baseY: number;
  baseColor: THREE.Color;
  currentScale: number;
  highlightMeshes: THREE.Mesh[];
  highlightFillMat: THREE.MeshBasicMaterial;
  highlightLineMat: THREE.LineBasicMaterial;
  highlightAlpha: number;
}

interface SiteBeacon {
  outerRing: THREE.Mesh;
  outerMat: THREE.MeshBasicMaterial;
  pulseRing: THREE.Mesh;
  pulseMat: THREE.MeshBasicMaterial;
  phase: number;
}

export interface InteractiveLayer {
  group: THREE.Group;
  markersGroup: THREE.Group;
  raycastTargets: THREE.Object3D[];
  markerWorldAnchors: Map<string, THREE.Vector3>;
  update: (
    time: number,
    dt: number,
    hoveredId: string | null,
    selectedId: string | null
  ) => void;
  setMarkersVisible: (visible: boolean) => void;
  dispose: () => void;
}

function getCategoryColor(cat: LocationCategory, id: string): string {
  if (cat === "bombsite") return "#e86f24";
  if (id === "ct-spawn") return "#6e9e86";
  if (id === "t-spawn") return "#dfa23a";
  if (cat === "tunnel") return "#d39252";
  if (cat === "chokepoint") return "#e28a46";
  return "#f0dec0";
}

function createRoundedBorderLines(
  w: number,
  d: number,
  mat: THREE.LineBasicMaterial
): THREE.LineLoop {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const pts = [
    new THREE.Vector3(-hw, 0.04, -hd),
    new THREE.Vector3(hw, 0.04, -hd),
    new THREE.Vector3(hw, 0.04, hd),
    new THREE.Vector3(-hw, 0.04, hd),
  ];
  return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat);
}

export function buildInteractiveLayer(): InteractiveLayer {
  const group = new THREE.Group();
  group.name = "Dust2Interactive";
  const markersGroup = new THREE.Group();
  group.add(markersGroup);

  const raycastTargets: THREE.Object3D[] = [];
  const markers: MarkerEntry[] = [];
  const markerWorldAnchors = new Map<string, THREE.Vector3>();
  const siteBeacons: SiteBeacon[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const hitboxMat = new THREE.MeshBasicMaterial({
    visible: false,
  });
  disposables.push(hitboxMat);

  const sharedDiamondGeo = new THREE.OctahedronGeometry(0.68, 0);
  sharedDiamondGeo.scale(0.85, 1.35, 0.85);
  const sharedSiteDiamondGeo = new THREE.OctahedronGeometry(0.95, 0);
  sharedSiteDiamondGeo.scale(0.92, 1.38, 0.92);
  const sharedRingGeo = new THREE.RingGeometry(0.85, 1.12, 16);
  sharedRingGeo.rotateX(-Math.PI * 0.5);
  const sharedPinHitGeo = new THREE.SphereGeometry(2.15, 8, 6);
  disposables.push(
    sharedDiamondGeo,
    sharedSiteDiamondGeo,
    sharedRingGeo,
    sharedPinHitGeo
  );

  // =========================================================================
  // 1. SUBTLE PULSING BOMBSITE BEACONS (A SITE & B SITE)
  // =========================================================================
  const siteBeaconSpecs: Array<[number, number, number, number]> = [
    [27.2, 4.93, -32.8, 0.0], // A Site
    [-31.8, 2.85, -30.4, Math.PI], // B Site
  ];
  for (const [bx, by, bz, phase] of siteBeaconSpecs) {
    const outerGeo = new THREE.RingGeometry(4.0, 4.32, 32);
    outerGeo.rotateX(-Math.PI * 0.5);
    const outerMat = new THREE.MeshBasicMaterial({
      color: "#ef7a2c",
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    const outerRing = new THREE.Mesh(outerGeo, outerMat);
    outerRing.position.set(bx, by, bz);
    outerRing.renderOrder = 3;
    group.add(outerRing);

    const pulseGeo = new THREE.RingGeometry(2.8, 3.35, 32);
    pulseGeo.rotateX(-Math.PI * 0.5);
    const pulseMat = new THREE.MeshBasicMaterial({
      color: "#ff9b4f",
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    });
    const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
    pulseRing.position.set(bx, by + 0.02, bz);
    pulseRing.renderOrder = 3;
    group.add(pulseRing);

    disposables.push(outerGeo, outerMat, pulseGeo, pulseMat);
    siteBeacons.push({ outerRing, outerMat, pulseRing, pulseMat, phase });
  }

  // =========================================================================
  // 2. LOCATION MARKERS, HOVER/SELECT HIGHLIGHT PADS & RAYCAST HITBOXES
  // =========================================================================
  for (const loc of DUST2_LOCATIONS) {
    const [mx, my, mz] = loc.position;
    const isSite = loc.category === "bombsite";
    const baseColor = new THREE.Color(getCategoryColor(loc.category, loc.id));

    const mGroup = new THREE.Group();
    mGroup.position.set(mx, my, mz);
    markersGroup.add(mGroup);

    // Floating faceted tactical diamond
    const diamondMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: isSite ? 0.55 : 0.28,
      roughness: 0.35,
      metalness: 0.2,
      flatShading: true,
    });
    const diamond = new THREE.Mesh(
      isSite ? sharedSiteDiamondGeo : sharedDiamondGeo,
      diamondMat
    );
    diamond.renderOrder = 6;
    mGroup.add(diamond);

    // Slender tether stem pointing downward toward the location surface
    const stemH = isSite ? 2.8 : 2.1;
    const stemGeo = new THREE.CylinderGeometry(0.05, 0.02, stemH, 5);
    const stemMat = new THREE.MeshBasicMaterial({
      color: baseColor,
      transparent: true,
      opacity: isSite ? 0.72 : 0.45,
      depthWrite: false,
    });
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = -stemH * 0.5 - (isSite ? 0.85 : 0.6);
    mGroup.add(stem);

    // Subtle horizontal halo ring below diamond
    const ringMat = new THREE.MeshBasicMaterial({
      color: baseColor,
      transparent: true,
      opacity: isSite ? 0.62 : 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(sharedRingGeo, ringMat);
    ring.position.y = isSite ? -1.4 : -1.05;
    ring.scale.setScalar(isSite ? 1.35 : 0.92);
    mGroup.add(ring);

    // Generous invisible pin hitbox (prioritized by proximity in raycaster!)
    const pinHit = new THREE.Mesh(sharedPinHitGeo, hitboxMat);
    pinHit.userData = { locationId: loc.id, priority: 1 };
    mGroup.add(pinHit);
    raycastTargets.push(pinHit);

    // Invisible zone bounding volume for hovering/clicking directly on the map area
    const zoneGeo = new THREE.BoxGeometry(loc.bounds.w, loc.bounds.h, loc.bounds.d);
    const zoneHit = new THREE.Mesh(zoneGeo, hitboxMat);
    zoneHit.position.set(loc.bounds.x, loc.bounds.y, loc.bounds.z);
    zoneHit.userData = { locationId: loc.id, priority: 2 };
    group.add(zoneHit);
    raycastTargets.push(zoneHit);
    disposables.push(diamondMat, stemGeo, stemMat, ringMat, zoneGeo);

    // Subtle hover/selection ground highlight pads
    const highlightFillMat = new THREE.MeshBasicMaterial({
      color: isSite ? "#ef7a2c" : "#f0a254",
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      side: THREE.DoubleSide,
    });
    const highlightLineMat = new THREE.LineBasicMaterial({
      color: "#ffd19a",
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    disposables.push(highlightFillMat, highlightLineMat);

    const highlightMeshes: THREE.Mesh[] = [];
    for (const pad of loc.highlightPads ?? []) {
      const pGeo = new THREE.PlaneGeometry(pad.w, pad.d);
      pGeo.rotateX(-Math.PI * 0.5);
      const pMesh = new THREE.Mesh(pGeo, highlightFillMat);
      pMesh.position.set(pad.x, pad.y, pad.z);
      pMesh.renderOrder = 4;
      pMesh.visible = false;
      const border = createRoundedBorderLines(pad.w, pad.d, highlightLineMat);
      pMesh.add(border);
      group.add(pMesh);
      highlightMeshes.push(pMesh);
      disposables.push(pGeo, border.geometry);
    }

    const anchor = new THREE.Vector3(mx, my + (isSite ? 1.85 : 1.45), mz);
    markerWorldAnchors.set(loc.id, anchor);

    markers.push({
      id: loc.id,
      category: loc.category,
      group: mGroup,
      diamond,
      diamondMat,
      ring,
      ringMat,
      stemMat,
      baseY: my,
      baseColor,
      currentScale: 1,
      highlightMeshes,
      highlightFillMat,
      highlightLineMat,
      highlightAlpha: 0,
    });
  }

  const activeColor = new THREE.Color("#ff9b45");
  const whiteTint = new THREE.Color("#fff3dc");

  const update = (
    time: number,
    dt: number,
    hoveredId: string | null,
    selectedId: string | null
  ) => {
    const smooth = 1 - Math.exp(-dt * 10);

    // Animate bombsite pulsing ground beacons
    for (const b of siteBeacons) {
      const t = (time * 0.45 + b.phase / (Math.PI * 2)) % 1;
      const ease = 1 - Math.pow(1 - t, 2);
      b.pulseRing.scale.setScalar(0.85 + ease * 1.15);
      b.pulseMat.opacity = (1 - t) * 0.52;
      b.outerMat.opacity = 0.34 + Math.sin(time * 2.2 + b.phase) * 0.1;
    }

    // Animate 3D markers & zone highlight pads
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i];
      const isHovered = m.id === hoveredId;
      const isSelected = m.id === selectedId;
      const isSite = m.category === "bombsite";

      const targetScale = isSelected ? 1.42 : isHovered ? 1.28 : 1.0;
      m.currentScale += (targetScale - m.currentScale) * smooth;

      const bobAmp = isHovered || isSelected ? 0.32 : 0.18;
      const bobSpeed = isHovered || isSelected ? 3.6 : 1.9;
      const bob = Math.sin(time * bobSpeed + i * 0.9) * bobAmp;

      m.group.position.y = m.baseY + bob;
      m.diamond.scale.setScalar(m.currentScale);
      m.diamond.rotation.y += dt * (isHovered || isSelected ? 2.4 : 0.75);

      const targetColor = isSelected
        ? activeColor
        : isHovered
        ? whiteTint
        : m.baseColor;
      m.diamondMat.color.lerp(targetColor, smooth);
      m.diamondMat.emissive.lerp(
        isHovered || isSelected ? activeColor : m.baseColor,
        smooth
      );
      m.diamondMat.emissiveIntensity =
        isSelected ? 0.95 : isHovered ? 0.85 : isSite ? 0.5 : 0.24;

      m.ring.scale.setScalar(
        (isSite ? 1.3 : 0.9) *
          m.currentScale *
          (1 + Math.sin(time * 2.6 + i) * 0.08)
      );
      m.ringMat.opacity = isSelected ? 0.92 : isHovered ? 0.82 : isSite ? 0.55 : 0.34;
      m.stemMat.opacity = isSelected ? 0.9 : isHovered ? 0.8 : isSite ? 0.65 : 0.4;

      // Update projected anchor height with gentle bob
      const anchor = markerWorldAnchors.get(m.id);
      if (anchor) {
        anchor.y = m.baseY + bob + (isSite ? 1.95 : 1.5) * m.currentScale;
      }

      // Smoothly fade hover/selection ground highlight pads
      const targetAlpha = isSelected ? 0.22 : isHovered ? 0.16 : 0;
      m.highlightAlpha += (targetAlpha - m.highlightAlpha) * smooth;
      const visible = m.highlightAlpha > 0.008;
      if (visible) {
        m.highlightFillMat.opacity = m.highlightAlpha;
        m.highlightLineMat.opacity = Math.min(0.88, m.highlightAlpha * 3.4);
      }
      for (const hm of m.highlightMeshes) {
        hm.visible = visible;
      }
    }
  };

  const setMarkersVisible = (visible: boolean) => {
    markersGroup.visible = visible;
  };

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  return {
    group,
    markersGroup,
    raycastTargets,
    markerWorldAnchors,
    update,
    setMarkersVisible,
    dispose,
  };
}
