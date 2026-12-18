import { districtDust } from "./dust-view.js";
import { fall, animateFalls } from "./ragdoll.js";
import { district } from "./district.js";
import { createOperatorMesh, pose, setupShowroom } from "./operators.js";
import {
  addGloves,
  buildModel,
  previews,
  modelIds,
  moduleSkin,
} from "./art.js";
const views = [],
  loot = [],
  pulses = [];
let scoped = false,
  hitUntil = 0;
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
    m.position.set(o.x, (arena.ground?.(o.x, o.z) ?? 0) + 0.19, o.z);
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
import { shop, viewpoint, modes, zone, offers } from "./rules.js";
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
import { arenas } from "./map.js";
import { outpost } from "./outposts.js";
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
let mode = "classic",
  ring,
  display,
  lastSecond;
let arena = arenas.medina,
  weather,
  counts = {};
const tiles = Object.values(arenas).map((level, i) => {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "mapCard";
  card.style.backgroundImage = `linear-gradient(transparent,#080f18ed),url(${level.id === "dust2" ? "medina" : level.id === "medina" ? "oldtown" : level.id}.jpg)`;
  card.innerHTML = `<b>${level.title}</b><span></span>`;
  card.onclick = () => selectMap(level);
  mapCards.append(card);
  return { card, level, index: i + 1 };
});
function refreshRooms() {
  for (const { card, level } of tiles) {
    const [a, b] = counts[level.id + ":" + mode] || [0, 0];
    text(card.lastElementChild, `${a + b}/6`);
  }
  const [a, b] = counts[arena.id + ":" + mode] || [0, 0];
  atk.disabled = a >= 3;
  def.disabled = b >= 3;
  go.disabled = a + b >= 6;
  if (!go.disabled && (team ? def : atk).disabled) (team ? atk : def).click();
  text(
    statusText,
    go.disabled ? "КОМНАТА ЗАПОЛНЕНА" : `●　 LAN　 /　 ${a + b} ИЗ 6 В ИГРЕ`,
  );
}
function selectMap(level) {
  arena = level;
  for (const { card, level: other, index } of tiles) {
    const selected = level === other;
    card.setAttribute("aria-pressed", selected);
    if (selected)
      text(mapRegion, `━━　 0${index}　/　${level.region.toUpperCase()}`);
  }
  text(mapTitle, level.title.toUpperCase());
  menu.style.setProperty(
    "--cover",
    `url(${level.id === "dust2" ? "medina" : level.id === "medina" ? "dusk" : level.id}.jpg)`,
  );
  refreshRooms();
}
async function pollRooms() {
  if (ws) return;
  try {
    const result = await fetch("./rooms");
    if (result.ok && !ws) {
      counts = await result.json();
      if (!ws) refreshRooms();
    }
  } catch {}
  if (!ws) setTimeout(pollRooms, 3500);
}

for (const [value, info] of Object.entries(modes))
  modePick.add(new Option(info.title, value));
try {
  const level = localStorage.getItem("rift.map");
  if (Object.hasOwn(arenas, level)) arena = arenas[level];
  nick.value = localStorage.getItem("rift.name") || "";
  const saved = localStorage.getItem("rift.mode");
  if (Object.hasOwn(modes, saved)) modePick.value = saved;
} catch {}
modePick.onchange = () => {
  mode = modePick.value;
  refreshRooms();
  text(rulesHint, "3 × 3　/　" + modes[mode].hint);
};
modePick.onchange();
selectMap(arena);
pollRooms();
function label(name) {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 64;
  const g = c.getContext("2d");
  g.font = "bold 38px Arial";
  g.textAlign = "center";
  g.fillStyle = "#0b1728cc";
  g.fillRect(0, 0, 384, 64);
  g.fillStyle = "#b5f7ff";
  g.fillText(name, 192, 46, 365);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const tag = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }));
  tag.scale.set(1.15, 0.19, 1);
  return tag;
}
setupShowroom(() => team);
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
const radarBase = document.createElement("canvas");
let scaleRadar = 3;
function paintRadar() {
  scaleRadar = arena.limit ? 1.55 : 3;
  radarBase.width = radarBase.height = 160;
  const g = radarBase.getContext("2d");
  g.fillStyle = "#101920de";
  g.fillRect(0, 0, 160, 160);
  g.fillStyle = "#847d71";
  for (let [x, z, w, d] of arena.walls)
    g.fillRect(
      80 + (x - w / 2) * scaleRadar,
      80 + (z - d / 2) * scaleRadar,
      w * scaleRadar,
      d * scaleRadar,
    );
  if (mode === "classic") {
    g.fillStyle = "orange";
    g.font = "bold 15px Arial";
    g.fillText(
      "A",
      75 + arena.sites[0].x * scaleRadar,
      85 + arena.sites[0].z * scaleRadar,
    );
    g.fillStyle = "#60dce3";
    g.fillText(
      "B",
      75 + arena.sites[1].x * scaleRadar,
      85 + arena.sites[1].z * scaleRadar,
    );
  }
}
function init() {
  paintRadar();
  scene = new T.Scene();
  scene.background = new T.Color(0x92c8ed);
  scene.fog = new T.FogExp2(0xffe8cc, 0.017);
  cam = new T.PerspectiveCamera(76, 1, 0.015, 130);
  scene.add(cam);
  renderer = new T.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  document.body.append(renderer.domElement);
  onresize = () => {
    renderer.setPixelRatio(
      Math.min(
        ((low ? 0.7 : 1) * resolution.valueAsNumber) / 100,
        Math.sqrt(2100000 / (innerWidth * innerHeight)),
      ),
    );
    renderer.setSize(innerWidth, innerHeight);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
  };
  onresize();
  scene.add(new T.HemisphereLight(0xe7f5ff, 0xce9d7c, 1.56));
  let sun = new T.DirectionalLight(0xffebc8, 2.65);
  sun.position.set(28, 31, 16);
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
  if (arena.id === "medina") district(scene, box, mode === "classic");
  else if (arena.id === "dust2") districtDust(scene);
  else weather = outpost(scene, box, arena, mode === "classic", sun);
  if (mode === "control") {
    ring = new T.Mesh(
      new T.RingGeometry(zone.r - 0.18, zone.r, 64),
      new T.MeshBasicMaterial({ color: 0xffffff }),
    );
    ring.rotation.x = -Math.PI / 2;
    if (arena.ground) ring.rotation.x += Math.atan(1.8 / 26);
    ring.position.set(
      zone.x,
      (arena.ground?.(zone.x, zone.z) ?? 0) + 0.035,
      zone.z,
    );
    scene.add(ring);
  }
  batchMap();
  gun = new T.Group();
  cam.add(gun);
  for (const i of modelIds) {
    const m = (views[i] = buildModel(i));
    m.scale.setScalar(1.35);
    gun.add(m);
  }
  previews(renderer, views, buttons);
  // The hand pivot is shared by the first-person rig and the inspection pose.
  views[9].position.set(0.016, -0.034, 0.012);
  views[9].rotation.set(0.32, 0.81, -0.34);
  addGloves(gun);
  gun.rotation.y = 0.19;
  flash = box(gun, 0, 0, -0.69, 0.08, 0.07, 0.16, 0xffac32);
  flash.material = new T.MeshBasicMaterial({ color: 0xffdd66 });
  models.b = buildModel(10);
  models.b.scale.setScalar(3.8);
  scene.add(models.b);
  display = models.b.getObjectByName("display");
  display.material = display.material.clone();
  display.material.map = null;
  models.b.castShadow = false;
  prepareFX();
  requestAnimationFrame(draw);
}
// Bounded pool: no GPU geometry allocation/disposal during a burst.
const effects = [];
let nextRay = 0,
  nextParticle = 0,
  noise;
function prepareFX() {
  const trail = new T.LineBasicMaterial({
    color: 0xffdd77,
    transparent: true,
    opacity: 0.6,
  });
  const cube = new T.BoxGeometry(1, 1, 1),
    glow = new T.MeshBasicMaterial({ color: 0xffba43 });
  for (let i = 0; i < 64; i++) {
    const mesh =
      i < 12
        ? new T.Line(
            new T.BufferGeometry().setFromPoints([
              new T.Vector3(),
              new T.Vector3(),
            ]),
            trail,
          )
        : new T.Mesh(cube, glow);
    mesh.visible = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    effects.push({ mesh, v: new T.Vector3(), start: new T.Vector3() });
  }
  noise = audio.createBuffer(1, 8000, 44100);
  const samples = noise.getChannelData(0);
  for (let j = 0; j < samples.length; j++)
    samples[j] = (Math.random() - 0.5) * Math.exp(-j / 1200);
}
const origin = new T.Vector3(),
  direction = new T.Vector3();
function burst(p) {
  if (low || !shop[p.weapon].size || p.weapon === 8) return;
  const eye = origin.set(p.x, p.y + (p.duck ? 1.08 : 1.55), p.z),
    dir = direction.set(-Math.sin(p.a), 0, -Math.cos(p.a));
  if (p.id === id) cam.getWorldDirection(dir);
  const now = performance.now(),
    ray = effects[nextRay++ % 12],
    start = ray.start.copy(eye).addScaledVector(dir, 0.6);
  start.y -= 0.2;
  let range = 1;
  while (
    range < 55 &&
    arena.clear(eye.x + dir.x * range, eye.z + dir.z * range, 0)
  )
    range += 0.2;
  const end = eye.addScaledVector(dir, range);
  ray.mesh.geometry.setFromPoints([start, end]);
  ray.mesh.visible = true;
  ray.born = now;
  ray.life = 75;
  for (let j = p.id === id ? 0 : 1; j < 5; j++) {
    const fx = effects[12 + (nextParticle++ % 52)],
      shell = j === 0;
    fx.mesh.visible = true;
    fx.born = now;
    fx.life = shell ? 440 : 200;
    fx.start.copy(shell ? start : end);
    fx.mesh.scale.set(0.022, 0.022, shell ? 0.062 : 0.025);
    fx.v.set(
      shell ? -dir.z : Math.random() * 2 - 1,
      1 + Math.random(),
      shell ? dir.x : Math.random() * 2 - 1,
    );
  }
}
function updateEffects(t) {
  for (const fx of effects) {
    const m = fx.mesh;
    if (!m.visible) continue;
    const age = Math.max(0, t - fx.born);
    if (age > fx.life) {
      m.visible = false;
      continue;
    }
    if (m.isLine) continue;
    const s = age * 0.001;
    m.position.copy(fx.start).addScaledVector(fx.v, s);
    m.position.y -= 5.6 * s * s;
    m.rotation.x = s * 18;
  }
}
function shot() {
  const src = audio.createBufferSource();
  src.buffer = noise;
  src.connect(master);
  src.start();
}
let master;
const pauseBox = document.querySelector("#pauseBox");
function syncOptions() {
  text(resLabel, resolution.value + "%");
  text(fieldLabel, field.value + "°");
  fpsView.hidden = !fpsOn.checked;
  text(soundValue, soundLevel.value + "%");
  text(mouseValue, mouseRate.value + "%");
  if (master) master.gain.value = soundLevel.valueAsNumber / 100;
  low = ecoSetting.checked;
  if (renderer && renderer.shadowMap.enabled === low) {
    renderer.shadowMap.enabled = !low;
    renderer.shadowMap.needsUpdate = true;
  }
  if (
    renderer &&
    renderer.getPixelRatio() !==
      Math.min(
        ((low ? 0.7 : 1) * resolution.valueAsNumber) / 100,
        Math.sqrt(2100000 / (innerWidth * innerHeight)),
      )
  )
    onresize();
  try {
    localStorage.setItem(
      "rift.options",
      JSON.stringify({
        sound: soundLevel.value,
        mouse: mouseRate.value,
        eco: low,
        fps: fpsOn.checked,
        scale: resolution.value,
        fov: field.value,
      }),
    );
  } catch {}
}
try {
  const saved = JSON.parse(localStorage.getItem("rift.options"));
  if (saved) {
    soundLevel.value = saved.sound;
    mouseRate.value = saved.mouse;
    ecoSetting.checked = !!saved.eco;
    resolution.value = saved.scale ?? 100;
    field.value = saved.fov ?? 76;
    fpsOn.checked = !!saved.fps;
  }
} catch {}
resolution.onchange =
  field.oninput =
  fpsOn.onchange =
  soundLevel.oninput =
  mouseRate.oninput =
  ecoSetting.onchange =
    syncOptions;
syncOptions();
function pauseInfo(data) {
  text(
    pauseRound,
    `${arena.title.toUpperCase()}   /   ${modes[mode].title.toUpperCase()}   ·   РАУНД ${data.round}`,
  );
  text(
    pauseNote,
    data.paused
      ? "Раунд остановлен. Если подключится другой игрок, матч продолжится."
      : "Сетевой матч продолжается. Ваш персонаж остаётся в игре.",
  );
}
function setPaused(open) {
  if (!me || ws?.readyState !== 1 || pauseBox.open === open) return;
  keys.clear();
  fire = false;
  board = false;
  scoped = false;
  previousInput = "";
  ws.send(JSON.stringify({ pause: open }));
  if (open) {
    pauseInfo({
      ...state,
      paused: state.players.every((q) => q.bot || q.id === id),
    });
    pauseBox.showModal();
    if (document.pointerLockElement) document.exitPointerLock();
  } else {
    pauseBox.close();
    if (!shopping) capture();
  }
}
openOptions.onclick = () => {
  text(pauseTitle, "НАСТРОЙКИ");
  text(pauseRound, "RIFT / LAN");
  text(resumeGame, "ГОТОВО");
  leaveMatch.hidden = pauseNote.hidden = true;
  pauseBox.showModal();
};
function writeLine(value) {
  lines.textContent = (lines.textContent + "\n" + value)
    .split("\n")
    .slice(-14)
    .join("\n");
  lines.scrollTop = lines.scrollHeight;
}
function toggleTerminal() {
  if (terminal.open) {
    terminal.close();
    cmd.value = "";
    if (!shopping && !pauseBox.open) capture();
    return;
  }
  keys.clear();
  fire = false;
  board = false;
  scoped = false;
  terminal.showModal();
  cmd.focus();
  if (document.pointerLockElement) document.exitPointerLock();
}
terminal.oncancel = (e) => {
  e.preventDefault();
  toggleTerminal();
};
commandForm.onsubmit = (e) => {
  e.preventDefault();
  const raw = cmd.value.trim().toLowerCase();
  cmd.value = "";
  if (!raw) return;
  const [key, arg] = raw.split(/\s+/);
  const options = {
    volume: soundLevel,
    sensitivity: mouseRate,
    fov: field,
    scale: resolution,
    fps: fpsOn,
    eco: ecoSetting,
  };
  if (key === "help")
    writeLine(
      "status · clear · fps 0/1 · eco 0/1\nvolume 0–100 · sensitivity 25–250\nfov 60–105 · scale 50–100",
    );
  else if (key === "clear") lines.textContent = "";
  else if (key === "status")
    writeLine(
      `${serverLabel || "Быстрая игра"} · ${arena.title} · ${modes[mode].title} · ${state.players.filter((p) => !p.bot).length}/6`,
    );
  else if (Object.hasOwn(options, key)) {
    const el = options[key],
      flag = el.type === "checkbox";
    if (arg !== undefined) {
      if (!Number.isFinite(+arg) || (flag && !["0", "1"].includes(arg)))
        return writeLine("Проверьте значение");
      if (flag) el.checked = arg === "1";
      else el.value = arg;
      syncOptions();
    }
    writeLine(`${key}: ${flag ? Number(el.checked) : el.value}`);
  } else if (ws?.readyState === 1) ws.send(JSON.stringify({ command: raw }));
};
resumeGame.onclick = () => (me ? setPaused(false) : pauseBox.close());
pauseBox.oncancel = (e) => {
  e.preventDefault();
  resumeGame.click();
};
pauseHelp.onclick = () => helpBox.showModal();
leaveMatch.onclick = () => location.reload();

let following, cameraId;
function toggleStore(open) {
  shopping = open;
  fire = false;
  keys.clear();
  if (open && document.pointerLockElement) document.exitPointerLock();
  if (!open) store.hidden = true;
}
// Ignore the browser's synthetic recenter event after locking the pointer.
let ignoreWarp = false;
document.addEventListener("pointerlockchange", () => {
  ignoreWarp = !!document.pointerLockElement;
  if (!ignoreWarp && !terminal.open && !shopping && !pauseBox.open)
    setPaused(true);
  fire = false;
});
function capture() {
  if (document.pointerLockElement) return;
  ignoreWarp = true;
  renderer.domElement.requestPointerLock?.()?.catch(() => {});
}
ready.onclick = () => {
  toggleStore(false);
  capture();
};
const categories = [
  "Основной",
  "Основной",
  "Защита",
  "Для защиты",
  "Основной",
  "Основной",
  "Запасной",
  "Предмет",
  "Основной",
  "Основной",
  "Запасной",
];
const buttons = offers.map((n, j) => {
  const item = shop[n];
  const button = document.createElement("button");
  button.dataset.item = n;
  button.innerHTML = `<kbd>${"1234567890-"[j]}</kbd><b>${item.name}</b><span>${categories[j]}</span><em></em>`;
  button.onclick = () => {
    if (shopping && state.freeze) ws.send(JSON.stringify({ buy: n }));
  };
  choices.append(button);
  return button;
});
function renderStore(p) {
  store.hidden = !shopping || board;
  if (store.hidden) return;
  text(wallet, `$${p.cash}`);
  text(countdown, `РАУНД ${state.round} · ${state.freeze} С`);
  buttons.forEach((button, j) => {
    const n = offers[j],
      price = shop[n].price;
    const owned =
      p.primary === n ||
      (n === 3 && p.armor === 100) ||
      (n === 4 && p.kit) ||
      n === p.secondary ||
      (n === 8 && p.ammo[8]);
    const blocked = owned
      ? "Куплено"
      : n === 4 && (!team || mode !== "classic")
        ? "—"
        : ([1, 2, 5, 6, 11, 12].includes(n) && p.primary) ||
            ([7, 13].includes(n) && p.secondary)
          ? "Занято"
          : "";
    text(button.lastElementChild, blocked || `$${price}`);
    const disabled = !!blocked || price > p.cash;
    if (button.disabled !== disabled) button.disabled = disabled;
  });
}
let displayed = -1,
  switched = 0,
  inspection = 0,
  prevFrame = 0,
  bank = 0;
let sampleStart = 0,
  frameCount = 0,
  previous,
  received = 0;
function draw(t) {
  requestAnimationFrame(draw);
  if (!me || (state.paused && pauseBox.open)) return;
  frameCount++;
  if (t - sampleStart >= 700) {
    if (fpsOn.checked)
      text(
        fpsView,
        Math.round((1000 * frameCount) / (t - sampleStart)) + " FPS",
      );
    frameCount = 0;
    sampleStart = t;
  }
  const fraction = Math.min(1, Math.max(0, (t - received) / 50));
  const eye = viewpoint(state.players, me, following);
  following = eye.id;
  const yaw = eye === me ? a : eye.a;
  text(
    watching,
    eye === me ? "" : `←   НАБЛЮДЕНИЕ   ${eye.name}   ·   +${eye.h}   →`,
  );
  const dt = Math.min(0.1, (t - prevFrame) * 0.001);
  prevFrame = t;
  animateFalls(t);
  drawItems();
  updateEffects(t);
  const expanded = keys.has("map") && !shopping && !board;
  radar.classList.toggle("expanded", expanded);
  let g = radar.getContext("2d");
  g.clearRect(0, 0, 160, 160);
  g.drawImage(radarBase, 0, 0);
  if (ring) {
    const color = ["#ffa834", "#39cdfa"][state.owner] || "#ffffff";
    ring.material.color.set(color);
    g.strokeStyle = color;
    g.beginPath();
    g.arc(80 + zone.x * scaleRadar, 80, zone.r * scaleRadar, 0, Math.PI * 2);
    g.stroke();
  }
  g.save();
  g.translate(80 + scaleRadar * eye.x, 80 + scaleRadar * eye.z);
  g.rotate(-yaw);
  g.fillStyle = "#afff8f55";
  g.beginPath();
  g.moveTo(0, 0);
  g.arc(0, 0, 21, -2.32, -0.82);
  g.fill();
  g.restore();
  for (let m of Object.values(models)) m.visible = false;
  if (state.bomb) {
    models.b.visible = true;
    models.b.position.set(
      state.bomb.x,
      (arena.ground?.(state.bomb.x, state.bomb.z) ?? 0) + 0.16,
      state.bomb.z + 0.247,
    );
    if (lastSecond !== state.time) {
      lastSecond = state.time;
      display.material.map?.dispose();
      display.material.map = moduleSkin(lastSecond);
      display.material.needsUpdate = true;
    }
    g.fillStyle = "red";
    g.fillRect(
      77 + state.bomb.x * scaleRadar,
      77 + state.bomb.z * scaleRadar,
      6,
      6,
    );
  }
  for (let p of state.players) {
    if (!p.h) continue;
    if (p.t === team) {
      g.fillStyle = p === eye ? "lime" : "cyan";
      g.fillRect(77 + scaleRadar * p.x, 77 + scaleRadar * p.z, 6, 6);
      if (expanded) {
        g.font = "bold 6px Arial";
        g.fillText(
          p.name,
          Math.max(1, Math.min(115, 75 + p.x * scaleRadar)),
          p.z < -19 ? 90 + p.z * scaleRadar : 75 + p.z * scaleRadar,
          43,
        );
      }
    }
    if (p === eye) continue;
    let m = models[p.id];
    if (!m) {
      m = models[p.id] = createOperatorMesh(p.t);
      scene.add(m);
      if (p.t === team) {
        m.userData.tag = label(p.name);
        m.add(m.userData.tag);
      }
      m.position.set(p.x, p.y, p.z);
      m.children.forEach((c) => (c.castShadow = false));
    }
    if (m.userData.tag) m.userData.tag.position.y = p.duck ? 1.57 : 2.04;
    m.visible = true;
    const x = m.position.x,
      z = m.position.z;
    const from = previous?.players.find((old) => old.id === p.id);
    if (from?.h && previous.round === state.round)
      m.position
        .set(from.x, from.y, from.z)
        .lerp(temp.set(p.x, p.y, p.z), fraction);
    else m.position.set(p.x, p.y, p.z);
    pose(m, t, p, Math.hypot(m.position.x - x, m.position.z - z));
    m.rotation.y = p.a;
  }
  const prior = previous?.players.find((old) => old.id === eye.id);
  temp.set(eye.x, (eye.duck ? 1.08 : 1.55) + eye.y, eye.z);
  if (prior?.h && previous.round === state.round) {
    temp.x += (prior.x - eye.x) * (1 - fraction);
    temp.z += (prior.z - eye.z) * (1 - fraction);
    temp.y += (prior.y - eye.y) * (1 - fraction);
  }
  cam.position.lerp(temp, cameraId === eye.id ? 1 - Math.exp(-38 * dt) : 1);
  cameraId = eye.id;
  cam.rotation.set(eye === me ? pitch : eye.look, yaw, 0, "YXZ");
  const longView = [1, 2, 5, 6, 11, 12].includes(eye.weapon);
  const sway =
    Math.hypot(cam.position.x - eye.x, cam.position.z - eye.z) > 0.025
      ? 0.005
      : 0.001;
  gun.position.set(
    (longView ? 0.205 : 0.192) + sway * Math.sin(t * 0.01),
    (longView ? -0.211 : -0.163) +
      0.003 * Math.sin(t * 0.003) +
      sway * Math.sin(t * 0.02),
    (longView ? -0.47 : -0.36) + (performance.now() - last < 80 ? 0.026 : 0),
  );

  if (displayed !== eye.weapon) {
    switched = t;
    displayed = eye.weapon;
    inspection = 0;
  }
  const lift = Math.pow(Math.max(0, 1 - (t - switched) / 270), 2);
  const zoom = scoped && eye.weapon === 5 && eye.h && !eye.reload;
  const kick = eye === me ? Math.max(0, 1 - (t - last) / 135) : 0;
  const inspect = eye === me && keys.has("i") && !fire && !eye.reload && !zoom;
  inspection += ((inspect ? 1 : 0) - inspection) * (1 - Math.exp(-dt * 11));
  const dip = eye.reload ? Math.sin((Math.PI * eye.reload) / 36) : 0;
  gun.position.y -= 0.23 * lift + 0.115 * dip;
  gun.position.y += 0.105 * inspection;
  gun.position.x -= 0.047 * inspection;
  gun.position.z -= 0.11 * inspection;
  gun.rotation.set(
    -0.64 * lift - 0.53 * dip + kick * (eye.weapon === 9 ? 0.67 : 0.055),
    0.19 + inspection * 1.02,
    0.4 * dip + 0.33 * lift - 0.28 * inspection,
  );
  const slide = eye.move === "slide",
    vault = eye.move === "vault" ? Math.min(1, eye.y) : 0;
  const roll = slide ? -0.11 : eye.move === "wall" ? 0.084 : 0;
  bank += (roll - bank) * (1 - Math.exp(-14 * dt));
  cam.rotation.z = bank;
  gun.position.y -= vault * 0.21 + (slide ? 0.053 : 0);
  gun.rotation.z += vault * 0.69 + dip * 0.33;
  if (eye.weapon === 9) {
    const arc = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - last) / 315)));
    gun.position.x += 0.035 - 0.17 * arc;
    gun.position.y -= 0.012 - 0.038 * arc;
    gun.rotation.y += 0.52 * arc - 0.48 * inspection;
    gun.rotation.x -= kick * 0.52;
    gun.rotation.z -= 0.42 * arc;
  }
  if (eye.weapon === 10) {
    gun.rotation.x += 0.64;
    gun.position.y -= 0.055;
    gun.position.z -= 0.04;
  }
  views.forEach((m, i) => (m.visible = i === eye.weapon));
  if (cam.fov !== (zoom ? 27 : field.valueAsNumber)) {
    cam.fov = zoom ? 27 : field.valueAsNumber;
    cam.updateProjectionMatrix();
  }
  cross.classList.toggle("scope", !!zoom);
  text(cross, t < hitUntil ? "×" : "+");
  flash.position.set(
    0,
    0.022,
    [-0.26, -0.59, -0.67, 0, 0, -0.82, -0.63, -0.34][eye.weapon] || -0.4,
  );
  flash.visible =
    eye === me &&
    t - last < 48 &&
    !!shop[eye.weapon].damage &&
    eye.weapon !== 9;
  gun.visible = !!eye.h && !zoom;
  weather?.(t, low);
  renderer.render(scene, cam);
}
let roomQuery = "",
  serverLabel = "";
startServer.onclick = () => {
  text(finderTitle, "Создать сервер");
  text(matchInfo, `${arena.title} · ${modes[mode].title} · 3 × 3`);
  newMatch.hidden = false;
  matchList.hidden = true;
  finder.showModal();
  roomName.focus();
};
newMatch.onsubmit = (e) => {
  e.preventDefault();
  const name = roomName.value.trim();
  if (!name) return;
  roomQuery = "&create=" + encodeURIComponent(name);
  serverLabel = name;
  finder.close();
  startGame();
};
closeFinder.onclick = () => finder.close();
async function listServers() {
  if (!finder.open || matchList.hidden) return;
  try {
    const response = await fetch("./servers");
    if (!response.ok) throw Error();
    const rooms = await response.json();
    matchList.replaceChildren();
    if (!rooms.length)
      text(matchList, "Пока нет открытых серверов. Создайте свой.");
    for (const row of rooms) {
      const b = document.createElement("button"),
        [a, d] = row.teams;
      text(
        b,
        `${row.name}　·　${arenas[row.map].title} / ${modes[row.mode].title}　·　${a + d}/6`,
      );
      b.disabled = a + d >= 6;
      b.onclick = () => {
        roomQuery = "&join=" + encodeURIComponent(row.id);
        serverLabel = row.name;
        mode = row.mode;
        arena = arenas[row.map];
        if (row.teams[team] >= 3) team = 1 - team;
        finder.close();
        startGame();
      };
      matchList.append(b);
    }
  } catch {
    text(matchList, "Список недоступен. Повторяем подключение…");
  }
}
findServer.onclick = () => {
  text(finderTitle, "Серверы LAN");
  newMatch.hidden = true;
  matchList.hidden = false;
  text(matchList, "Поиск…");
  finder.showModal();
  listServers();
};
setInterval(listServers, 3000);
go.onclick = startGame;
function startGame() {
  text(pauseTitle, "ПАУЗА");
  text(resumeGame, "▶　 ПРОДОЛЖИТЬ");
  leaveMatch.hidden = pauseNote.hidden = false;
  if (ws) return;
  try {
    localStorage.setItem("rift.map", arena.id);
    localStorage.setItem("rift.name", nick.value.trim());
    localStorage.setItem("rift.mode", mode);
  } catch {}
  audio = new AudioContext();
  master = audio.createGain();
  master.connect(audio.destination);
  syncOptions();
  init();
  menu.style.display = "none";
  renderer.domElement.onclick = () => {
    if (!shopping) capture();
  };
  ws = new WebSocket(
    (location.protocol === "https:" ? "wss" : "ws") +
      "://" +
      location.host +
      "/?map=" +
      arena.id +
      "&mode=" +
      mode +
      roomQuery,
  );
  a = team ? Math.PI : 0;
  ws.onopen = () => ws.send(JSON.stringify({ team, name: nick.value }));
  ws.onclose = (e) => {
    terminal.close();
    helpBox.close();
    pauseBox.close();
    store.hidden = true;
    document.exitPointerLock();
    menu.style.display = "";
    statusText.textContent =
      e.code === 4000
        ? "КОМАНДА ЗАПОЛНЕНА · ОБНОВИТЕ СТРАНИЦУ"
        : e.code === 4004
          ? "СЕРВЕР ЗАКРЫТ · ОБНОВИТЕ СТРАНИЦУ"
          : "СВЯЗЬ ПОТЕРЯНА · ОБНОВИТЕ СТРАНИЦУ";
    go.onclick = () => location.reload();
  };
  ws.onmessage = (e) => {
    let data = JSON.parse(e.data);
    if (data.notice) {
      writeLine(data.notice);
      return;
    }
    if (data.id) {
      id = data.id;
      return;
    }
    if (state?.round !== data.round) {
      animateFalls(0, true);
      toggleStore(!!data.freeze);
      a = team ? Math.PI : 0;
      pitch = 0;
      fire = false;
    }
    if (!data.freeze && shopping) toggleStore(false);
    for (const old of state?.players || []) {
      if (models[old.id] && !data.players.some((q) => q.id === old.id)) {
        let m = models[old.id];
        scene.remove(m);
        const tag = m.userData.tag;
        if (tag) {
          tag.material.map.dispose();
          tag.material.dispose();
        }
        // Models borrow immutable geometries and materials from the team template.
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
        tone.connect(gain).connect(master);
        tone.start();
        tone.stop(now + 0.11);
        stepTime = performance.now();
        break;
      }
    }
    if (state)
      for (const q of data.players) {
        const old = state.players.find((o) => o.id === q.id);
        if (old?.h && !q.h && state.round === data.round)
          fall(
            scene,
            old,
            performance.now(),
            arena.walls,
            arena.ground?.(old.x, old.z, old.y),
          );
        if (old && old.shot !== q.shot) burst(q);
      }
    previous = state;
    received = performance.now();
    state = data;
    if (pauseBox.open) pauseInfo(data);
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
    renderStore(p);
    text(
      hud,
      `${modes[mode].title}  ·  ${data.score[0]}   /   ${data.freeze ? "Закупка · B · " + data.freeze : (data.bomb ? "🔴 " : "") + data.time + " с"}   /   ${data.score[1]}${ring ? `\n${data.held[0]} с   ◇   ${data.held[1]} с` : ""}\n${data.end || (!p.h ? (p.wait ? `Возрождение: ${Math.ceil(p.wait / 20)} с` : "Вы выбыли до следующего раунда") : p.progress ? "E · " + Math.floor((p.progress / (p.kit ? 30 : 60)) * 100) + "%" : !shopping && !document.pointerLockElement ? "Нажмите на экран для захвата мыши" : "")}`,
    );
    text(
      stats,
      `${p.name}  ${team ? "ЗАЩИТА" : "АТАКА"}   + ${p.h}   ◇ ${p.armor}   $${p.cash}   ${shop[p.weapon].name}  ${!shop[p.weapon].size || p.weapon === 8 ? "" : p.reload ? "Перезарядка" : p.ammo[p.weapon] + " / " + p.reserve[p.weapon]}  ${low ? "ECO" : ""}`,
    );
    text(log, data.feed.join("\n"));
    text(
      panel,
      board
        ? `РАУНД ${data.round} · ДО ${modes[mode].wins} ПОБЕД      К / С\n` +
            data.players
              .slice()
              .sort((a, b) => a.t - b.t || b.k - a.k)
              .map(
                (q) =>
                  `${q.t ? "Защита" : "Атака "}  ${q.name.padEnd(16)} ${q.bot ? "БОТ" : q === p ? " ВЫ" : "   "}  ${q.h ? "●" : "×"}    ${q.k} / ${q.deaths}`,
              )
              .join("\n")
        : "",
    );
  };
}
const binding = {
  KeyQ: "map",
  KeyI: "i",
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
  if (!me || helpBox.open) return;
  if (
    ["Backquote", "F1"].includes(e.code) ||
    (terminal.open && e.code === "Escape")
  ) {
    e.preventDefault();
    if (!e.repeat) toggleTerminal();
    return;
  }
  if (terminal.open) return;
  if (e.code === "Escape" || e.code === "KeyP") {
    e.preventDefault();
    if (!e.repeat) setPaused(!pauseBox.open);
    return;
  }
  if (pauseBox.open) return;
  if (e.code === "Tab") {
    e.preventDefault();
    board = true;
  }
  if (e.repeat) return;
  if (e.code === "KeyM") location.reload();
  if (!me.h && ["ArrowLeft", "ArrowRight"].includes(e.code)) {
    following = viewpoint(
      state.players,
      me,
      following,
      e.code === "ArrowLeft" ? -1 : 1,
    ).id;
    return;
  }
  if (e.code === "KeyB" && state.freeze) {
    toggleStore(!shopping);
    if (!shopping) capture();
  }

  if (e.code === "KeyF") {
    ecoSetting.checked = !low;
    syncOptions();
  }
  if (e.code === "KeyG" && !shopping) ws.send(JSON.stringify({ drop: true }));
  if (shopping && (e.code === "Minus" || /^Digit[0-9]$/.test(e.code))) {
    const i = e.code === "Minus" ? 10 : "1234567890".indexOf(e.code.at(-1));
    buttons[i].click();
  } else if (!shopping && /^Digit[1-5]$/.test(e.code))
    ws.send(JSON.stringify({ slot: +e.code.at(-1) }));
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
  if (terminal.open || pauseBox.open || shopping || !me?.h) return;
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
  if (
    !terminal.open &&
    !pauseBox.open &&
    !shopping &&
    me?.h &&
    (document.pointerLockElement || e.buttons & 2)
  ) {
    if (ignoreWarp) {
      ignoreWarp = false;
      return;
    }
    a -= e.movementX * mouseRate.valueAsNumber * 0.00002;
    pitch = T.MathUtils.clamp(
      pitch - e.movementY * mouseRate.valueAsNumber * 0.00002,
      -1.45,
      1.45,
    );
  }
};
setInterval(() => {
  if (pauseBox.open || ws?.readyState !== 1 || ws.bufferedAmount > 2048) return;
  let input = JSON.stringify({
    a,
    pitch,
    keys: [...keys].filter((k) => k !== "i" && k !== "map").join(""),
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
