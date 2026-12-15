import * as THREE from "./three.module.js";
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
import { RoundedBoxGeometry } from "./geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "./utils/BufferGeometryUtils.js";

// Original arcade props. All sizes are local scene coordinates.
const palettes = [
  [0xfeb040, 0xffda85, 0x384658],
  [0x13beb1, 0x8effe9, 0xe5e7dc],
  [0xdf402a, 0xffad49, 0x566170],
  null,
  null,
  [0x568cf1, 0x8cffff, 0xe1e8ec],
  [0xb54ade, 0xff97ec, 0x555678],
  [0xe4bd6c, 0xffedb0, 0x36313c],
  [0xec6821, 0xffc540, 0x394451],
  [0x15b6c8, 0x99ffff, 0xd9eaf2],
  [0xdf512b, 0x68fec4, 0x414850],
  [0x6bb916, 0xc7ff24, 0x374456],
  [0xe37322, 0xffce58, 0xfff6ce],
  [0xe23a9b, 0x76f4ff, 0x473589],
];
const shell = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.46,
  metalness: 0.22,
});
const luminous = new THREE.MeshBasicMaterial({ vertexColors: true });
const templates = new Map();
export const modelIds = palettes.flatMap((palette, id) =>
  palette ? [id] : [],
);
export function buildModel(id) {
  if (!templates.has(id)) templates.set(id, createProp(id));
  return templates.get(id).clone();
}
function createProp(id) {
  const group = new THREE.Group(),
    solid = [],
    lights = [];
  const [paint, neon, ceramic] = palettes[id];
  const dark = 0x1c2330,
    rubber = 0x10131d,
    edge = 0x75818c;
  function add(geo, color, x, y, z, rx = 0, ry = 0, rz = 0) {
    if (geo.index) geo = geo.toNonIndexed();
    geo.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const tint = new THREE.Color(color),
      rgb = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    geo.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
    (color === neon ? lights : solid).push(geo);
  }
  function tile(color, x, y, z, w, h, d, r = 0.004, rx = 0) {
    add(new RoundedBoxGeometry(w, h, d, 1, r), color, x, y, z, rx);
  }
  function disc(color, y, z, r, depth) {
    add(
      new THREE.CylinderGeometry(r, r, depth, 20),
      color,
      0,
      y,
      z,
      Math.PI / 2,
    );
  }
  function bands(y, z, w, h, n, step, color) {
    for (let j = 0; j < n; j++)
      tile(color, 0, y, z - j * step, w, h, 0.007, 0.002);
  }
  function emblems(width, y, z) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        tile(
          j === 0 ? neon : paint,
          s * width,
          y,
          z - j * 0.014,
          0.003,
          0.029,
          0.007,
          0.001,
          -0.36,
        );
      for (let j = 0; j < 2; j++)
        add(
          new THREE.CylinderGeometry(0.004, 0.004, 0.004, 6),
          edge,
          s * width,
          y - 0.008,
          z + 0.019 + j * 0.04,
          0,
          0,
          Math.PI / 2,
        );
    }
  }
  if (id === 8) {
    add(new THREE.IcosahedronGeometry(0.057, 2), dark, 0, 0.013, -0.06);
    for (let j = -1; j <= 1; j++)
      add(
        new THREE.TorusGeometry(0.057 - j * j * 0.006, 0.006, 6, 24),
        j ? paint : neon,
        0,
        0.013 + j * 0.025,
        -0.06,
        Math.PI / 2,
      );
    tile(ceramic, 0, 0.07, -0.06, 0.061, 0.028, 0.061, 0.012);
    tile(neon, 0, 0.085, -0.06, 0.034, 0.004, 0.034);
  } else if (id === 9) {
    tile(rubber, 0, -0.012, -0.033, 0.033, 0.043, 0.143);
    bands(-0.012, 0.018, 0.036, 0.047, 6, 0.018, paint);
    tile(dark, 0, 0, -0.112, 0.052, 0.095, 0.021);
    const outline = new THREE.Shape();
    outline.moveTo(-0.115, -0.028);
    outline.lineTo(-0.24, -0.026);
    outline.lineTo(-0.34, 0.038);
    outline.lineTo(-0.21, 0.024);
    outline.lineTo(-0.115, 0.031);
    outline.closePath();
    add(
      new THREE.ExtrudeGeometry(outline, {
        depth: 0.007,
        bevelThickness: 0.002,
        bevelSize: 0.002,
        bevelSegments: 1,
      }),
      ceramic,
      -0.003,
      0,
      0,
      0,
      -Math.PI / 2,
    );
    tile(neon, 0, 0.012, -0.185, 0.014, 0.006, 0.135);
  } else if (id === 10) {
    tile(rubber, 0, 0, -0.065, 0.151, 0.079, 0.153, 0.018);
    tile(ceramic, 0, 0.037, -0.065, 0.136, 0.023, 0.145);
    tile(dark, 0, 0.049, -0.065, 0.142, 0.016, 0.139);
    tile(paint, 0, 0.007, -0.065, 0.154, 0.011, 0.155);
    for (let i = -1; i <= 1; i++)
      tile(neon, 0.021 * i, -0.012, 0.013, 0.012, 0.006, 0.004);
  } else {
    const compact = id === 0 || id === 7 || id === 13;
    const w = compact ? (id === 7 ? 0.059 : 0.048) : 0.076;
    tile(rubber, 0, -0.062, 0, 0.04, 0.122, 0.062, 0.007, 0.23);
    tile(dark, 0, -0.11, 0.01, 0.047, 0.018, 0.069);
    tile(
      dark,
      0,
      0.004,
      -0.061,
      w,
      compact ? 0.061 : 0.089,
      compact ? 0.226 : 0.309,
      0.009,
    );
    if (compact) {
      tile(ceramic, 0, 0.023, -0.066, w + 0.002, 0.044, 0.221, 0.009);
      tile(paint, 0, 0.02, -0.14, w + 0.006, 0.05, 0.073, 0.008);
      tile(rubber, 0, 0.021, 0.046, w - 0.006, 0.034, 0.01);
      tile(neon, 0, 0.03, 0.052, 0.018, 0.004, 0.002);
      bands(0.026, 0.023, w + 0.006, 0.039, 4, 0.011, dark);
      tile(paint, 0, 0.044, -0.052, 0.014, 0.004, 0.096);
      if (id === 13) {
        for (const side of [-1, 1]) {
          tile(paint, side * 0.025, 0.025, -0.117, 0.012, 0.03, 0.131);
          tile(neon, side * 0.032, 0.029, -0.117, 0.003, 0.005, 0.125);
        }
        bands(0.046, -0.08, 0.049, 0.009, 4, 0.015, neon);
      }
      if (id === 7) {
        tile(ceramic, 0, -0.006, -0.19, 0.064, 0.069, 0.08, 0.009);
        bands(0.018, -0.178, 0.068, 0.037, 3, 0.016, paint);
        disc(dark, 0.009, -0.236, 0.022, 0.02);
      }
      emblems(w / 2 + 0.002, 0.018, -0.049);
    } else {
      tile(
        dark,
        0,
        -0.069,
        -0.092,
        0.054,
        0.127,
        0.071,
        0.007,
        id === 2 ? -0.26 : 0.12,
      );
      tile(paint, 0, -0.121, -0.092, 0.059, 0.022, 0.079);
      tile(ceramic, 0, 0.018, -0.056, 0.081, 0.064, 0.257, 0.009);
      tile(rubber, 0, 0.011, 0.078, 0.076, 0.071, 0.042, 0.012);
      tile(edge, 0, 0.013, 0.099, 0.055, 0.042, 0.006);
      tile(dark, 0, 0.014, 0.103, 0.051, 0.038, 0.006);
      bands(0.051, 0.051, 0.046, 0.011, 9, 0.019, dark);
      for (let j = 0; j < 3; j++)
        tile(neon, (j - 1) * 0.011, 0.017, 0.107, 0.006, 0.012, 0.002);
      for (let s of [-1, 1]) {
        tile(dark, s * 0.041, 0.018, -0.038, 0.005, 0.047, 0.151, 0.003);
        tile(paint, s * 0.043, -0.016, -0.044, 0.004, 0.008, 0.2);
        tile(neon, s * 0.043, 0.036, -0.055, 0.003, 0.003, 0.071);
      }
      emblems(0.045, 0.011, -0.038);
      switch (id) {
        case 11:
          tile(ceramic, 0, 0.002, -0.252, 0.09, 0.079, 0.22, 0.019);
          bands(0.005, -0.179, 0.093, 0.084, 8, 0.021, paint);
          for (const side of [-1, 1]) {
            tile(dark, side * 0.046, 0.002, -0.25, 0.009, 0.046, 0.187);
            tile(neon, side * 0.052, 0.004, -0.25, 0.005, 0.014, 0.158);
          }
          disc(rubber, 0.01, -0.371, 0.034, 0.049);
          disc(neon, 0.01, -0.39, 0.035, 0.006);
          break;
        case 12:
          tile(paint, 0, 0.011, -0.252, 0.069, 0.061, 0.205, 0.013);
          for (const side of [-1, 1]) {
            tile(
              ceramic,
              side * 0.036,
              0.019,
              -0.315,
              0.013,
              0.052,
              0.295,
              0.007,
            );
            tile(neon, side * 0.044, 0.016, -0.301, 0.004, 0.009, 0.238);
          }
          disc(dark, 0.02, -0.45, 0.026, 0.19);
          bands(0.02, -0.49, 0.053, 0.054, 3, 0.018, paint);
          tile(dark, 0, 0.067, -0.13, 0.064, 0.042, 0.089);
          tile(neon, 0, 0.069, -0.084, 0.042, 0.017, 0.003);
          break;
        case 1:
          tile(paint, 0, 0.011, -0.222, 0.073, 0.075, 0.123, 0.012);
          bands(0.012, -0.192, 0.077, 0.08, 5, 0.015, dark);
          disc(dark, 0.018, -0.354, 0.03, 0.159);
          disc(paint, 0.018, -0.409, 0.031, 0.023);
          disc(neon, 0.018, -0.392, 0.031, 0.004);
          tile(dark, 0, 0.066, -0.097, 0.056, 0.029, 0.036);
          tile(neon, 0, 0.07, -0.078, 0.036, 0.004, 0.003);
          break;
        case 2:
          tile(paint, 0, 0.003, -0.231, 0.084, 0.093, 0.164, 0.012);
          tile(dark, 0, 0.041, -0.227, 0.059, 0.032, 0.204);
          bands(0, -0.179, 0.088, 0.083, 6, 0.02, ceramic);
          disc(dark, 0.021, -0.397, 0.021, 0.19);
          disc(paint, 0.021, -0.466, 0.029, 0.048);
          break;
        case 5:
          tile(ceramic, 0, 0.005, -0.245, 0.067, 0.075, 0.193, 0.009);
          disc(dark, 0.016, -0.46, 0.016, 0.26);
          bands(0.008, -0.192, 0.072, 0.08, 6, 0.024, paint);
          disc(paint, 0.016, -0.576, 0.024, 0.053);
          tile(rubber, 0, 0.065, -0.077, 0.043, 0.042, 0.135);
          disc(dark, 0.09, -0.079, 0.032, 0.219);
          for (const z of [0.016, -0.187]) {
            disc(paint, 0.09, z, 0.039, 0.043);
            disc(rubber, 0.09, z + 0.022, 0.038, 0.009);
          }
          disc(0x153456, 0.09, 0.044, 0.031, 0.006);
          disc(0x207899, 0.09, 0.048, 0.023, 0.003);
          tile(neon, -0.009, 0.1, 0.051, 0.013, 0.003, 0.002);
          break;
        case 6:
          tile(paint, 0, -0.007, -0.258, 0.092, 0.094, 0.184, 0.018);
          bands(-0.008, -0.203, 0.096, 0.096, 7, 0.019, dark);
          for (const y of [-0.022, 0.021]) {
            disc(edge, y, -0.38, 0.022, 0.145);
            disc(dark, y, -0.442, 0.026, 0.041);
            disc(neon, y, -0.418, 0.025, 0.005);
          }
          break;
      }
    }
  }
  for (const [geos, mat] of [
    [solid, shell],
    [lights, luminous],
  ])
    if (geos.length) group.add(new THREE.Mesh(mergeGeometries(geos), mat));
  if (id === 10) {
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.133, 0.123),
      new THREE.MeshBasicMaterial({ map: moduleSkin() }),
    );
    face.name = "display";
    face.position.set(0, 0.058, -0.065);
    face.rotation.x = -Math.PI / 2;
    group.add(face);
  }
  return group;
}

// Render the actual inventory silhouettes once, not on every shop update.
export function previews(renderer, models, buttons) {
  const stage = new THREE.Scene(),
    light = new THREE.DirectionalLight(0xfff6e4, 3);
  light.position.set(-3, 5, 4);
  stage.add(light, new THREE.HemisphereLight(0xffffff, 0xc6d6ff, 1.8));
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  camera.position.z = 3;
  const old = renderer.getViewport(new THREE.Vector4());
  renderer.setViewport(0, 0, 224, 96);
  stage.background = new THREE.Color(0x1f2a34);
  for (const button of buttons) {
    const model = models[button.dataset.item];
    if (!model) continue;
    const copy = model.clone();
    copy.rotation.set(0.15, 1.25, 0.08);
    stage.add(copy);
    const bounds = new THREE.Box3().setFromObject(copy),
      size = bounds.getSize(new THREE.Vector3());
    copy.position.sub(bounds.getCenter(new THREE.Vector3()));
    camera.zoom = 1.84 / Math.max(size.y, (size.x * 96) / 224);
    camera.left = -(camera.right = 224 / 96);
    camera.updateProjectionMatrix();
    renderer.render(stage, camera);
    stage.remove(copy);
    const canvas = document.createElement("canvas");
    canvas.width = 224;
    canvas.height = 96;
    const factor = renderer.getPixelRatio(),
      src = renderer.domElement;
    canvas
      .getContext("2d")
      .drawImage(
        src,
        0,
        src.height - 96 * factor,
        224 * factor,
        96 * factor,
        0,
        0,
        224,
        96,
      );
    button.prepend(canvas);
  }
  renderer.setViewport(old);
  renderer.shadowMap.needsUpdate = true;
}
// Fictional objective skin, shared by the inventory and the arena.
export function moduleSkin(seconds = null) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const g = canvas.getContext("2d");
  const base = g.createLinearGradient(0, 0, 512, 384);
  base.addColorStop(0, "#777c84");
  base.addColorStop(0.48, "#303844");
  base.addColorStop(1, "#151922");
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = i % 2 ? "#0002" : "#fff2";
    g.fillRect(Math.random() * 512, Math.random() * 384, 4, 1);
  }
  for (let y of [0, 344]) {
    g.fillStyle = "#10121c";
    g.fillRect(0, y, 512, 40);
    g.fillStyle = "#ffa02c";
    for (let x = -50; x < 512; x += 64) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 32, y);
      g.lineTo(x + 68, y + 40);
      g.lineTo(x + 36, y + 40);
      g.fill();
    }
  }
  g.textAlign = "center";
  g.fillStyle = "#f5e8d3";
  g.font = "bold 34px monospace";
  g.fillText("R I F T   /   0 8", 256, 93);
  g.fillStyle = "#080f17";
  g.fillRect(38, 118, 436, 145);
  g.fillStyle = seconds === null ? "#6fffe6" : "#ff6543";
  g.shadowColor = g.fillStyle;
  g.shadowBlur = 15;
  g.font = "bold 103px monospace";
  g.fillText(
    seconds === null ? "READY" : `00:${String(seconds).padStart(2, "0")}`,
    256,
    225,
  );
  g.shadowBlur = 0;
  g.font = "bold 25px monospace";
  g.fillText("◆   CORE   •   MEDINA   ◆", 256, 312);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
