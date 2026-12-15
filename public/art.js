import * as THREE from "./three.module.js";
export function makeWoodCrateTex() {
  var c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  var ctx = c.getContext("2d");
  ctx.fillStyle = "#9c7349";
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = "#5c3f24";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 120);
  ctx.beginPath();
  ctx.moveTo(8, 8);
  ctx.lineTo(120, 120);
  ctx.moveTo(120, 8);
  ctx.lineTo(8, 120);
  ctx.stroke();
  return new THREE.CanvasTexture(c);
}
// Soft armour silhouettes built from tapered segments, with hip pivots for walking.
export function createOperatorMesh(isCT) {
  const g = new THREE.Group();
  const uniform = isCT ? 0x355476 : 0xad6539,
    armor = isCT ? 0x182636 : 0x534135,
    strap = 0x28292a,
    accent = isCT ? 0x4ec9ed : 0xffa13e;
  const materials = new Map();
  function part(parent, geo, x, y, z, color) {
    if (!materials.has(color))
      materials.set(
        color,
        new THREE.MeshStandardMaterial({ color, roughness: 0.78 }),
      );
    const m = new THREE.Mesh(geo, materials.get(color));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function oval(parent, x, y, z, w, h, d, color) {
    let m = part(parent, new THREE.SphereGeometry(1, 12, 8), x, y, z, color);
    m.scale.set(w, h, d);
    return m;
  }
  function pad(parent, x, y, z, w, h, d, color) {
    return part(parent, new THREE.BoxGeometry(w, h, d), x, y, z, color);
  }
  function segment(parent, a, b, r, color) {
    const start = new THREE.Vector3(...a),
      end = new THREE.Vector3(...b),
      v = end.sub(start),
      mid = start.addScaledVector(v, 0.5);
    const m = part(
      parent,
      new THREE.CapsuleGeometry(r, Math.max(0, v.length() - r), 4, 8),
      ...mid.toArray(),
      color,
    );
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
  }
  oval(g, 0, 0.83, 0, 0.245, 0.22, 0.17, uniform);
  part(
    g,
    new THREE.CylinderGeometry(0.318, 0.226, 0.58, 10),
    0,
    1.13,
    0,
    armor,
  ).scale.z = 0.67;
  oval(g, 0, 1.41, 0, 0.24, 0.105, 0.19, strap);
  oval(g, 0, 1.586, 0, 0.157, 0.203, 0.165, strap);
  oval(g, 0, 1.713, 0.005, 0.191, 0.146, 0.197, uniform);
  oval(g, 0, 1.61, -0.134, 0.16, 0.069, 0.067, 0x10141b);
  oval(g, 0, 1.62, -0.158, 0.143, 0.041, 0.051, accent);
  pad(g, 0, 1.692, -0.14, 0.33, 0.036, 0.17, armor);
  pad(g, 0, 1.14, 0.194, 0.37, 0.44, 0.185, armor);
  pad(g, 0, 1.24, 0.29, 0.22, 0.055, 0.015, accent);
  pad(g, 0, 0.88, 0, 0.47, 0.09, 0.33, strap);
  for (const side of [-1, 1]) {
    oval(g, side * 0.164, 1.59, 0, 0.042, 0.086, 0.077, armor);
    pad(g, side * 0.163, 1.29, -0.142, 0.067, 0.29, 0.071, uniform).rotation.z =
      side * -0.21;
    const leg = new THREE.Group();
    g.add(leg);
    leg.position.set(side * 0.135, 0.787, 0);
    g.userData[side < 0 ? "legL" : "legR"] = leg;
    segment(
      leg,
      [0, -0.055, 0],
      [side * 0.028, -0.395, -0.036],
      0.118,
      uniform,
    );
    segment(
      leg,
      [side * 0.028, -0.395, -0.036],
      [side * 0.04, -0.685, 0.012],
      0.092,
      uniform,
    );
    oval(leg, side * 0.028, -0.412, -0.103, 0.096, 0.112, 0.057, armor);
    oval(leg, side * 0.04, -0.707, -0.035, 0.103, 0.09, 0.159, strap);
    const elbow = [side * 0.36, 1.06, -0.16],
      hand = [side > 0 ? 0.13 : 0.07, 1.25, side > 0 ? -0.32 : -0.56];
    segment(g, [side * 0.256, 1.342, 0], elbow, 0.107, uniform);
    segment(g, elbow, hand, 0.08, armor);
    oval(g, ...hand, 0.074, 0.075, 0.082, strap);
    pad(g, side * 0.367, 1.285, -0.05, 0.04, 0.084, 0.11, accent);
  }
  for (let i = -1; i <= 1; i++)
    pad(g, i * 0.125, 1.043, -0.186, 0.112, 0.174, 0.09, strap);
  pad(g, 0.112, 1.313, -0.43, 0.081, 0.096, 0.64, strap);
  const shadow = part(
    g,
    new THREE.CircleGeometry(0.44, 16),
    0,
    0.012,
    0,
    0x141313,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.material.transparent = true;
  shadow.material.opacity = 0.31;
  return g;
}
export function addGloves(group) {
  const cloth = new THREE.MeshStandardMaterial({
      color: 0x514b42,
      roughness: 0.88,
    }),
    rubber = new THREE.MeshStandardMaterial({ color: 0x252a2e }),
    leather = new THREE.MeshStandardMaterial({ color: 0x786347 });
  function oval(x, y, z, w, h, d, mat) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 9), mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    group.add(m);
    return m;
  }
  oval(0.037, -0.153, 0.132, 0.079, 0.072, 0.198, cloth).rotation.x = 0.65;
  oval(0.01, -0.105, 0.054, 0.072, 0.054, 0.068, rubber);
  oval(0.005, -0.061, -0.014, 0.06, 0.055, 0.09, leather);
  for (let i = 0; i < 4; i++)
    oval(-0.016, -0.035 - i * 0.014, -0.065, 0.051, 0.012, 0.022, rubber);
  oval(-0.044, -0.031, 0.001, 0.017, 0.023, 0.061, cloth).rotation.x = -0.21;
}
var gunMetal = new THREE.MeshStandardMaterial({
  color: 0x454b52,
  roughness: 0.35,
  metalness: 0.32,
});
var gunDark = new THREE.MeshStandardMaterial({
  color: 0x111317,
  roughness: 0.55,
  metalness: 0.4,
});
var woodMat = new THREE.MeshStandardMaterial({
  color: 0x6b3e26,
  roughness: 0.7,
});
// A soft bevel catches the sun even when the face is almost edge-on.
function finish(mesh, kind) {
  const { width, height, depth } = mesh.geometry.parameters;
  const radius = Math.min(width, height, depth) * 0.16;
  const inner = new THREE.Vector3(width, height, depth)
      .multiplyScalar(0.5)
      .subScalar(radius),
    min = inner.clone().negate();
  const geometry = new THREE.BoxGeometry(width, height, depth, 6, 6, 16),
    { position, normal } = geometry.attributes;
  const v = new THREE.Vector3(),
    pivot = v.clone();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    pivot.copy(v).clamp(min, inner);
    v.sub(pivot).normalize();
    normal.setXYZ(i, v.x, v.y, v.z);
    v.multiplyScalar(radius).add(pivot);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  mesh.geometry.dispose();
  mesh.geometry = geometry;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#454c53";
  ctx.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 15; i++) {
    ctx.fillStyle = i % 2 ? "#333941" : "#252e36";
    ctx.beginPath();
    const x = i * 55;
    ctx.moveTo(x, 0);
    ctx.lineTo(x - 100, 128);
    ctx.lineTo(x - 55, 128);
    ctx.fill();
  }
  ctx.fillStyle = "#151a1e";
  ctx.fillRect(0, 86, 512, 32);
  ctx.fillRect(0, 9, 512, 5);
  ctx.fillStyle = kind === "pistol" ? "#ffa535" : "#42b5ac";
  ctx.fillRect(0, 83, 512, 4);
  ctx.transform(1, 0, -0.38, 1, 40, 0);
  for (let i = 0; i < 3; i++) ctx.fillRect(268 + i * 21, 0, 11, 82);
  ctx.fillStyle = "#d1d5c8";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("R I F T", 60, 60);
  for (let i = 0; i < 3500; i++) {
    ctx.fillStyle = i % 2 ? "#0002" : "#fff2";
    ctx.fillRect(
      Math.random() * 512,
      Math.random() * 128,
      Math.random() * 5,
      1,
    );
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  mesh.material = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.43,
    metalness: 0.18,
  });
}
export function buildModel(kind) {
  var g = new THREE.Group();
  if (kind === "ak47") {
    var rec = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.075, 0.32),
      gunMetal,
    );
    var brl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.34, 8),
      gunMetal,
    );
    brl.rotation.x = Math.PI / 2;
    brl.position.set(0, 0.015, -0.29);
    var hg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.055, 0.2), woodMat);
    hg.position.set(0, 0.01, -0.19);
    var mag = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.15, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.6 }),
    );
    mag.position.set(0, -0.09, -0.05);
    mag.rotation.x = 0.28;
    g.add(rec, brl, hg, mag);
  } else if (kind === "m4a1") {
    var r2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.072, 0.32),
      gunMetal,
    );
    var sup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.24, 10),
      gunDark,
    );
    sup.rotation.x = Math.PI / 2;
    sup.position.set(0, 0.018, -0.34);
    var hg2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.052, 0.22),
      gunDark,
    );
    hg2.position.set(0, 0.012, -0.18);
    g.add(r2, sup, hg2);
  } else if (kind === "awp") {
    var bd = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.07, 0.38),
      new THREE.MeshStandardMaterial({ color: 0x3f4f38, roughness: 0.6 }),
    );
    var sb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.016, 0.48, 10),
      gunMetal,
    );
    sb.rotation.x = Math.PI / 2;
    sb.position.set(0, 0.02, -0.36);
    var sc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.022, 0.24, 12),
      gunDark,
    );
    sc.rotation.x = Math.PI / 2;
    sc.position.set(0, 0.068, -0.02);
    g.add(bd, sb, sc);
  } else if (kind === "nova") {
    var r3 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 0.28), gunMetal);
    var b3 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.36, 10),
      gunMetal,
    );
    b3.rotation.x = Math.PI / 2;
    b3.position.set(0, 0.02, -0.27);
    var p3 = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.055, 0.14), woodMat);
    p3.position.set(0, -0.015, -0.2);
    g.add(r3, b3, p3);
  } else if (kind === "pistol") {
    var sl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.22), gunMetal);
    sl.position.set(0, 0.02, -0.08);
    var gr = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.06), gunDark);
    gr.position.set(0, -0.04, -0.01);
    gr.rotation.x = 0.22;
    g.add(sl, gr);
  } else if (kind === "knife") {
    var kh = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.035, 0.12), gunDark);
    kh.position.set(0, -0.02, -0.06);
    var blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.035, 0.18),
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.95,
        roughness: 0.15,
      }),
    );
    blade.position.set(0, -0.01, -0.2);
    g.add(kh, blade);
  } else if (kind === "c4") {
    var cb = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.08, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 }),
    );
    cb.position.set(0, -0.02, -0.08);
    var led = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.02, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    led.position.set(0, 0.03, -0.08);
    g.add(cb, led);
  } else {
    // he grenade
    var grn = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x3f4f38, roughness: 0.5 }),
    );
    grn.position.set(0, -0.01, -0.08);
    g.add(grn);
  }
  if (["pistol", "ak47", "m4a1", "awp", "nova"].includes(kind))
    finish(g.children[0], kind);
  return g;
}
