import { shop } from "./rules.js";
let shopping = false,
  board = false,
  low = false,
  previousInput = "",
  stepTime = 0;
const temp = new T.Vector3();
function batchMap() {
  const groups = new Map();
  for (const mesh of [...scene.children]) {
    if (mesh.geometry?.type !== "BoxGeometry" || mesh.material.map) continue;
    let color = mesh.material.color.getHex();
    if (!groups.has(color)) groups.set(color, []);
    groups.get(color).push(mesh);
  }
  const cube = new T.BoxGeometry();
  for (const meshes of groups.values()) {
    const batch = new T.InstancedMesh(cube, meshes[0].material, meshes.length);
    meshes.forEach((m, i) => {
      const { width, height, depth } = m.geometry.parameters;
      m.scale.set(width, height, depth);
      m.updateMatrix();
      batch.setMatrixAt(i, m.matrix);
      scene.remove(m);
      m.geometry.dispose();
      if (i) m.material.dispose();
    });
    batch.castShadow = batch.receiveShadow = true;
    scene.add(batch);
  }
}
function text(node, s) {
  if (node.textContent !== s) node.textContent = s;
}
import * as T from "./three.module.js";
import { walls } from "./map.js";
let team = 0,
  ws,
  id,
  state,
  me,
  a = 0,
  pitch = 0,
  keys = new Set(),
  fire = false,
  audio,
  renderer,
  scene,
  cam,
  gun,
  flash,
  models = {},
  last = 0;
atk.onclick = def.onclick = (e) => {
  team = +(e.currentTarget === def);
  atk.classList.toggle("active", !team);
  def.classList.toggle("active", !!team);
};
function box(parent, x, y, z, w, h, d, color, geo) {
  let mesh = new T.Mesh(
    geo || new T.BoxGeometry(w, h, d),
    new T.MeshStandardMaterial(typeof color === "object" ? color : { color }),
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
  mesh.castShadow = parent === scene;
  mesh.receiveShadow = true;
  return mesh;
}
function texture(sign) {
  let c = document.createElement("canvas");
  c.width = c.height = 256;
  let g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 25000; i++) {
    g.fillStyle = `rgba(68,38,15,${Math.random() * 0.18})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, Math.random() * 4, 2);
  }
  if (sign) {
    g.fillStyle = "#ae341c";
    g.font = "bold 190px Arial";
    g.fillText(sign, 57, 190);
  }
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
function init() {
  scene = new T.Scene();
  scene.background = new T.Color(0x92c8ed);
  scene.fog = new T.FogExp2(0xffe4bd, 0.014);
  cam = new T.PerspectiveCamera(76, 1, 0.015, 130);
  scene.add(cam);
  renderer = new T.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  document.body.append(renderer.domElement);
  onresize = () => {
    renderer.setPixelRatio(
      Math.min(low ? 0.7 : 1, Math.sqrt(2100000 / (innerWidth * innerHeight))),
    );
    renderer.setSize(innerWidth, innerHeight);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
  };
  onresize();
  scene.add(new T.HemisphereLight(0xfff7ec, 0xc2b09f, 1.75));
  let sun = new T.DirectionalLight(0xffe1ac, 3);
  sun.position.set(21, 34, 14);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -38,
    right: 38,
    top: 38,
    bottom: -38,
    far: 90,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.025;
  scene.add(sun);
  let sand = texture();
  sand.repeat.set(16, 16);
  box(scene, 0, -0.1, 0, 60, 0.2, 60, { map: sand, color: 0xf3d6a9 });
  let plaster = texture();
  plaster.repeat.set(3, 2);
  for (let [x, z, w, d, h] of walls) {
    box(scene, x, h / 2, z, w, h, d, {
      map: plaster,
      color: h > 3 ? (x > 0 ? 0xffdda6 : 0xeeb584) : 0xad7845,
    });
    for (let y of [0.2, h - 0.15])
      box(scene, x, y, z, w + 0.12, 0.2, d + 0.12, h > 3 ? 0xd2a578 : 0x584836);
    if (h > 3) {
      for (let s of [-1, 1])
        for (let j = -w / 2 + 2; j < w / 2; j += 3) {
          box(scene, x + j, 4, z + (s * d) / 2, 1.3, 1.7, 0.12, 0x28525b);
          box(scene, x + j, 3.1, z + (s * d) / 2, 1.6, 0.16, 0.44, 0xddbe90);
        }
      box(scene, x, h + 1, z, 1.6, 2, 1.6, 0xb38b69);
      box(scene, x, h + 2.1, z, 0.1, 3, 0.1, 0x443730);
    } else
      for (let s of [-1, 1])
        box(
          scene,
          x + s * (w / 2 - 0.2),
          h / 2,
          z,
          0.14,
          h,
          d + 0.05,
          0x514333,
        );
  }
  for (let s of [-1, 1]) {
    let x = s * 20;
    box(scene, s * 15, 2, -10, 0.04, 3, 3, { map: texture(s < 0 ? "A" : "B") });
    box(
      scene,
      x,
      0.016,
      -10,
      0,
      0,
      0,
      0xff9022,
      new T.RingGeometry(3.85, 4, 64),
    ).rotation.x = -Math.PI / 2;
    for (let j = -3; j <= 3; j++) {
      box(scene, j * 10, 0, s * 34, 9, 16 + Math.random() * 12, 8, 0xd4ad83);
      box(
        scene,
        j * 10,
        10,
        s * 34,
        0,
        0,
        0,
        0x719799,
        new T.SphereGeometry(3),
      );
    }
  }
  batchMap();
  gun = new T.Group();
  cam.add(gun);
  for (let [x, y, z, w, h, d, col] of [
    [0, 0, 0, 0.095, 0.11, 0.46, 0x262933],
    [0, 0, -0.32, 0.08, 0.08, 0.26, 0x363436],
    [0, 0.055, -0.05, 0.065, 0.018, 0.52, 0x131518],
    [0, -0.1, -0.12, 0.065, 0.19, 0.11, 0x222328],
    [0, 0, -0.54, 0.035, 0.035, 0.22, 0x161619],
    [0, 0.09, -0.41, 0.015, 0.085, 0.02, 0x121213],
    [0, -0.067, -0.32, 0.11, 0.09, 0.12, 0x4a4335],
  ])
    box(gun, x, y, z, w, h, d, col);
  for (let i = 0; i < 16; i++)
    box(gun, 0, 0.069, 0.16 - i * 0.029, 0.07, 0.01, 0.014, 0x414143);
  box(gun, -0.14, -0.17, -0.19, 0.115, 0.13, 0.4, 0x746049).rotation.set(
    -0.55,
    -0.7,
    0,
  );
  flash = box(gun, 0, 0, -0.69, 0.08, 0.07, 0.16, 0xffac32);
  flash.material = new T.MeshBasicMaterial({ color: 0xffdd66 });
  models.b = box(scene, 0, 0.17, 0, 0.53, 0.33, 0.42, 0xff4411);
  models.b.castShadow = false;
  requestAnimationFrame(draw);
}
function shot() {
  let b = audio.createBuffer(1, 8000, 44100),
    d = b.getChannelData(0);
  for (let j = 0; j < d.length; j++)
    d[j] = (Math.random() - 0.5) * Math.exp(-j / 1200);
  let src = audio.createBufferSource();
  src.buffer = b;
  src.connect(audio.destination);
  src.start();
}
function draw(t) {
  requestAnimationFrame(draw);
  if (!me) return;
  let g = radar.getContext("2d");
  g.fillStyle = "#111c";
  g.fillRect(0, 0, 160, 160);
  g.fillStyle = "#918873";
  for (let [x, z, w, d] of walls)
    g.fillRect(80 + (x - w / 2) * 3, 80 + (z - d / 2) * 3, w * 3, d * 3);
  g.fillStyle = "orange";
  g.font = "bold 15px Arial";
  g.fillText("A", 15, 55);
  g.fillText("B", 135, 55);
  for (let m of Object.values(models)) m.visible = false;
  if (state.bomb) {
    models.b.visible = true;
    models.b.position.set(state.bomb.x, 0.17, state.bomb.z);
    g.fillStyle = "red";
    g.fillRect(77 + state.bomb.x * 3, 77 + state.bomb.z * 3, 6, 6);
  }
  for (let p of state.players) {
    if (!p.h) continue;
    if (p.t === team) {
      g.fillStyle = p === me ? "lime" : "cyan";
      g.fillRect(77 + 3 * p.x, 77 + 3 * p.z, 6, 6);
    }
    if (p === me) continue;
    let m = models[p.id];
    if (!m) {
      m = models[p.id] = new T.Group();
      scene.add(m);
      let col = p.t ? 0x29456a : 0x9b4828;
      box(m, 0, 1, 0, 0.64, 0.78, 0.42, col);
      box(m, 0, 1.58, 0, 0.39, 0.45, 0.39, 0x28252a);
      box(m, 0, 1.77, 0, 0.46, 0.2, 0.46, col);
      box(m, 0, 1.61, -0.2, 0.32, 0.08, 0.05, 0xd68b45);
      for (let s of [-1, 1]) {
        box(m, s * 0.17, 0.36, 0, 0.25, 0.72, 0.29, 0x373534);
        box(m, s * 0.34, 1.21, -0.19, 0.19, 0.23, 0.65, col);
      }
      box(m, 0.2, 1.33, -0.48, 0.14, 0.14, 0.84, 0x202126);
    }
    m.visible = true;
    m.position.lerp(temp.set(p.x, p.y, p.z), 0.42);
    m.scale.y = p.duck ? 0.7 : 1;
    m.rotation.y = p.a;
  }
  cam.position.lerp(temp.set(me.x, (me.duck ? 1.08 : 1.55) + me.y, me.z), 0.5);
  cam.rotation.set(pitch, a, 0, "YXZ");
  gun.position.set(
    0.22,
    -0.2 + 0.007 * Math.sin(t * 0.012),
    -0.36 + (performance.now() - last < 80 ? 0.04 : 0),
  );
  gun.scale.z = [0.45, 0.78, 1][me.weapon];
  gun.rotation.x = me.reload ? -0.7 : 0;
  flash.visible = performance.now() - last < 48;
  gun.visible = !!me.h;
  renderer.render(scene, cam);
}
go.onclick = () => {
  if (ws) return;
  audio = new AudioContext();
  init();
  menu.style.display = "none";
  renderer.domElement.requestPointerLock?.();
  renderer.domElement.onclick = () =>
    renderer.domElement.requestPointerLock?.();
  ws = new WebSocket(
    (location.protocol === "https:" ? "wss" : "ws") + "://" + location.host,
  );
  a = team ? Math.PI : 0;
  ws.onopen = () => ws.send(JSON.stringify({ team }));
  ws.onclose = (e) => {
    document.exitPointerLock();
    menu.style.display = "";
    statusText.textContent =
      e.code === 4000
        ? "КОМАНДА ЗАПОЛНЕНА · ОБНОВИТЕ СТРАНИЦУ"
        : "СВЯЗЬ ПОТЕРЯНА · ОБНОВИТЕ СТРАНИЦУ";
    go.onclick = () => location.reload();
  };
  ws.onmessage = (e) => {
    let data = JSON.parse(e.data);
    if (data.id) {
      id = data.id;
      return;
    }
    if (state?.round !== data.round) {
      shopping = !!data.freeze;
      a = team ? Math.PI : 0;
      pitch = 0;
      fire = false;
    }
    if (!data.freeze) shopping = false;
    for (const old of state?.players || []) {
      if (models[old.id] && !data.players.some((q) => q.id === old.id)) {
        let m = models[old.id];
        scene.remove(m);
        m.children.forEach((c) => {
          c.material.dispose();
          c.geometry.dispose();
        });
        delete models[old.id];
      }
    }
    if (
      me &&
      state?.round === data.round &&
      !data.freeze &&
      performance.now() - stepTime > 310
    ) {
      for (const q of data.players) {
        const old = state.players.find((o) => o.id === q.id);
        if (
          !old ||
          !q.h ||
          q.y ||
          q.duck ||
          Math.hypot(old.x - q.x, old.z - q.z) < 0.135
        )
          continue;
        const distance = Math.hypot(me.x - q.x, me.z - q.z);
        if (distance > 11) continue;
        const tone = audio.createOscillator(),
          gain = audio.createGain(),
          now = audio.currentTime;
        tone.frequency.setValueAtTime(135, now);
        tone.frequency.exponentialRampToValueAtTime(45, now + 0.09);
        gain.gain.setValueAtTime(0.1 / (1 + distance * 0.3), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        tone.connect(gain).connect(audio.destination);
        tone.start();
        tone.stop(now + 0.11);
        stepTime = performance.now();
        break;
      }
    }
    state = data;
    let p = data.players.find((p) => p.id === id);
    if (!p) return;
    if (me && p.shot !== me.shot) {
      shot();
      last = performance.now();
      pitch += 0.012;
    }
    if (me && p.h < me.h)
      document.body.animate(
        [{ filter: "sepia(1) saturate(5)" }, { filter: "none" }],
        250,
      );
    me = p;
    text(
      hud,
      `${data.score[0]}   /   ${data.freeze ? "Закупка · B · " + data.freeze : (data.bomb ? "🔴 " : "") + data.time + " с"}   /   ${data.score[1]}\n${data.end || (!p.h ? "Вы выбыли до следующего раунда" : p.progress ? "E · " + Math.floor((p.progress / (p.kit ? 30 : 60)) * 100) + "%" : !document.pointerLockElement ? "Нажмите на экран для захвата мыши" : "")}`,
    );
    text(
      stats,
      `#${id}  ${team ? "ЗАЩИТА" : "АТАКА"}   + ${p.h}   ◇ ${p.armor}   $${p.cash}   ${shop[p.weapon].name}  ${p.reload ? "Перезарядка" : p.ammo[p.weapon] + " / " + p.reserve[p.weapon]}  ${low ? "ECO" : ""}`,
    );
    text(log, data.feed.join("\n"));
    text(
      panel,
      board
        ? `РАУНД ${data.round} · ДО 7 ПОБЕД      К / С\n` +
            data.players
              .slice()
              .sort((a, b) => a.t - b.t || b.k - a.k)
              .map(
                (q) =>
                  `${q.t ? "Защита" : "Атака "}  #${q.id} ${q.bot ? "БОТ" : q === p ? " ВЫ" : "   "}  ${q.h ? "●" : "×"}    ${q.k} / ${q.deaths}`,
              )
              .join("\n")
        : shopping
          ? `ЗАКУПКА    $${p.cash}    ·    ${data.freeze} с\n` +
            shop
              .slice(1, team ? 5 : 4)
              .map(
                (item, j) =>
                  `${j + 1}   ${item.name}    ${[p.primary, p.primary, p.armor === 100, p.kit][j] ? "—" : "$" + item.price}`,
              )
              .join("\n") +
            "\nНажмите цифру · B закрыть"
          : "",
    );
  };
};
const binding = {
  KeyW: "w",
  KeyS: "s",
  KeyD: "d",
  KeyA: "a",
  KeyC: "c",
  KeyE: "e",
  KeyR: "r",
  Space: " ",
  ShiftLeft: "q",
  ShiftRight: "q",
};
onkeydown = (e) => {
  if (!me) return;
  if (e.code === "Tab") {
    e.preventDefault();
    board = true;
  }
  if (e.repeat) return;
  if (e.code === "KeyM") location.reload();
  if (e.code === "KeyB" && state.freeze) shopping = !shopping;
  if (e.code === "KeyF") {
    low = !low;
    renderer.shadowMap.enabled = !low;
    renderer.shadowMap.needsUpdate = true;
    onresize();
  }
  if (/^Digit[1-4]$/.test(e.code))
    ws.send(JSON.stringify({ [shopping ? "buy" : "slot"]: +e.code.at(-1) }));
  if (binding[e.code]) keys.add(binding[e.code]);
};
onkeyup = (e) => {
  if (e.code === "Tab") board = false;
  keys.delete(binding[e.code]);
};
onblur = () => {
  board = false;
  keys.clear();
  fire = false;
};
onmousedown = (e) =>
  (fire =
    (!!document.pointerLockElement || e.target === renderer?.domElement) &&
    e.button === 0);
onmouseup = () => (fire = false);
onmousemove = (e) => {
  if (document.pointerLockElement || e.buttons & 2) {
    a -= e.movementX * 0.002;
    pitch = T.MathUtils.clamp(pitch - e.movementY * 0.002, -1.45, 1.45);
  }
};
setInterval(() => {
  if (ws?.readyState !== 1) return;
  let input = JSON.stringify({
    a,
    pitch,
    keys: [...keys].join(""),
    fire: fire && !shopping,
  });
  if (input !== previousInput) {
    ws.send(input);
    previousInput = input;
  }
}, 33);
oncontextmenu = (e) => {
  if (ws) e.preventDefault();
};
