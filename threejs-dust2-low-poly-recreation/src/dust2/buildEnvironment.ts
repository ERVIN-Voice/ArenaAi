import * as THREE from "three";
import type { MaterialLibrary } from "./textures";
import { makeDome, makeRect } from "./geometryHelpers";
import { makePalmTree } from "./buildProps";

export interface BuiltEnvironment {
  group: THREE.Group;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  dustPoints: THREE.Points;
  dustBasePositions: Float32Array;
  dustSpeeds: Float32Array;
  baseSunPos: THREE.Vector3;
  getTerrainHeight: (x: number, z: number) => number;
}

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function getDesertTerrainHeight(x: number, z: number): number {
  // Distance outside the walled Dust2 town rectangle [-48..48, -47..47]
  const dx = Math.max(0, Math.abs(x) - 47.5);
  const dz = Math.max(0, Math.abs(z) - 46.5);
  const edgeDist = Math.hypot(dx, dz);

  if (edgeDist <= 0.01) {
    return -4.6;
  }

  // Smooth ramp from below town walls up into rolling desert floor
  const blend = Math.min(1, edgeDist / 16);
  const smooth = blend * blend * (3 - 2 * blend);

  // Rolling stylized wind-blown dunes
  const dune1 = Math.sin(x * 0.035 + z * 0.022) * 2.2;
  const dune2 = Math.cos(x * 0.018 - z * 0.042 + 1.1) * 1.8;
  const ridge = Math.sin((x + z) * 0.014) * 2.6;
  const radialRise = Math.max(0, (edgeDist - 42) * 0.085);
  // Keep SE camera corridor gently flatter
  const seCalm = x > 0 && z > 20 ? 0.45 : 1.0;

  const natural = -1.4 + (dune1 + dune2 + ridge + radialRise) * seCalm;
  return -4.6 * (1 - smooth) + natural * smooth;
}

/** Creates a custom gradient bright-blue desert sky dome with glowing sun disc */
function createSkyDome(sunDir: THREE.Vector3, mats: MaterialLibrary): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(420, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color("#236fc2") },
      uMidColor: { value: new THREE.Color("#69b0ea") },
      uHorizonColor: { value: new THREE.Color("#f0dcc0") },
      uSunColor: { value: new THREE.Color("#fff4d2") },
      uSunDir: { value: sunDir.clone().normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;
      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.30, h));
        col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));

        // Subtle warm desert sun halo & bright solar disc
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 14.0) * 0.28;
        col += uSunColor * pow(sunAmt, 360.0) * 0.95;

        // Soft pale warm sand below horizon
        if (dir.y < 0.0) {
          col = mix(uHorizonColor, vec3(0.84, 0.70, 0.50), clamp(-dir.y * 4.0, 0.0, 1.0));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  mats.materials.push(skyMat);
  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.renderOrder = -10;
  return mesh;
}

/** Creates a faceted low-poly striated desert mesa wrapped in THREE.LOD */
function createMesaLOD(
  radius: number,
  height: number,
  seed: number,
  rockMat: THREE.Material
): THREE.LOD {
  const lod = new THREE.LOD();

  const buildGeo = (radialSegs: number, heightSegs: number) => {
    const rand = seeded(seed);
    const geo = new THREE.CylinderGeometry(
      radius * 0.56,
      radius * 1.12,
      height,
      radialSegs,
      heightSegs,
      false
    );
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color("#c8935b");
    const cMid = new THREE.Color("#b46e42");
    const cBand = new THREE.Color("#d8a972");
    const cTop = new THREE.Color("#cfa069");
    const tmp = new THREE.Color();

    // Deterministic angular jagged noise so vertical seams remain sealed
    const angleOffsets: number[] = [];
    for (let a = 0; a < radialSegs; a++) {
      angleOffsets.push(0.78 + rand() * 0.44);
    }

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const t = (vy + height * 0.5) / height; // 0 bottom .. 1 top
      const r = Math.hypot(vx, vz);

      if (r > 0.05) {
        const ang = Math.atan2(vz, vx);
        const idx =
          ((Math.round(((ang + Math.PI) / (Math.PI * 2)) * radialSegs) % radialSegs) +
            radialSegs) %
          radialSegs;
        const step = t > 0.42 && t < 0.72 ? 0.86 : 1.0;
        const jitter = angleOffsets[idx] * step * (1 + Math.sin(t * Math.PI * 3 + seed) * 0.08);
        pos.setX(i, vx * jitter);
        pos.setZ(i, vz * jitter);
      }

      // Slight plateau flatness bevel
      if (t > 0.96) {
        pos.setY(i, vy + (rand() - 0.5) * 0.6);
      }

      // Desert sandstone strata vertex colors
      if (t < 0.35) tmp.copy(cLow).lerp(cMid, t / 0.35);
      else if (t < 0.58) tmp.copy(cMid).lerp(cBand, (t - 0.35) / 0.23);
      else if (t < 0.88) tmp.copy(cBand).lerp(cMid, (t - 0.58) / 0.3);
      else tmp.copy(cTop);

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const nonIndexed = geo.toNonIndexed();
    nonIndexed.computeVertexNormals();
    geo.dispose();
    return nonIndexed;
  };

  const hi = new THREE.Mesh(buildGeo(9, 4), rockMat);
  hi.position.y = height * 0.5 - 1.5;
  hi.castShadow = true;
  hi.receiveShadow = true;

  const lo = new THREE.Mesh(buildGeo(6, 2), rockMat);
  lo.position.y = height * 0.5 - 1.5;
  lo.castShadow = false;
  lo.receiveShadow = true;

  lod.addLevel(hi, 0);
  lod.addLevel(lo, 145);
  return lod;
}

/** Iconic slender Moroccan minaret watchtower for Dust2's outer skyline */
function createMinaret(mats: MaterialLibrary, height = 28): THREE.Group {
  const g = new THREE.Group();
  const w = 3.8;
  g.add(makeRect(-w * 0.5, w * 0.5, 0, height * 0.72, -w * 0.5, w * 0.5, mats.wallCream, { tile: 8 }));
  // Gallery balcony ring
  const bw = w + 1.1;
  g.add(
    makeRect(
      -bw * 0.5,
      bw * 0.5,
      height * 0.72,
      height * 0.78,
      -bw * 0.5,
      bw * 0.5,
      mats.wallTrim
    )
  );
  // Teal trim accent band
  g.add(
    makeRect(
      -w * 0.52,
      w * 0.52,
      height * 0.65,
      height * 0.69,
      -w * 0.52,
      w * 0.52,
      mats.shutterTeal,
      { cast: false }
    )
  );
  // Upper lantern shaft
  const lw = w * 0.62;
  g.add(
    makeRect(
      -lw * 0.5,
      lw * 0.5,
      height * 0.78,
      height * 0.92,
      -lw * 0.5,
      lw * 0.5,
      mats.wallOchre
    )
  );
  // Dome crown
  const dome = makeDome(mats, lw * 0.58, true);
  dome.position.y = height * 0.92;
  g.add(dome);
  return g;
}

export function buildEnvironment(
  scene: THREE.Scene,
  mats: MaterialLibrary,
  isMobile: boolean
): BuiltEnvironment {
  const group = new THREE.Group();
  group.name = "Dust2Environment";

  // =========================================================================
  // 1. ATMOSPHERIC HAZE & BRIGHT DESERT SKY DOME
  // =========================================================================
  scene.fog = new THREE.FogExp2("#ead6b8", 0.0032);
  scene.background = new THREE.Color("#ead6b8");

  const baseSunPos = new THREE.Vector3(76, 114, 56);
  group.add(createSkyDome(baseSunPos, mats));

  // =========================================================================
  // 2. LIGHTING RIG (Warm directional sun, blue/sand hemi, cool fill, interior warmth)
  // =========================================================================
  const sunLight = new THREE.DirectionalLight("#fff0d4", 2.75);
  sunLight.position.copy(baseSunPos);
  sunLight.castShadow = true;
  const shadowSize = 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 25;
  sunLight.shadow.camera.far = 260;
  const frustum = 62;
  sunLight.shadow.camera.left = -frustum;
  sunLight.shadow.camera.right = frustum;
  sunLight.shadow.camera.top = frustum;
  sunLight.shadow.camera.bottom = -frustum;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.05;
  sunLight.shadow.radius = 2.2;
  group.add(sunLight);
  group.add(sunLight.target);

  // Cool bright azure sky above + warm bounced golden ochre sand below
  const hemiLight = new THREE.HemisphereLight("#8cc8f8", "#b98047", 0.98);
  group.add(hemiLight);

  // Subtle cool opposite fill light so shaded facets keep sculptural definition
  const fillLight = new THREE.DirectionalLight("#b8daf7", 0.36);
  fillLight.position.set(-72, 48, -64);
  group.add(fillLight);

  // Lightweight warm non-shadowing interior point lights inside tunnels & CT underpass
  const interiorLights: Array<[number, number, number, number, number]> = [
    [-31.8, 6.8, -5.0, 22, 18], // Upper Tunnels north
    [-31.8, 6.8, 10.5, 22, 18], // Upper Tunnels south
    [-21.5, 5.8, 7.5, 20, 15], // Tunnel Stairs
    [-14.0, 4.8, 0.5, 24, 18], // Lower Tunnels
    [24.5, 5.8, 26.0, 18, 15], // Long Doors House
    [13.2, 2.8, -20.5, 22, 16], // CT Spawn underpass
  ];
  for (const [lx, ly, lz, intensity, distance] of interiorLights) {
    const pl = new THREE.PointLight("#ffbd66", intensity, distance, 1.8);
    pl.position.set(lx, ly, lz);
    group.add(pl);
  }

  // =========================================================================
  // 3. FACETED LOW-POLY SURROUNDING DESERT TERRAIN
  // =========================================================================
  const tSize = 520;
  const tSegs = isMobile ? 54 : 76;
  const terrainGeo = new THREE.PlaneGeometry(tSize, tSize, tSegs, tSegs);
  terrainGeo.rotateX(-Math.PI * 0.5);

  const tPos = terrainGeo.attributes.position;
  const tColors = new Float32Array(tPos.count * 3);
  const cSandLight = new THREE.Color("#e4c28d");
  const cSandOchre = new THREE.Color("#cf9e63");
  const cSandDeep = new THREE.Color("#b9814c");
  const tmp = new THREE.Color();

  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    const y = getDesertTerrainHeight(x, z);
    tPos.setY(i, y);

    const hNorm = Math.min(1, Math.max(0, (y + 2.5) / 14));
    tmp.copy(cSandOchre).lerp(cSandLight, Math.sin(x * 0.03 + z * 0.02) * 0.4 + 0.5);
    tmp.lerp(cSandDeep, hNorm * 0.55);
    tColors[i * 3] = tmp.r;
    tColors[i * 3 + 1] = tmp.g;
    tColors[i * 3 + 2] = tmp.b;
  }
  terrainGeo.setAttribute("color", new THREE.BufferAttribute(tColors, 3));
  const flatTerrainGeo = terrainGeo.toNonIndexed();
  flatTerrainGeo.computeVertexNormals();
  terrainGeo.dispose();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
    flatShading: true,
  });
  mats.materials.push(terrainMat);

  const terrain = new THREE.Mesh(flatTerrainGeo, terrainMat);
  terrain.receiveShadow = true;
  group.add(terrain);

  // Subtle decorative sandstone curb collar hugging the outer base of Dust2
  group.add(makeRect(-49.2, 49.2, -3.5, -1.35, -48.2, 48.2, mats.wallPlinth, { cast: false }));

  // =========================================================================
  // 4. ROCKY DESERT MESAS & BUTTES (LOD-enabled, vertex-colored strata)
  // =========================================================================
  const rockMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
    flatShading: true,
  });
  mats.materials.push(rockMat);

  // [x, z, radius, height, rotY] — dramatic ring keeping SE overview corridor open!
  const mesaSpecs: Array<[number, number, number, number, number]> = [
    // North backdrop behind B Site, CT Mid & A Site
    [-72, -88, 22, 34, 0.4],
    [-22, -104, 28, 42, 1.1],
    [34, -96, 24, 38, 2.3],
    [82, -78, 20, 30, 0.9],
    [-112, -52, 24, 32, 1.7],
    // West cliffs behind B Site & Tunnels
    [-92, -6, 19, 26, 0.2],
    [-98, 46, 22, 28, 2.8],
    [-68, 92, 18, 21, 1.5],
    // East rocky outcroppings behind A Long (placed wide so A Long stays sunlit)
    [98, -26, 20, 27, 2.1],
    [108, 24, 18, 22, 0.6],
    // Distant outer peaks for cinematic horizon depth
    [-148, -120, 38, 56, 0.7],
    [12, -162, 44, 62, 1.9],
    [138, -118, 36, 52, 2.9],
    [-156, 22, 34, 46, 0.3],
    [156, -12, 32, 44, 1.4],
    [-18, 128, 22, 18, 2.2],
  ];
  mesaSpecs.forEach(([mx, mz, mr, mh, rot], i) => {
    const mesa = createMesaLOD(mr, mh, 700 + i * 37, rockMat);
    mesa.position.set(mx, getDesertTerrainHeight(mx, mz), mz);
    mesa.rotation.y = rot;
    group.add(mesa);
  });

  // =========================================================================
  // 5. OUTER MOROCCAN KASBAH SKYLINE (Minarets & distant village blocks)
  // =========================================================================
  // Iconic Dust2 towering minaret behind A Site / A Long northeast skyline!
  const minaretA = createMinaret(mats, 31);
  minaretA.position.set(53, getDesertTerrainHeight(53, -46) - 1, -46);
  group.add(minaretA);

  // Secondary minaret behind B Site northwest skyline
  const minaretB = createMinaret(mats, 25);
  minaretB.position.set(-54, getDesertTerrainHeight(-54, -49) - 1, -49);
  group.add(minaretB);

  // Outer simplified kasbah houses clustered organically outside the walls
  const outerHouses: Array<[number, number, number, number, number, "cream" | "ochre" | "terra", boolean]> = [
    [52, -32, 8.5, 11, 10, "ochre", true],
    [54, -18, 7.5, 8.5, 9, "cream", false],
    [16, -54, 11, 12.5, 9, "terra", true],
    [-2, -52, 10, 11, 8.5, "cream", false],
    [-28, -55, 12, 13, 9.5, "ochre", true],
    [-56, -32, 9, 11.5, 11, "cream", false],
    [-55, -8, 8.5, 9.5, 10, "terra", true],
    [-53, 18, 9, 8.5, 9.5, "ochre", false],
    [-24, 52, 10, 8.0, 7.5, "ochre", false],
    [8, 50, 8.5, 7.2, 6.8, "cream", true],
  ];
  for (const [hx, hz, hw, hh, hd, tone, hasDome] of outerHouses) {
    const mat =
      tone === "terra" ? mats.wallTerra : tone === "ochre" ? mats.wallOchre : mats.wallCream;
    const base = getDesertTerrainHeight(hx, hz) - 1.8;
    const house = makeRect(
      hx - hw * 0.5,
      hx + hw * 0.5,
      base,
      base + hh,
      hz - hd * 0.5,
      hz + hd * 0.5,
      mat,
      { tile: 8 }
    );
    group.add(house);
    group.add(
      makeRect(
        hx - hw * 0.5 - 0.2,
        hx + hw * 0.5 + 0.2,
        base + hh,
        base + hh + 0.35,
        hz - hd * 0.5 - 0.2,
        hz + hd * 0.5 + 0.2,
        mats.wallTrim
      )
    );
    if (hasDome) {
      const d = makeDome(mats, Math.min(hw, hd) * 0.28, tone !== "cream");
      d.position.set(hx, base + hh + 0.35, hz);
      group.add(d);
    }
  }

  // Outer oasis palm trees (LOD-wrapped)
  const sharedFrondMat = new THREE.MeshStandardMaterial({
    color: "#577b43",
    roughness: 0.86,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  mats.materials.push(sharedFrondMat);

  const outerPalms: Array<[number, number, number]> = [
    [51, -8, 10.2],
    [53, 8, 8.8],
    [50, 28, 9.4],
    [36, -54, 11.2],
    [-12, -52, 10.4],
    [-48, -56, 10.8],
    [-54, 4, 9.6],
    [-52, 34, 9.0],
    [-34, 52, 8.6],
    [-6, 51, 8.2],
    [22, 48, 8.4],
  ];
  outerPalms.forEach(([px, pz, ph], i) => {
    const lod = new THREE.LOD();
    lod.addLevel(makePalmTree(mats, ph, 0.16, true, sharedFrondMat), 0);
    lod.addLevel(makePalmTree(mats, ph, 0.16, false, sharedFrondMat), 125);
    lod.position.set(px, getDesertTerrainHeight(px, pz) - 0.4, pz);
    lod.rotation.y = i * 1.37;
    group.add(lod);
  });

  // =========================================================================
  // 6. INSTANCED OUTER DESERT BOULDERS & DRY SCRUB TUFTS
  // =========================================================================
  const rand = seeded(909);
  const boulderGeo = new THREE.DodecahedronGeometry(1, 0);
  const boulderMat = new THREE.MeshStandardMaterial({
    color: "#bd8350",
    roughness: 0.93,
    flatShading: true,
  });
  mats.materials.push(boulderMat);

  const boulderCount = isMobile ? 48 : 84;
  const boulderInst = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderCount);
  boulderInst.castShadow = true;
  boulderInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let placed = 0;
  while (placed < boulderCount) {
    const ang = rand() * Math.PI * 2;
    const dist = 58 + rand() * 98;
    const bx = Math.cos(ang) * dist;
    const bz = Math.sin(ang) * dist;
    if (Math.abs(bx) < 55 && Math.abs(bz) < 54) continue;
    const by = getDesertTerrainHeight(bx, bz);
    const sx = 1.4 + rand() * 4.2;
    const sy = 0.8 + rand() * 2.4;
    const sz = 1.4 + rand() * 3.8;
    dummy.position.set(bx, by + sy * 0.25, bz);
    dummy.rotation.set(rand() * 0.6, rand() * Math.PI * 2, rand() * 0.6);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    boulderInst.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  group.add(boulderInst);

  // Dry low-poly desert scrub tufts
  const scrubGeo = new THREE.ConeGeometry(0.65, 1.15, 5);
  const scrubMat = new THREE.MeshStandardMaterial({
    color: "#7c7b46",
    roughness: 0.95,
    flatShading: true,
  });
  mats.materials.push(scrubMat);
  const scrubCount = isMobile ? 40 : 72;
  const scrubInst = new THREE.InstancedMesh(scrubGeo, scrubMat, scrubCount);
  placed = 0;
  while (placed < scrubCount) {
    const ang = rand() * Math.PI * 2;
    const dist = 52 + rand() * 68;
    const sx = Math.cos(ang) * dist;
    const sz = Math.sin(ang) * dist;
    if (Math.abs(sx) < 51 && Math.abs(sz) < 50) continue;
    const sy = getDesertTerrainHeight(sx, sz);
    const sc = 0.6 + rand() * 1.1;
    dummy.position.set(sx, sy + 0.4 * sc, sz);
    dummy.rotation.set(0.15, rand() * Math.PI * 2, 0.12);
    dummy.scale.set(sc * 1.2, sc * 0.85, sc * 1.2);
    dummy.updateMatrix();
    scrubInst.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  group.add(scrubInst);

  // =========================================================================
  // 7. FLOATING SUNLIT ATMOSPHERIC DUST PARTICLES
  // =========================================================================
  const dustCount = isMobile ? 200 : 380;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustBasePositions = new Float32Array(dustCount * 3);
  const dustSpeeds = new Float32Array(dustCount * 3);

  for (let i = 0; i < dustCount; i++) {
    const dx = (rand() - 0.5) * 116;
    const dy = 2.0 + rand() * 22.0;
    const dz = (rand() - 0.5) * 116;
    dustPositions[i * 3] = dx;
    dustPositions[i * 3 + 1] = dy;
    dustPositions[i * 3 + 2] = dz;
    dustBasePositions[i * 3] = dx;
    dustBasePositions[i * 3 + 1] = dy;
    dustBasePositions[i * 3 + 2] = dz;

    dustSpeeds[i * 3] = 0.35 + rand() * 0.75; // drift X
    dustSpeeds[i * 3 + 1] = 0.4 + rand() * 0.8; // bob freq
    dustSpeeds[i * 3 + 2] = rand() * Math.PI * 2; // phase
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    map: mats.dustSprite,
    size: 0.78,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: "#ffe7bd",
  });
  mats.materials.push(dustMat);
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  return {
    group,
    sunLight,
    hemiLight,
    dustPoints,
    dustBasePositions,
    dustSpeeds,
    baseSunPos,
    getTerrainHeight: getDesertTerrainHeight,
  };
}
