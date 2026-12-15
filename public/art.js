import * as THREE from "./three.module.js";
export function makeSandStoneFloor() {
  var c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  var ctx = c.getContext("2d");
  ctx.fillStyle = "#c4ae8c";
  ctx.fillRect(0, 0, 256, 256);
  for (var i = 0; i < 6000; i++) {
    var v = 165 + Math.floor(Math.random() * 42);
    ctx.fillStyle = "rgb(" + v + "," + (v - 18) + "," + (v - 45) + ")";
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.strokeStyle = "rgba(110,88,60,0.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.strokeRect(128, 128, 128, 128);
  var tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}
export function makeSandWallTex(siteMark) {
  var c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  var ctx = c.getContext("2d");
  ctx.fillStyle = "#d4c0a1";
  ctx.fillRect(0, 0, 256, 256);
  for (var y = 0; y < 256; y += 32) {
    ctx.fillStyle = "rgba(120, 95, 65, 0.16)";
    ctx.fillRect(0, y, 256, 2);
  }
  for (var i = 0; i < 3500; i++) {
    var v = 180 + Math.floor(Math.random() * 40);
    ctx.fillStyle = "rgb(" + v + "," + (v - 18) + "," + (v - 42) + ")";
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.fillStyle = "#8b7355";
  ctx.fillRect(0, 224, 256, 32);
  if (siteMark) {
    ctx.fillStyle = "#b91c1c";
    ctx.font = "bold 74px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(siteMark, 128, 145);
  }
  return new THREE.CanvasTexture(c);
}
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
export function makeDoorTex() {
  var c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  var ctx = c.getContext("2d");
  ctx.fillStyle = "#5a4332";
  ctx.fillRect(0, 0, 128, 256);
  for (var x = 8; x < 128; x += 24) {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(x, 0, 3, 256);
  }
  ctx.fillStyle = "#292524";
  ctx.fillRect(0, 60, 128, 10);
  ctx.fillRect(0, 185, 128, 10);
  return new THREE.CanvasTexture(c);
}
export function createOperatorMesh(isCT) {
  var g = new THREE.Group();
  var uMat = new THREE.MeshStandardMaterial({
    color: isCT ? 0x1e3a5f : 0x7c5836,
    roughness: 0.85,
  });
  var vMat = new THREE.MeshStandardMaterial({
    color: isCT ? 0x0f172a : 0x27272a,
    roughness: 0.65,
  });
  var skinMat = new THREE.MeshStandardMaterial({
    color: 0xc29b7a,
    roughness: 0.75,
  });
  var torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.34), uMat);
  torso.position.y = 1.05;
  torso.castShadow = true;
  var vest = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.56, 0.38), vMat);
  vest.position.y = 1.08;
  vest.castShadow = true;
  var head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), skinMat);
  head.position.y = 1.62;
  head.castShadow = true;
  var helmet = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.22, 0.36),
    isCT
      ? vMat
      : new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.8 }),
  );
  helmet.position.y = 1.72;
  helmet.castShadow = true;
  var visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.1, 0.05),
    new THREE.MeshStandardMaterial({
      color: isCT ? 0x38bdf8 : 0xfbbf24,
      roughness: 0.2,
      metalness: 0.8,
    }),
  );
  visor.position.set(0, 1.64, -0.17);
  var legL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.24), uMat);
  legL.position.set(-0.14, 0.35, 0);
  legL.castShadow = true;
  var legR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.24), uMat);
  legR.position.set(0.14, 0.35, 0);
  legR.castShadow = true;
  var armR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.16), uMat);
  armR.position.set(0.35, 1.05, -0.15);
  armR.rotation.x = 1.1;
  armR.castShadow = true;
  var gun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.55), vMat);
  gun.position.set(0.35, 1.12, -0.45);
  gun.castShadow = true;
  g.add(torso, vest, head, helmet, visor, legL, legR, armR, gun);
  head.userData.isHead = true;
  helmet.userData.isHead = true;
  g.userData.hitboxMeshes = [head, helmet, vest, torso, legL, legR];
  g.userData.legL = legL;
  g.userData.legR = legR;
  return g;
}
var gunMetal = new THREE.MeshStandardMaterial({
  color: 0x1e2229,
  roughness: 0.35,
  metalness: 0.85,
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
var gloveMat = new THREE.MeshStandardMaterial({
  color: 0x26292e,
  roughness: 0.85,
});
var sleeveMat = new THREE.MeshStandardMaterial({
  color: 0x334155,
  roughness: 0.9,
});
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
  return g;
}
