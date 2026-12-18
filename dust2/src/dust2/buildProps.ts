import * as THREE from "three";
import type { MaterialLibrary } from "./textures";
import type { AnimatedCloth } from "./types";
import { makeBox } from "./geometryHelpers";

export interface BuiltProps {
  group: THREE.Group;
  cloths: AnimatedCloth[];
}

function midY(z: number): number {
  return 0.8 + (1.8 * (z + 14)) / 26;
}

function longY(z: number): number {
  return 0.8 + (1.0 * (z + 18)) / 34;
}

/** Builds a detailed faceted low-poly sedan (for A Car and B Car!) */
function makeLowPolyCar(
  mats: MaterialLibrary,
  bodyColor: string,
  accentRust: string
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.68,
    metalness: 0.22,
    flatShading: true,
  });
  const rustMat = new THREE.MeshStandardMaterial({
    color: accentRust,
    roughness: 0.88,
    metalness: 0.15,
    flatShading: true,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: "#2b383e",
    roughness: 0.35,
    metalness: 0.45,
    flatShading: true,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: "#252322",
    roughness: 0.92,
    flatShading: true,
  });
  const lightMat = new THREE.MeshBasicMaterial({ color: "#f8e8c0" });
  mats.materials.push(bodyMat, rustMat, glassMat, tireMat, lightMat);

  // Lower chassis
  g.add(makeBox(2.25, 0.72, 4.75, bodyMat, 0, 0.68, 0));
  // Subtle rusted rocker panels / fenders
  g.add(makeBox(2.34, 0.24, 4.5, rustMat, 0, 0.42, 0, { cast: false }));
  // Front hood slight slope bevel
  const hood = makeBox(2.05, 0.2, 1.55, bodyMat, 0, 1.06, 1.42);
  hood.rotation.x = 0.08;
  g.add(hood);
  // Rear trunk
  g.add(makeBox(2.05, 0.18, 1.05, bodyMat, 0, 1.06, -1.72));

  // Cabin upper greenhouse (trapezoid via tapered box / cylinder)
  const cabinGeo = new THREE.CylinderGeometry(1.18, 1.45, 0.72, 4);
  cabinGeo.rotateY(Math.PI * 0.25);
  cabinGeo.scale(0.96, 1, 1.25);
  const cabin = new THREE.Mesh(cabinGeo, bodyMat);
  cabin.position.set(0, 1.38, -0.22);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  g.add(cabin);

  // Tinted windshield & rear window planes
  const frontGlass = makeBox(1.64, 0.56, 0.08, glassMat, 0, 1.36, 0.72, { cast: false });
  frontGlass.rotation.x = -0.34;
  g.add(frontGlass);
  const rearGlass = makeBox(1.56, 0.52, 0.08, glassMat, 0, 1.38, -1.16, { cast: false });
  rearGlass.rotation.x = 0.34;
  g.add(rearGlass);
  // Side windows
  g.add(makeBox(1.88, 0.44, 1.52, glassMat, 0, 1.36, -0.22, { cast: false }));

  // Bumpers
  g.add(makeBox(2.2, 0.22, 0.22, mats.ironDark, 0, 0.42, 2.42));
  g.add(makeBox(2.2, 0.22, 0.22, mats.ironDark, 0, 0.42, -2.42));

  // Headlights
  g.add(makeBox(0.42, 0.2, 0.08, lightMat, -0.72, 0.78, 2.38, { cast: false }));
  g.add(makeBox(0.42, 0.2, 0.08, lightMat, 0.72, 0.78, 2.38, { cast: false }));

  // 4 chunky low-poly wheels
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 8);
  wheelGeo.rotateZ(Math.PI * 0.5);
  for (const [wx, wz] of [
    [-1.08, 1.45],
    [1.08, 1.45],
    [-1.08, -1.45],
    [1.08, -1.45],
  ]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.42, wz);
    w.castShadow = true;
    g.add(w);
  }

  return g;
}

/** Iconic bright weathered "Blue" dumpster outside A Long Doors */
function makeBlueDumpster(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  // Main bin body
  g.add(makeBox(2.0, 1.55, 3.3, mats.blueDumpster, 0, 0.92, 0));
  // Side reinforcement ribs
  for (const rz of [-1.05, 0, 1.05]) {
    g.add(makeBox(2.14, 1.25, 0.16, mats.blueDumpster, 0, 0.92, rz, { cast: false }));
  }
  // Top rim collar
  g.add(makeBox(2.18, 0.16, 3.48, mats.ironDark, 0, 1.72, 0));
  // Twin hinged sloped dark plastic/metal lids (one slightly propped!)
  const lid1 = makeBox(1.96, 0.12, 1.55, mats.ironDark, 0, 1.84, -0.82);
  lid1.rotation.z = -0.08;
  g.add(lid1);
  const lid2 = makeBox(1.96, 0.12, 1.55, mats.ironDark, -0.06, 1.94, 0.82);
  lid2.rotation.z = 0.22;
  g.add(lid2);
  // Forklift pockets & caster wheels
  for (const wz of [-1.2, 1.2]) {
    for (const wx of [-0.72, 0.72]) {
      g.add(makeBox(0.24, 0.2, 0.24, mats.ironDark, wx, 0.1, wz, { cast: false }));
    }
  }
  return g;
}

/** Iconic B Site metal & wood scaffolding */
function makeScaffolding(mats: MaterialLibrary, w = 3.6, h = 2.6, d = 1.6): THREE.Group {
  const g = new THREE.Group();
  for (const sx of [-w * 0.5, w * 0.5]) {
    for (const sz of [-d * 0.5, d * 0.5]) {
      g.add(makeBox(0.12, h, 0.12, mats.ironDark, sx, h * 0.5, sz));
    }
  }
  // Wooden plank decks
  g.add(makeBox(w + 0.2, 0.14, d - 0.1, mats.woodDark, 0, h * 0.48, 0));
  g.add(makeBox(w + 0.2, 0.14, d - 0.1, mats.woodDark, 0, h - 0.1, 0));
  // Cross brace
  const brace = makeBox(w * 1.12, 0.08, 0.08, mats.ironDark, 0, h * 0.5, d * 0.5, { cast: false });
  brace.rotation.z = 0.56;
  g.add(brace);
  return g;
}

/** Low-poly stacked sandbag barricade */
function makeSandbagWall(mats: MaterialLibrary, count = 4): THREE.Group {
  const g = new THREE.Group();
  const bagGeo = new THREE.BoxGeometry(0.86, 0.3, 0.48);
  for (let row = 0; row < 2; row++) {
    const n = count - row;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(bagGeo, mats.sandbag);
      m.position.set(
        (i - (n - 1) * 0.5) * 0.88,
        0.15 + row * 0.28,
        (row % 2) * 0.04
      );
      m.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.08;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
  }
  return g;
}

/** Handcrafted stylized low-poly desert palm tree (LOD-friendly) */
export function makePalmTree(
  mats: MaterialLibrary,
  height = 8.5,
  lean = 0.14,
  detailed = true,
  sharedFrondMat?: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = mats.woodDark;
  const frondMat =
    sharedFrondMat ??
    new THREE.MeshStandardMaterial({
      color: "#557a42",
      roughness: 0.86,
      side: THREE.DoubleSide,
      flatShading: true,
    });
  if (!sharedFrondMat) mats.materials.push(frondMat);

  const segs = detailed ? 6 : 3;
  let cx = 0;
  let cy = 0;
  const segH = height / segs;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const rBot = 0.42 * (1 - t * 0.52);
    const rTop = 0.42 * (1 - (t + 1 / segs) * 0.52);
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, segH + 0.12, detailed ? 6 : 5),
      trunkMat
    );
    const tilt = lean * (t + 0.25);
    seg.position.set(cx + Math.sin(tilt) * segH * 0.5, cy + segH * 0.5, 0);
    seg.rotation.z = -tilt;
    seg.castShadow = detailed;
    seg.receiveShadow = true;
    g.add(seg);
    cx += Math.sin(tilt) * segH;
    cy += segH * 0.96;
  }

  // Layered faceted drooping fronds
  const frondCount = detailed ? 8 : 5;
  const crown = new THREE.Group();
  crown.position.set(cx, cy, 0);
  for (let i = 0; i < frondCount; i++) {
    const angle = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.18;
    const fLen = (detailed ? 3.2 : 2.9) + (i % 2) * 0.65;
    const fShape = new THREE.Shape();
    fShape.moveTo(0, 0);
    fShape.lineTo(fLen * 0.35, 0.52);
    fShape.lineTo(fLen * 0.78, 0.3);
    fShape.lineTo(fLen, 0);
    fShape.lineTo(fLen * 0.78, -0.3);
    fShape.lineTo(fLen * 0.35, -0.52);
    fShape.closePath();

    const fGeo = new THREE.ShapeGeometry(fShape, 1);
    fGeo.rotateX(Math.PI * 0.5);
    // Droop tip slightly downward
    const pos = fGeo.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const px = pos.getX(v);
      pos.setY(v, pos.getY(v) - Math.pow(px / fLen, 1.8) * 1.15);
    }
    fGeo.computeVertexNormals();

    const frond = new THREE.Mesh(fGeo, frondMat);
    frond.rotation.y = angle;
    frond.rotation.z = 0.22 + (i % 2) * 0.2;
    frond.castShadow = detailed;
    crown.add(frond);
  }
  g.add(crown);
  return g;
}

/** Graceful sagging overhead catenary wire strung between rooftops */
function makeWire(
  a: [number, number, number],
  b: [number, number, number],
  sag: number,
  mat: THREE.LineBasicMaterial
): THREE.Line {
  const pts: THREE.Vector3[] = [];
  const segs = 10;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = a[0] + (b[0] - a[0]) * t;
    const y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag;
    const z = a[2] + (b[2] - a[2]) * t;
    pts.push(new THREE.Vector3(x, y, z));
  }
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
}

/** Animated waving rooftop desert flag */
function makeFlag(
  mats: MaterialLibrary,
  poleH: number,
  flagW: number,
  flagH: number,
  color: "orange" | "teal" | "cream",
  phase: number,
  cloths: AnimatedCloth[]
): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.09, poleH, 5),
    mats.ironDark
  );
  pole.position.y = poleH * 0.5;
  pole.castShadow = true;
  g.add(pole);

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.wallTrim);
  finial.position.y = poleH + 0.08;
  g.add(finial);

  const fGeo = new THREE.PlaneGeometry(flagW, flagH, 6, 2);
  // Shift so x = 0 attaches directly to pole
  fGeo.translate(flagW * 0.5, 0, 0);
  // Taper tip into a stylish desert pennant swallowtail/wedge
  const pos = fGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = x / flagW;
    pos.setY(i, y * (1 - t * 0.42));
  }
  fGeo.computeVertexNormals();

  const fMat =
    color === "orange"
      ? mats.flagOrange
      : color === "teal"
      ? mats.flagTeal
      : mats.flagCream;
  const cloth = new THREE.Mesh(fGeo, fMat);
  cloth.position.set(0.04, poleH - flagH * 0.62, 0);
  cloth.castShadow = true;
  g.add(cloth);

  cloths.push({
    mesh: cloth,
    basePositions: new Float32Array(fGeo.attributes.position.array),
    width: flagW,
    height: flagH,
    phase,
    axis: "x",
    amplitude: 0.34,
  });

  return g;
}

export function buildDust2Props(
  mats: MaterialLibrary,
  vigaMatrices: THREE.Matrix4[],
  lanternPositions: Array<[number, number, number]>
): BuiltProps {
  const group = new THREE.Group();
  group.name = "Dust2Props";
  const cloths: AnimatedCloth[] = [];

  // Shared palm frond material reuse cache is light; build instanced arrays first
  const dummy = new THREE.Object3D();

  // =========================================================================
  // 1. INSTANCED WOODEN CRATES (all iconic CS2 Dust2 cover boxes + rooftops!)
  // =========================================================================
  // [x, yBottom, z, sx, sy, sz, rotY]
  const crateSpecs: Array<[number, number, number, number, number, number, number?]> = [
    // XBOX (Mid -> Catwalk jump!)
    [0.7, midY(-2.2), -2.2, 2.25, 2.05, 2.25, 0.04],

    // A SITE (Default, Double Stack, Single, Ninja, Goose)
    [24.3, 4.86, -31.7, 2.0, 2.2, 2.0, 0.02],
    [29.5, 4.86, -34.2, 2.1, 1.9, 2.1, -0.05],
    [29.4, 6.76, -34.1, 1.48, 1.35, 1.48, 0.22],
    [24.6, 4.86, -35.1, 1.75, 1.42, 1.75, 0.1],
    [19.4, 4.6, -27.2, 1.9, 1.9, 1.9, 0.0],
    [17.6, 4.6, -26.8, 1.25, 1.15, 1.25, 0.18],
    [35.2, 4.7, -39.2, 1.65, 1.35, 1.65, -0.1],
    [25.6, 0.35, -24.1, 1.25, 1.05, 1.25, 0.05], // Elevator boost

    // A SHORT
    [14.2, 4.6, -11.4, 1.4, 1.25, 1.4, 0.12],

    // A LONG, PIT & LONG DOORS
    [31.5, longY(10.2), 10.2, 1.85, 1.6, 1.85, 0.06],
    [35.8, -0.45, 36.2, 1.75, 1.45, 1.75, 0.24], // Pit cover
    [30.9, 2.3, 33.2, 1.55, 1.35, 1.55, -0.08], // Side Pit
    [21.6, 2.6, 21.8, 1.65, 1.4, 1.65, 0.1], // Inside Long Doors Bedroom
    [22.4, 2.6, 38.0, 1.85, 1.55, 1.85, 0.14], // Outside Long
    [14.6, 3.6, 37.8, 1.6, 1.35, 1.6, -0.15],

    // B SITE (Big Box, Default, Double Stack, Window Boost, Back Plat, Dark, Closet)
    [-33.2, 2.78, -32.2, 2.45, 2.35, 2.4, 0.02],
    [-33.6, 2.78, -29.2, 1.78, 1.55, 1.78, -0.06],
    [-29.0, 2.78, -31.8, 2.0, 1.8, 2.0, 0.04],
    [-29.1, 4.58, -31.7, 1.62, 1.55, 1.62, -0.16],
    [-20.9, 2.6, -29.5, 1.6, 1.35, 1.6, 0.0], // B Window inside boost
    [-17.3, 1.2, -29.5, 1.7, 1.45, 1.7, 0.05], // B Window outside boost
    [-39.6, 4.0, -36.4, 1.9, 1.55, 1.9, 0.08], // Back Plat north
    [-39.5, 4.0, -25.8, 1.7, 1.4, 1.7, -0.12], // Back Plat south
    [-40.2, 2.6, -15.6, 1.85, 1.7, 1.85, 0.05], // Dark corner
    [-21.4, 2.6, -15.6, 1.75, 1.45, 1.75, -0.1], // B Closet

    // UPPER & LOWER TUNNELS (visible inside cutaway!)
    [-36.0, 3.6, 14.0, 1.8, 1.5, 1.8, 0.08],
    [-36.0, 3.6, -8.2, 1.9, 1.65, 1.9, -0.06],
    [-28.0, 3.6, -4.5, 1.55, 1.3, 1.55, 0.14],
    [-16.2, 1.28, -7.2, 1.6, 1.4, 1.6, 0.08],
    [-16.2, 1.36, 1.6, 1.5, 1.25, 1.5, -0.1],

    // MID, TOP MID, CT MID, T SPAWN, OUTSIDE TUNNELS, CT SPAWN
    [-4.0, 5.0, 36.2, 2.0, 1.55, 1.4, 0.0], // Iconic CS2 T Spawn Suicide crate!
    [-11.8, 5.0, 39.8, 1.9, 1.5, 1.9, 0.12],
    [-35.2, 3.9, 29.6, 1.95, 1.65, 1.95, -0.08], // Outside Tunnels T-Plat
    [-35.0, 5.55, 29.5, 1.25, 1.1, 1.25, 0.25],
    [-23.2, 4.1, 38.6, 1.8, 1.45, 1.8, 0.06],
    [-9.5, 2.85, 18.2, 2.0, 1.7, 2.0, 0.08], // Top Mid stack
    [-9.3, 4.55, 18.0, 1.3, 1.15, 1.3, -0.22],
    [5.2, 2.85, 16.8, 1.6, 1.35, 1.6, -0.12], // Top Mid east
    [-4.5, 0.8, -26.4, 2.25, 1.9, 2.15, 0.05], // Iconic CT Mid box!
    [-2.4, 0.8, -26.8, 1.35, 1.2, 1.35, 0.2],
    [-12.6, 0.8, -32.2, 1.9, 1.55, 1.9, -0.08],
    [19.8, 0.0, -23.4, 1.85, 1.45, 1.65, 0.06], // CT Spawn
  ];

  const crateGeo = new THREE.BoxGeometry(1, 1, 1);
  const crateInst = new THREE.InstancedMesh(crateGeo, mats.woodCrate, crateSpecs.length);
  crateInst.castShadow = true;
  crateInst.receiveShadow = true;
  crateSpecs.forEach(([x, y, z, sx, sy, sz, rotY = 0], i) => {
    dummy.position.set(x, y + sy * 0.5, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    crateInst.setMatrixAt(i, dummy.matrix);
  });
  crateInst.instanceMatrix.needsUpdate = true;
  group.add(crateInst);

  // =========================================================================
  // 2. INSTANCED METAL BARRELS (rust-orange, olive, faded blue)
  // =========================================================================
  const barrelGeo = new THREE.CylinderGeometry(0.42, 0.44, 1.18, 9);
  const rustBarrels: Array<[number, number, number]> = [
    [32.9, 4.6, -26.4], // Iconic A Ramp Barrels!
    [33.4, 4.6, -27.7],
    [31.8, longY(8.2), 8.2],
    [38.8, -0.1, 34.0],
    [-28.2, 2.6, -15.6],
    [-38.8, 4.0, -30.5],
    [-1.4, 5.0, 40.4],
    [-34.2, 3.6, -0.5],
    [22.4, 13.48, 6.2], // Rooftop
  ];
  const oliveBarrels: Array<[number, number, number]> = [
    [33.6, 4.6, -26.9],
    [41.2, longY(-10.5), -10.5],
    [-22.6, 2.6, -15.4],
    [-15.8, 1.38, 6.4],
    [18.2, 0.0, -23.6],
    [-10.4, 5.0, 40.6],
    [-22.5, 12.68, -9.2], // Rooftop
  ];
  const blueBarrels: Array<[number, number, number]> = [
    [28.0, 2.6, 29.8],
    [30.5, 2.1, 14.2],
    [-38.6, 4.0, -31.5],
    [-6.2, 0.8, -26.8],
    [11.8, 10.68, -5.0], // Rooftop
  ];

  const addBarrels = (coords: Array<[number, number, number]>, mat: THREE.Material) => {
    const inst = new THREE.InstancedMesh(barrelGeo, mat, coords.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    coords.forEach(([x, y, z], i) => {
      dummy.position.set(x, y + 0.59, z);
      dummy.rotation.set(0, i * 1.1, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  };
  addBarrels(rustBarrels, mats.barrelRust);
  addBarrels(oliveBarrels, mats.barrelOlive);
  addBarrels(blueBarrels, mats.barrelBlue);

  // =========================================================================
  // 3. INSTANCED CLAY POTS & ROOFTOP AC UNITS & TIMBER VIGAS
  // =========================================================================
  const potGeo = new THREE.CylinderGeometry(0.24, 0.2, 0.68, 7);
  const potCoords: Array<[number, number, number]> = [
    [2.8, 5.0, 35.2],
    [-12.8, 5.0, 35.6],
    [-30.2, 3.6, 17.8],
    [-27.8, 3.6, 13.5],
    [15.4, 10.68, 7.8],
    [25.6, 13.48, -11.5],
    [-13.5, 10.28, 28.5],
    [-32.0, 15.28, -43.5],
    [37.2, 4.6, -39.6],
    [-21.5, 2.6, -38.8],
    [6.8, 2.6, 13.2],
  ];
  const potInst = new THREE.InstancedMesh(potGeo, mats.clayPot, potCoords.length);
  potInst.castShadow = true;
  potCoords.forEach(([x, y, z], i) => {
    dummy.position.set(x, y + 0.34, z);
    dummy.rotation.set(0, i * 0.9, 0);
    const s = 0.85 + (i % 3) * 0.18;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    potInst.setMatrixAt(i, dummy.matrix);
  });
  group.add(potInst);

  // Rooftop AC units (gives flat Moroccan roofs great contemporary CS2 detail!)
  const acGeo = new THREE.BoxGeometry(1.45, 0.85, 0.95);
  const acCoords: Array<[number, number, number, number]> = [
    [26.2, 13.48, 3.4, 0.0],
    [19.5, 13.48, 8.2, Math.PI * 0.5],
    [11.8, 10.68, -7.2, 0.0],
    [22.5, 10.28, 16.0, Math.PI * 0.5],
    [-11.5, 10.28, 25.0, 0.0],
    [-19.5, 10.88, 16.5, 0.0],
    [-21.5, 12.68, -10.5, Math.PI * 0.5],
    [-14.2, 9.68, -12.1, 0.0],
    [24.5, 16.58, -43.8, 0.0],
    [35.2, 14.88, -43.8, 0.0],
    [1.8, 15.68, -38.8, 0.0],
    [-26.2, 15.28, -43.8, 0.0],
    [-44.5, 13.88, -22.5, Math.PI * 0.5],
    [45.2, 12.68, -28.0, Math.PI * 0.5],
  ];
  const acInst = new THREE.InstancedMesh(acGeo, mats.metalLight, acCoords.length);
  acInst.castShadow = true;
  acInst.receiveShadow = true;
  acCoords.forEach(([x, y, z, r], i) => {
    dummy.position.set(x, y + 0.425, z);
    dummy.rotation.set(0, r, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    acInst.setMatrixAt(i, dummy.matrix);
  });
  group.add(acInst);

  // Instanced projecting facade timber beams (vigas) collected during buildMap
  if (vigaMatrices.length > 0) {
    const vigaGeo = new THREE.BoxGeometry(0.18, 0.18, 0.72);
    const vigaInst = new THREE.InstancedMesh(vigaGeo, mats.woodDark, vigaMatrices.length);
    vigaInst.castShadow = true;
    vigaMatrices.forEach((m, i) => vigaInst.setMatrixAt(i, m));
    vigaInst.instanceMatrix.needsUpdate = true;
    group.add(vigaInst);
  }

  // =========================================================================
  // 4. HANDCRAFTED HERO LANDMARK PROPS (A Car, B Car, Blue, Scaffolding, Sandbags)
  // =========================================================================
  // Iconic A CAR (dusty sun-bleached cream/white sedan on A Long east sidewalk)
  const aCar = makeLowPolyCar(mats, "#ded2bc", "#a66d46");
  aCar.position.set(39.8, longY(-5.5), -5.5);
  aCar.rotation.y = -0.36;
  group.add(aCar);

  // Iconic B CAR (dusty faded slate-blue & rusted hatchback near B Tunnels!)
  const bCar = makeLowPolyCar(mats, "#7c8f91", "#9b5a34");
  bCar.position.set(-26.4, 2.6, -18.8);
  bCar.rotation.y = 0.62;
  group.add(bCar);

  // Iconic BLUE DUMPSTER outside A Long Doors
  const blue = makeBlueDumpster(mats);
  blue.position.set(30.6, 1.98, 17.6);
  blue.rotation.y = 0.04;
  group.add(blue);

  // B Site & CT Mid Scaffolding
  const bScaff = makeScaffolding(mats, 3.8, 2.8, 1.45);
  bScaff.position.set(-22.5, 2.6, -39.6);
  group.add(bScaff);

  const ctScaff = makeScaffolding(mats, 3.6, 2.6, 1.4);
  ctScaff.position.set(-16.8, 0.8, -33.2);
  group.add(ctScaff);

  // Tactical Sandbag Barricades
  const sbPit = makeSandbagWall(mats, 4);
  sbPit.position.set(37.2, 1.82, 26.2);
  group.add(sbPit);

  const sbTSpawn = makeSandbagWall(mats, 4);
  sbTSpawn.position.set(-8.8, 5.0, 35.0);
  sbTSpawn.rotation.y = 0.12;
  group.add(sbTSpawn);

  const sbCT = makeSandbagWall(mats, 3);
  sbCT.position.set(22.8, 0.0, -23.7);
  sbCT.rotation.y = -0.15;
  group.add(sbCT);

  // =========================================================================
  // 5. WARM GLOWING INTERIOR LANTERNS (Tunnels, Long Doors, CT Underpass)
  // =========================================================================
  const lanternGeo = new THREE.OctahedronGeometry(0.28, 0);
  for (const [lx, ly, lz] of lanternPositions) {
    const cap = makeBox(0.38, 0.16, 0.38, mats.ironDark, lx, ly + 0.24, lz, { cast: false });
    const glow = new THREE.Mesh(lanternGeo, mats.lanternGlow);
    glow.position.set(lx, ly, lz);
    group.add(cap, glow);
  }

  // =========================================================================
  // 6. OVERHEAD CATENARY WIRES (delicate Dust2 urban desert atmosphere!)
  // =========================================================================
  const wireMat = new THREE.LineBasicMaterial({
    color: "#3d3126",
    transparent: true,
    opacity: 0.65,
  });
  mats.materials.push(wireMat);
  group.add(
    makeWire([30, 11.8, -6], [43, 8.2, -3], 1.6, wireMat),
    makeWire([30, 12.2, 6], [43, 8.4, 9], 1.7, wireMat),
    makeWire([8, 10.2, 4], [-10, 10.4, 6], 2.1, wireMat),
    makeWire([8, 10.2, -5], [-18, 11.8, -4], 2.4, wireMat),
    makeWire([-12, 10.4, 18], [8, 9.8, 19], 1.8, wireMat),
    makeWire([-18, 9.8, 28], [-38, 9.2, 30], 1.9, wireMat),
    makeWire([16, 13.8, -33], [43, 12.2, -30], 2.2, wireMat)
  );

  // =========================================================================
  // 7. LOW-POLY PALM TREES (framing iconic Dust2 skyline & oasis edges)
  // =========================================================================
  const frondMat = new THREE.MeshStandardMaterial({
    color: "#557a42",
    roughness: 0.86,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  mats.materials.push(frondMat);
  const palmSpots: Array<[number, number, number, number, number]> = [
    // [x, y, z, height, rotY]
    [-10.6, 2.85, 20.6, 8.2, 0.8], // Top Mid iconic palm silhouette!
    [-36.5, 4.0, 39.8, 9.4, 1.4], // Outside Tunnels corner
    [4.4, 5.0, 40.4, 8.0, 2.4], // T Spawn east corner
    [41.4, 4.6, -39.4, 9.8, 3.8], // Behind Goose / A Site corner
    [-40.8, 4.0, -39.6, 9.0, 0.3], // B Site back-left corner
    [26.6, 2.6, 38.2, 7.6, 5.1], // Outside Long corner
  ];
  for (const [px, py, pz, ph, pr] of palmSpots) {
    const palm = makePalmTree(mats, ph, 0.14, true, frondMat);
    palm.position.set(px, py, pz);
    palm.rotation.y = pr;
    group.add(palm);
  }

  // =========================================================================
  // 8. ANIMATED GENTLY WAVING DESERT FLAGS
  // =========================================================================
  const flagSpots: Array<[number, number, number, "orange" | "teal" | "cream", number]> = [
    [22.5, 21.1, -43.5, "orange", 0.0], // A Site Hotel tower
    [-39.8, 20.2, -43.5, "teal", 1.3], // B Site Watchtower
    [21.8, 17.2, -5.0, "orange", 2.4], // Central East Block penthouse
    [-22.0, 13.0, 1.2, "cream", 3.5], // Central West Bastion
    [-40.0, 12.0, 44.2, "teal", 4.6], // SW Outside Tunnels tower
    [4.2, 16.0, -38.8, "cream", 5.4], // CT Mid north backdrop
  ];
  for (const [fx, fy, fz, col, phase] of flagSpots) {
    const flag = makeFlag(mats, 4.6, 3.1, 1.45, col, phase, cloths);
    flag.position.set(fx, fy, fz);
    // Align with gentle warm desert breeze blowing toward NW
    flag.rotation.y = 0.55;
    group.add(flag);
  }

  return { group, cloths };
}
