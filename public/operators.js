import { buildModel, modelIds } from "./art.js";
import { shop } from "./rules.js";
import * as T from "./three.module.js";
import { RoundedBoxGeometry } from "./geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "./utils/BufferGeometryUtils.js";

// Build once per faction. Bake clothing and accessories into their local joint space.
const templates = new Map();
// A single, mipmapped swatch atlas keeps cloth and lenses in the same draw call.
function textiles() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, 512, 512);
  let seed = 241;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) {
    const x = random() * 512,
      y = random() * 315;
    ctx.fillStyle = i % 2 ? "#141d2a50" : "#1f120b30";
    for (let j = 0; j < 12; j++)
      ctx.fillRect(
        x + Math.floor(random() * 6) * 7,
        y + Math.floor(random() * 4) * 6,
        7,
        6,
      );
  }
  for (let i = 0; i < 512; i += 4) {
    ctx.fillStyle = "#18131027";
    ctx.fillRect(i, 0, 1, 400);
    ctx.fillRect(0, i, 512, i < 400 ? 1 : 0);
  }
  for (let i = 0; i < 18000; i++) {
    ctx.fillStyle = i % 2 ? "#ffffff54" : "#1012182e";
    ctx.fillRect(random() * 512, random() * 400, 2, 1);
  }
  const lens = ctx.createLinearGradient(0, 406, 0, 508);
  for (const [y, tone] of [
    [0, "#161720"],
    [0.39, "#6b6c73"],
    [0.49, "#313441"],
    [0.55, "#fff"],
    [0.79, "#efefef"],
    [1, "#555"],
  ])
    lens.addColorStop(y, tone);
  ctx.fillStyle = lens;
  ctx.fillRect(0, 406, 512, 106);
  const tex = new T.CanvasTexture(c);
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex;
}
function build(blue) {
  const coat = blue ? 0x385875 : 0xb77540,
    plates = blue ? 0x243646 : 0x604b35,
    trim = blue ? 0x6c90ac : 0xd3a36a,
    flash = blue ? 0x40eaff : 0xff9924,
    rubber = 0x1b2125,
    black = 0x11171b,
    steel = 0x596168;
  const root = new T.Group();
  function joint(parent, name, x, y, z) {
    const g = new T.Group();
    g.name = name;
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  const hips = joint(root, "hips", 0, 0.85, 0),
    body = joint(hips, "body", 0, 0, 0),
    head = joint(body, "head", 0, 0.625, -0.035);
  const pieces = new Map();
  function part(parent, geo, color, x, y, z, rotation = [0, 0, 0]) {
    const mat = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(...rotation)),
      new T.Vector3(1, 1, 1),
    );
    const uv = geo.attributes.uv,
      lens = parent === head && color === flash;
    for (let i = 0; i < uv.count; i++) {
      const v = uv.getY(i);
      uv.setY(
        i,
        lens
          ? 0.804 + v * 0.18
          : color === coat
            ? 0.01 + v * 0.55
            : 0.686 + v * 0.085,
      );
    }
    geo.applyMatrix4(mat);
    if (geo.index) geo = geo.toNonIndexed();
    const c = new T.Color(color),
      colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    if (!pieces.has(parent)) pieces.set(parent, []);
    pieces.get(parent).push(geo);
  }
  function pad(group, color, x, y, z, w, h, d, r = 0.009, rot) {
    part(group, new RoundedBoxGeometry(w, h, d, 1, r), color, x, y, z, rot);
  }
  function oval(group, color, x, y, z, w, h, d, rot) {
    part(
      group,
      new T.SphereGeometry(1, 16, 10).scale(w, h, d),
      color,
      x,
      y,
      z,
      rot,
    );
  }
  function seam(group, color, a, b, r) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b),
      v = end.sub(start),
      mid = start.addScaledVector(v, 0.5);
    const geo = new T.CapsuleGeometry(r, Math.max(0, v.length() - r), 3, 10);
    geo.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        v.normalize(),
      ),
    );
    part(group, geo, color, ...mid.toArray());
  }
  function contour(group, color, profile, depth) {
    part(
      group,
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        24,
      ).scale(1, 1, depth),
      color,
      0,
      0,
      0,
    );
  }
  // Fitted jacket, ribbing, webbing and a raised collar.
  contour(
    body,
    coat,
    [
      [0.16, -0.075],
      [0.22, -0.03],
      [0.2, 0.1],
      [0.214, 0.16],
      [0.21, 0.19],
      [0.27, 0.44],
      [0.275, 0.5],
      [0.195, 0.56],
      [0.098, 0.59],
      [0, 0.59],
    ],
    0.72,
  );
  pad(body, plates, 0, 0.331, -0.073, 0.421, 0.389, 0.255, 0.052);
  pad(body, black, 0, 0.048, 0, 0.454, 0.079, 0.327, 0.03);
  pad(body, steel, 0, 0.048, -0.17, 0.097, 0.055, 0.018);
  pad(body, rubber, 0, 0.048, -0.18, 0.068, 0.035, 0.01);
  pad(body, plates, 0, 0.327, 0.188, 0.39, 0.443, 0.195, 0.047);
  pad(body, coat, 0, 0.315, 0.278, 0.314, 0.289, 0.075, 0.024);
  for (let j = 0; j < 4; j++)
    pad(body, rubber, 0, 0.212 + j * 0.051, 0.32, 0.296, 0.024, 0.009);
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.121;
    pad(body, rubber, x, 0.244, -0.216, 0.117, 0.182, 0.073, 0.013);
    pad(body, plates, x, 0.236, -0.24, 0.106, 0.152, 0.058, 0.011);
    pad(body, trim, x, 0.274, -0.27, 0.089, 0.018, 0.005);
    pad(body, black, x, 0.232, -0.269, 0.021, 0.074, 0.009);
  }
  pad(body, black, 0, 0.417, -0.207, 0.199, 0.077, 0.018);
  for (let j = -1; j <= 1; j++)
    pad(
      body,
      flash,
      j * 0.037,
      0.418,
      -0.22,
      0.019,
      0.046,
      0.006,
      0.002,
      [0, 0, -0.34],
    );
  for (const s of [-1, 1]) {
    pad(body, rubber, s * 0.158, 0.467, -0.119, 0.084, 0.227, 0.146, 0.017, [
      0,
      0,
      -s * 0.16,
    ]);
    pad(body, trim, s * 0.158, 0.467, -0.192, 0.051, 0.17, 0.016, 0.004, [
      0,
      0,
      -s * 0.16,
    ]);
    pad(body, steel, s * 0.16, 0.454, -0.207, 0.067, 0.043, 0.014);
    pad(body, plates, s * 0.232, 0.059, 0.025, 0.092, 0.119, 0.152, 0.015);
    pad(body, trim, s * 0.236, 0.085, 0.025, 0.093, 0.022, 0.153);
    pad(body, flash, s * 0.103, 0.427, 0.316, 0.055, 0.024, 0.01);
  }
  // Distinct head silhouettes: wrapped scarf versus hard shell and headset.
  oval(head, rubber, 0, 0.133, 0, 0.139, 0.179, 0.153);
  if (blue) {
    contour(
      head,
      plates,
      [
        [0.135, 0.121],
        [0.162, 0.155],
        [0.166, 0.235],
        [0.149, 0.287],
        [0.101, 0.326],
        [0, 0.343],
      ],
      1.12,
    );
    pad(head, black, 0, 0.223, -0.135, 0.304, 0.032, 0.138, 0.012);
    pad(head, steel, 0, 0.269, -0.164, 0.074, 0.068, 0.024);
    pad(head, black, 0, 0.269, -0.181, 0.048, 0.045, 0.018);
    for (const s of [-1, 1]) {
      pad(head, trim, s * 0.149, 0.219, 0.018, 0.032, 0.037, 0.162);
      oval(head, black, s * 0.147, 0.116, 0.016, 0.042, 0.084, 0.067);
      oval(head, plates, s * 0.168, 0.116, 0.016, 0.031, 0.066, 0.054);
    }
    seam(head, rubber, [0.168, 0.105, -0.01], [0.102, 0.041, -0.17], 0.009);
    oval(head, steel, 0.101, 0.039, -0.169, 0.021, 0.016, 0.027);
  } else {
    oval(head, 0x863c24, 0, 0.217, 0.024, 0.161, 0.14, 0.171);
    for (let j = 0; j < 4; j++)
      oval(
        head,
        j % 2 ? 0xa9522e : 0xbf683b,
        0,
        0.223 + j * 0.022,
        0.012,
        0.168 - j * 0.005,
        0.044,
        0.18 - j * 0.004,
        [0.03, j * 0.03, j % 2 ? 0.052 : -0.061],
      );
    pad(
      body,
      0x9f4e28,
      -0.189,
      0.395,
      0.14,
      0.113,
      0.402,
      0.049,
      0.02,
      [-0.2, 0, -0.32],
    );
  }
  for (let j = 0; j < 3; j++)
    oval(
      body,
      blue ? plates : [0xad5028, 0xdf8a44, 0x8e3f21][j],
      0,
      0.568 + j * 0.043,
      -0.007,
      0.226 - j * 0.015,
      0.066,
      0.195 - j * 0.008,
      [0.1, 0, j % 2 ? 0.12 : -0.1],
    );
  pad(head, black, 0, 0.152, -0.13, 0.298, 0.101, 0.089, 0.036);
  for (const s of [-1, 1]) {
    const rot = [0, s * -0.27, s * 0.09];
    oval(
      head,
      blue ? 0x097998 : 0xc05512,
      s * 0.069,
      0.153,
      -0.167,
      0.069,
      0.04,
      0.028,
      rot,
    );
    oval(head, flash, s * 0.069, 0.164, -0.174, 0.062, 0.021, 0.024, rot);
    oval(head, 0xf2f7ff, s * 0.064, 0.175, -0.192, 0.035, 0.004, 0.004, rot);
  }
  for (let j = 0; j < 3; j++)
    pad(
      head,
      steel,
      0,
      0.044 + j * 0.015,
      -0.148,
      0.056 + j * 0.014,
      0.004,
      0.013,
    );
  // Separate hip, knee and boot pivots allow a planted crouching pose.
  for (const s of [-1, 1]) {
    const thigh = joint(hips, "thigh" + s, s * 0.126, 0, 0),
      shin = joint(thigh, "shin" + s, 0, -0.385, 0),
      foot = joint(shin, "foot" + s, 0, -0.368, 0);
    for (let k = 0; k < 3; k++) {
      oval(thigh, coat, 0, -0.09 - k * 0.058, 0, 0.113, 0.046, 0.116, [
        0.12 * s,
        0,
        (k - 1) * 0.18,
      ]);
      oval(shin, coat, 0, -0.13 - k * 0.049, 0, 0.096, 0.042, 0.097, [
        0.16,
        0,
        (k - 1) * 0.24,
      ]);
    }
    seam(thigh, coat, [0, -0.015, 0], [0, -0.326, 0], 0.111);
    pad(thigh, plates, s * 0.083, -0.184, 0.006, 0.092, 0.168, 0.156, 0.019);
    pad(thigh, trim, s * 0.124, -0.145, 0.006, 0.015, 0.034, 0.14);
    oval(thigh, rubber, 0, -0.283, 0, 0.111, 0.027, 0.113);
    seam(shin, coat, [0, -0.023, 0], [0, -0.279, 0], 0.091);
    pad(shin, plates, 0, -0.021, -0.086, 0.158, 0.175, 0.072, 0.033);
    pad(shin, rubber, 0, -0.022, -0.122, 0.109, 0.102, 0.022, 0.011);
    for (let k = -1; k <= 1; k++)
      pad(shin, steel, 0, k * 0.024 - 0.022, -0.134, 0.081, 0.007, 0.005);
    oval(shin, rubber, 0, -0.291, 0, 0.091, 0.129, 0.097);
    pad(foot, rubber, 0, -0.019, -0.042, 0.179, 0.119, 0.294, 0.033);
    pad(foot, black, 0, -0.071, -0.042, 0.185, 0.046, 0.305, 0.014);
    for (let k = 0; k < 3; k++)
      pad(foot, steel, 0, 0.043, -0.081 - k * 0.024, 0.093, 0.01, 0.009);
    const elbow = [s * 0.337, 0.196, -0.144],
      hand = [s > 0 ? 0.094 : 0.036, 0.357, s > 0 ? -0.328 : -0.518];
    const upper = joint(body, "upper" + s, s * 0.235, 0.469, 0),
      lower = joint(
        upper,
        "lower" + s,
        elbow[0] - s * 0.235,
        elbow[1] - 0.469,
        elbow[2],
      );
    seam(upper, coat, [s * 0.235, 0.469, 0], elbow, 0.095);
    oval(upper, plates, s * 0.292, 0.431, -0.052, 0.099, 0.109, 0.116);
    pad(upper, flash, s * 0.385, 0.42, -0.064, 0.032, 0.043, 0.117, 0.008, [
      0,
      0,
      s * 0.24,
    ]);
    seam(lower, plates, elbow, hand, 0.078);
    oval(lower, rubber, ...elbow, 0.086, 0.094, 0.091);
    for (let j = 0; j < 4; j++)
      oval(
        lower,
        rubber,
        hand[0],
        hand[1] + 0.033 - 0.021 * j,
        hand[2] - 0.048,
        0.061,
        0.014,
        0.035,
      );
    oval(lower, black, ...hand, 0.069, 0.077, 0.083);
    // Apparel was drawn in torso space; centre the meshes on their pivots.
    for (const geo of pieces.get(upper)) geo.translate(-s * 0.235, -0.469, 0);
    for (const geo of pieces.get(lower))
      geo.translate(-elbow[0], -elbow[1], -elbow[2]);
  }
  const fabric = new T.MeshStandardMaterial({
    vertexColors: true,
    map: textiles(),
    roughness: 0.73,
  });
  for (const [pivot, geos] of pieces) {
    const mesh = new T.Mesh(mergeGeometries(geos), fabric);
    mesh.receiveShadow = true;
    pivot.add(mesh);
  }
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.26, 0.93),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 st;void main(){gl_FragColor=vec4(.04,.02,.01,.55*(1.-smoothstep(.05,.5,length(st-.5))));}",
    }),
  );
  shadow.name = "shadow";
  shadow.rotation.x = -Math.PI / 2;
  root.add(shadow);
  return root;
}
export function createOperatorMesh(team) {
  if (!templates.has(team)) templates.set(team, build(team));
  const model = templates.get(team).clone(),
    rig = model.userData;
  model.traverse((o) => {
    if (o.name) rig[o.name] = o;
  });
  rig.phase = 0;
  rig.crouch = 0;
  rig.speed = 0;
  return model;
}
export function pose(model, t, player, travel = 0) {
  const r = model.userData,
    dt = Math.min(0.1, (t - (r.time ?? t)) / 1000),
    blend = 1 - Math.exp(-dt * 17);
  if (r.itemId !== player.weapon) {
    if (r.item) r.body.remove(r.item);
    r.itemId = player.weapon;
    r.item = buildModel(player.weapon);
    r.item.scale.setScalar(1.22);
    r.item.position.set(0.092, 0.422, -0.335);
    if (player.weapon === 9) {
      r.item.position.set(0.095, 0.37, -0.293);
      r.item.rotation.set(0.26, 0.79, -0.32);
    }
    r.body.add(r.item);
  }
  r.time = t;
  r.crouch += ((player.duck ? 1 : 0) - r.crouch) * blend;
  r.speed += (Math.min(1, travel / Math.max(0.001, dt * 2)) - r.speed) * blend;
  r.phase += Math.min(0.42, travel * 3.8);
  const walk = Math.sin(r.phase) * r.speed,
    c = r.crouch,
    jump = Math.min(1, player.y * 4);
  r.hips.position.y = 0.85 - c * 0.426 + 0.023 * Math.abs(walk);
  r.hips.position.z = 0.13 * c;
  r.body.rotation.x = -0.06 - 0.32 * c + Math.sin(t * 0.003) * 0.009;
  r.body.rotation.y = walk * 0.089;
  r.head.rotation.x = 0.07 + player.look * 0.53 + c * 0.28;
  r.head.rotation.y = -walk * 0.089;
  for (const s of [-1, 1]) {
    const lift = player.move === "vault" ? jump : 0;
    r["upper" + s].rotation.x = -0.43 * lift + 0.06 * s * walk;
    r["lower" + s].rotation.x =
      0.3 * lift -
      (player.reload ? 0.36 * Math.sin((player.reload * Math.PI) / 36) : 0);
    const bend = Math.max(0, s * walk) * 0.46;
    const hip = 0.08 + s * 0.39 * walk + 0.81 * c + jump * (0.56 + s * 0.25);
    const knee = -0.16 - bend - 1.79 * c - 0.83 * jump;
    r["thigh" + s].rotation.set(hip, 0, s * (0.063 + 0.16 * c));
    r["shin" + s].rotation.x = knee;
    r["foot" + s].rotation.x = -hip - knee;
  }
  r.shadow.position.y = 0.014 - player.y;
}

export function setupShowroom(getTeam) {
  const dialog = document.querySelector("#showroom"),
    viewport = dialog.querySelector("canvas"),
    buttons = dialog.querySelectorAll("[data-faction]");
  let renderer,
    world,
    camera,
    actor,
    angle = 0.48,
    zoom = false,
    stance = 0,
    dragging = false;
  let active = 1;
  const itemButton = dialog.querySelector("[data-item]");
  itemButton.onclick = () => {
    active = (active + 1) % modelIds.length;
    itemButton.textContent = shop[modelIds[active]].name + "  →";
  };
  function select(index) {
    if (actor) world.remove(actor);
    actor = createOperatorMesh(index);
    world.add(actor);
    dialog.dataset.blue = index;
    dialog.querySelector("h2").textContent = index ? "ДОЗОР" : "СИРОККО";
    buttons.forEach((b, i) => b.classList.toggle("active", index === i));
  }
  buttons.forEach((b, i) => (b.onclick = () => select(i)));
  viewport.onpointerdown = (e) => {
    viewport.setPointerCapture(e.pointerId);
    dragging = true;
  };
  viewport.onlostpointercapture = () => (dragging = false);
  viewport.onpointermove = (e) => {
    if (dragging) angle += e.movementX * 0.012;
  };
  dialog.querySelector("[data-zoom]").onclick = (e) => {
    zoom = !zoom;
    e.target.textContent = zoom ? "В полный рост" : "Приблизить";
  };
  dialog.querySelector("[data-pose]").onclick = (e) => {
    stance = (stance + 1) % 3;
    e.target.textContent = ["Стойка", "Ходьба", "Приседание"][stance];
  };
  function draw(t) {
    const w = viewport.clientWidth,
      h = viewport.clientHeight;
    if (!w || !h) return;
    if (viewport.width !== w || viewport.height !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const dt = Math.min(0.06, (t - (actor.userData.time ?? t)) / 1000);
    pose(
      actor,
      t,
      { duck: stance === 2, y: 0, look: 0, weapon: modelIds[active] },
      stance === 1 ? dt * 2.7 : 0,
    );
    actor.rotation.y = Math.PI + angle + Math.sin(t * 0.0005) * 0.06;
    const target = (zoom ? 1.42 : 0.94) - actor.userData.crouch * 0.36;
    camera.position.set(
      0,
      target + 0.07,
      (zoom ? 1.85 : 3.88) * Math.max(1, 0.62 / camera.aspect),
    );
    camera.lookAt(0, target, 0);
    renderer.render(world, camera);
  }
  dialog.onclose = () => renderer?.setAnimationLoop(null);
  document.querySelector("#inspect").onclick = () => {
    dialog.showModal();
    if (!renderer) {
      renderer = new T.WebGLRenderer({
        canvas: viewport,
        alpha: true,
        antialias: true,
      });
      world = new T.Scene();
      camera = new T.PerspectiveCamera(31, 1, 0.01, 25);
      world.add(new T.HemisphereLight(0xeaf5ff, 0x997466, 1.5));
      for (const [x, y, z, c, intensity] of [
        [3, 4, 4, 0xffe4bf, 3],
        [-3, 2, -2, 0xa3e5ff, 5],
        [2, 1, -3, 0xffaa55, 3],
      ]) {
        const light = new T.DirectionalLight(c, intensity);
        light.position.set(x, y, z);
        world.add(light);
      }
    }
    select(getTeam());
    renderer.setAnimationLoop(draw);
  };
}
