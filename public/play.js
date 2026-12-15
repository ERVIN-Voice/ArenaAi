import {
  makeSandStoneFloor,
  makeSandWallTex,
  makeWoodCrateTex,
  makeDoorTex,
  createOperatorMesh,
  buildModel,
} from "./art.js";
const views = [],
  loot = [],
  pulses = [];
let scoped = false,
  hitUntil = 0;
function decorate() {
  const door = makeDoorTex();
  door.colorSpace = T.SRGBColorSpace;
  for (const side of [-1, 1]) {
    for (const z of [-11, 11]) {
      box(scene, side * 4.99, 1.45, z, 0.1, 2.9, 2.2, { map: door });
      box(
        scene,
        side * 4.45,
        3.15,
        z,
        1.45,
        0.14,
        3.4,
        side > 0 ? 0xb14428 : 0x207672,
      );
      for (let j = -1; j <= 1; j++)
        box(scene, side * 4.45, 3.23, z + j, 1.5, 0.04, 0.27, 0xf4d9a8);
    }
    for (let i = 0; i < 9; i++)
      box(
        scene,
        side * 12,
        4.4,
        i - 4,
        3,
        0.14,
        0.82,
        i % 2 ? 0xedc48d : 0xa83d25,
      );
    for (const z of [-5, 5])
      box(scene, side * 12, 4.1, z, 3, 0.25, 0.35, 0x72432c);
    for (let j = 0; j < 12; j++) {
      const x = side * (6 + j * 0.95),
        y = 6.9 - 1.5 * Math.sin(j * 0.28);
      box(scene, x, y, 0, 1, 0.04, 0.04, 0x241912).rotation.z =
        -side * 0.43 * Math.cos(j * 0.28);
      box(
        scene,
        x,
        y - 0.36,
        0,
        0.48,
        0.65,
        0.045,
        [0xb03625, 0xe3ac34, 0x137b87][j % 3],
      );
    }
  }
}
function drawItems() {
  for (const m of [...loot, ...pulses]) m.visible = false;
  state.drops.forEach((o, i) => {
    if (!loot[i] || loot[i].userData.w !== o.w) {
      if (loot[i]) scene.remove(loot[i]);
      const m = (loot[i] = views[o.w].clone());
      m.userData.w = o.w;
      m.scale.setScalar(1.8);
      scene.add(m);
    }
    const m = loot[i];
    m.visible = true;
    m.rotation.set(0, 1.57, 1.5);
    m.position.set(o.x, 0.19, o.z);
  });
  state.orbs.forEach((o, i) => {
    let m = pulses[i];
    if (!m) {
      m = pulses[i] = new T.Mesh(
        new T.SphereGeometry(0.15, 12, 8),
        new T.MeshBasicMaterial({ color: 0xffa42e, transparent: true }),
      );
      scene.add(m);
    }
    m.visible = true;
    m.position.set(o.x, o.y, o.z);
    m.scale.setScalar(o.life > 0 ? 1 : 12 - o.life * 3);
    m.material.opacity = o.life > 0 ? 1 : 0.42 + o.life * 0.08;
  });
}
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
import { walls, clear } from "./map.js";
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
  let sand = makeSandStoneFloor();
  sand.colorSpace = T.SRGBColorSpace;
  sand.repeat.set(16, 16);
  box(scene, 0, -0.1, 0, 60, 0.2, 60, { map: sand, color: 0xf3d6a9 });
  let plaster = makeSandWallTex(),
    crate = makeWoodCrateTex();
  plaster.colorSpace = crate.colorSpace = T.SRGBColorSpace;
  plaster.wrapS = plaster.wrapT = T.RepeatWrapping;
  plaster.repeat.set(3, 2);
  for (let [x, z, w, d, h] of walls) {
    box(scene, x, h / 2, z, w, h, d, {
      map: h > 3 ? plaster : crate,
      color: h > 3 ? (x > 0 ? 0xffdda6 : 0xeeb584) : 0xffffff,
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
  decorate();
  batchMap();
  gun = new T.Group();
  cam.add(gun);
  [
    "pistol",
    "m4a1",
    "ak47",
    null,
    null,
    "awp",
    "nova",
    "pistol",
    "he",
    "knife",
    "c4",
  ].forEach((kind, i) => {
    if (!kind) return;
    const m = (views[i] = buildModel(kind));
    m.scale.setScalar(i === 7 ? 1.8 : 1.45);
    gun.add(m);
  });
  box(gun, 0, -0.075, -0.02, 0.09, 0.085, 0.14, 0x433f39);
  box(gun, 0, -0.15, 0.12, 0.1, 0.1, 0.32, 0x484c42).rotation.x = 0.56;
  flash = box(gun, 0, 0, -0.69, 0.08, 0.07, 0.16, 0xffac32);
  flash.material = new T.MeshBasicMaterial({ color: 0xffdd66 });
  models.b = box(scene, 0, 0.17, 0, 0.53, 0.33, 0.42, 0xff4411);
  models.b.castShadow = false;
  requestAnimationFrame(draw);
}
const effects = [];
function burst(p) {
  if (low || p.weapon >= 8) return;
  const eye = new T.Vector3(p.x, p.y + (p.duck ? 1.08 : 1.55), p.z),
    dir = new T.Vector3(-Math.sin(p.a), 0, -Math.cos(p.a));
  if (p.id === id) cam.getWorldDirection(dir);
  const start = eye.clone().addScaledVector(dir, 0.6);
  start.y -= 0.2;
  let range = 1;
  while (range < 55 && clear(eye.x + dir.x * range, eye.z + dir.z * range, 0))
    range += 0.2;
  const end = eye.addScaledVector(dir, range);
  const ray = new T.Line(
    new T.BufferGeometry().setFromPoints([start, end]),
    new T.LineBasicMaterial({
      color: 0xffdd77,
      transparent: true,
      opacity: 0.6,
    }),
  );
  scene.add(ray);
  effects.push({ mesh: ray, born: performance.now(), life: 75 });
  for (let j = 0; j < 5; j++) {
    let shell = j === 0;
    if (shell && p.id !== id) continue;
    const mesh = new T.Mesh(
      new T.BoxGeometry(0.022, 0.022, shell ? 0.062 : 0.025),
      new T.MeshBasicMaterial({ color: shell ? 0xb38238 : 0xffba43 }),
    );
    mesh.position.copy(shell ? start : end);
    scene.add(mesh);
    effects.push({
      mesh,
      born: performance.now(),
      life: shell ? 440 : 200,
      v: new T.Vector3(
        shell ? -dir.z : Math.random() * 2 - 1,
        1 + Math.random(),
        shell ? dir.x : Math.random() * 2 - 1,
      ),
    });
  }
}
function updateEffects(t) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const { mesh, born, life, v } = effects[i],
      age = t - born;
    if (age > life) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      effects.splice(i, 1);
    } else if (v) {
      mesh.position.addScaledVector(v, 0.016);
      v.y -= 0.18;
      mesh.rotation.x += 0.3;
    }
  }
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
  drawItems();
  updateEffects(t);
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
      m = models[p.id] = createOperatorMesh(p.t);
      scene.add(m);
      m.position.set(p.x, p.y, p.z);
      m.children.forEach((c) => (c.castShadow = false));
    }
    const stride =
      Math.hypot(p.x - m.position.x, p.z - m.position.z) > 0.025
        ? Math.sin(t * 0.016) * 0.42
        : 0;
    m.userData.legL.rotation.x = stride;
    m.userData.legR.rotation.x = -stride;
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
  views.forEach((m, i) => (m.visible = i === me.weapon));
  const zoom = scoped && me.weapon === 5 && me.h && !me.reload;
  if (cam.fov !== (zoom ? 27 : 76)) {
    cam.fov = zoom ? 27 : 76;
    cam.updateProjectionMatrix();
  }
  cross.classList.toggle("scope", !!zoom);
  text(cross, t < hitUntil ? "×" : "+");
  gun.rotation.x = me.reload
    ? -0.7
    : me.weapon === 9 && t - last < 160
      ? 0.5
      : 0;
  flash.position.z =
    [-0.31, -0.67, -0.68, 0, 0, -0.88, -0.68, -0.35][me.weapon] || -0.4;
  flash.visible = t - last < 48 && me.weapon !== 9;
  gun.visible = !!me.h && !zoom;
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
    if (state)
      for (const q of data.players) {
        const old = state.players.find((o) => o.id === q.id);
        if (old && old.shot !== q.shot) burst(q);
      }
    state = data;
    let p = data.players.find((p) => p.id === id);
    if (!p) return;
    if (me && p.hit !== me.hit) hitUntil = performance.now() + 180;
    if (me && p.shot !== me.shot) {
      shot();
      last = performance.now();
      if (p.weapon !== 9) pitch += 0.012;
    }
    if (me && p.h < me.h)
      document.body.animate(
        [{ filter: "sepia(1) saturate(5)" }, { filter: "none" }],
        250,
      );
    if (p.weapon !== 5 || !p.h) scoped = false;
    me = p;
    text(
      hud,
      `${data.score[0]}   /   ${data.freeze ? "Закупка · B · " + data.freeze : (data.bomb ? "🔴 " : "") + data.time + " с"}   /   ${data.score[1]}\n${data.end || (!p.h ? "Вы выбыли до следующего раунда" : p.progress ? "E · " + Math.floor((p.progress / (p.kit ? 30 : 60)) * 100) + "%" : !document.pointerLockElement ? "Нажмите на экран для захвата мыши" : "")}`,
    );
    text(
      stats,
      `#${id}  ${team ? "ЗАЩИТА" : "АТАКА"}   + ${p.h}   ◇ ${p.armor}   $${p.cash}   ${shop[p.weapon].name}  ${p.weapon >= 8 ? "" : p.reload ? "Перезарядка" : p.ammo[p.weapon] + " / " + p.reserve[p.weapon]}  ${low ? "ECO" : ""}`,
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
              .slice(1, 9)
              .map(
                (item, j) =>
                  `${j + 1}   ${item.name}    ${[p.primary, p.primary, p.armor === 100, p.kit || !team, p.primary, p.primary, p.secondary, p.ammo[8]][j] ? "—" : "$" + item.price}`,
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
  if (e.code === "KeyG" && !shopping) ws.send(JSON.stringify({ drop: true }));
  if (/^Digit[1-8]$/.test(e.code))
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
onmousedown = (e) => {
  if (e.button === 2) {
    scoped = me?.weapon === 5 && !scoped;
    return;
  }
  fire =
    (!!document.pointerLockElement || e.target === renderer?.domElement) &&
    e.button === 0;
};
onmouseup = (e) => {
  if (e.button === 0) fire = false;
};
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
