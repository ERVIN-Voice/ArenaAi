import { arenas } from "./public/map.js";
const motion = new WeakMap();
export function resetMotion(p) {
  motion.set(p, { cool: 0, push: 0 });
  p.move = "";
  p.v = 0;
}
function vaultPath(p, dx, dz, walls) {
  // Sweep the complete path, accepting one crate and a clear landing only.
  let obstacle;
  for (let n = 1; n <= 60; n++) {
    const x = p.x + (dx * n) / 10,
      z = p.z + (dz * n) / 10;
    const hits = walls.filter(
      ([a, b, w, d]) =>
        Math.abs(x - a) < w / 2 + 0.36 && Math.abs(z - b) < d / 2 + 0.36,
    );
    if (!hits.length) {
      if (obstacle)
        return {
          x: p.x,
          z: p.z,
          dx: x - p.x,
          dz: z - p.z,
          height: obstacle[4] + 0.1,
          step: 0,
        };
      if (n > 11) break;
      continue;
    }
    if (
      hits.length !== 1 ||
      hits[0][5] !== "crate" ||
      (obstacle && hits[0] !== obstacle)
    )
      return null;
    obstacle = hits[0];
  }
  return null;
}
export function advance(p, keys, arena = arenas.medina) {
  const base = arena.ground?.(p.x, p.z, p.y) ?? 0;
  p.y -= base;
  const clear = arena.ground
    ? (x, z) =>
        arena.clear(x, z) && arena.ground(x, z, base) <= base + 0.58 + p.y
    : arena.clear;
  step(p, keys, { walls: arena.walls, clear });
  const floor = arena.ground?.(p.x, p.z, base) ?? 0;
  p.y += Number.isFinite(floor) ? floor : base;
}
function step(p, keys, { walls, clear }) {
  if (!motion.has(p)) resetMotion(p);
  const m = motion.get(p),
    jump = keys.includes(" "),
    crouch = keys.includes("c"),
    forward = keys.includes("w");
  const pressed = jump && !m.jump,
    slide = crouch && !m.crouch;
  m.jump = jump;
  m.crouch = crouch;
  if (m.cool) m.cool--;
  const c = Math.cos(p.a),
    s = Math.sin(p.a);
  if (pressed && forward && !p.y && !crouch && !p.bot)
    m.vault = vaultPath(p, -s, -c, walls);
  if (m.vault) {
    const v = m.vault,
      t = ++v.step / 18,
      u = Math.max(0, Math.min(1, (t - 0.25) * 2));
    p.move = "vault";
    p.duck = false;
    p.x = v.x + u * v.dx;
    p.z = v.z + u * v.dz;
    p.y = v.height * Math.sin(Math.min(t, 1 - t, 0.25) * Math.PI * 2);
    p.v = 0;
    if (t >= 1) {
      m.vault = null;
      p.move = "";
      p.y = 0;
    }
    return;
  }
  if (slide && forward && !m.cool && !p.y && !p.bot) {
    m.slide = 11;
    m.cool = 32;
    m.dx = -s;
    m.dz = -c;
  }
  if (pressed && !crouch) {
    if (!p.y) {
      p.v = 0.23;
      m.slide = 0;
    } else if (!m.kicked && !p.bot) {
      for (const [x, z] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        if (!clear(p.x + x * 0.4, p.z + z * 0.4)) {
          m.kicked = true;
          m.dx = -x;
          m.dz = -z;
          m.push = 7;
          p.v = 0.21;
          break;
        }
    }
  }
  p.duck = !!m.slide || (crouch && !p.y);
  p.move = m.slide ? "slide" : m.push ? "wall" : "";
  const f = forward - keys.includes("s"),
    l = keys.includes("d") - keys.includes("a");
  const speed =
    (p.bot ? 0.14 : p.duck ? 0.095 : keys.includes("q") ? 0.13 : 0.26) /
    Math.max(1, Math.hypot(f, l));
  let dx = (l * c - f * s) * speed,
    dz = -(f * c + l * s) * speed;
  if (m.slide || m.push) {
    const force = m.slide ? 0.15 + 0.026 * m.slide : 0.32;
    dx = m.dx * force;
    dz = m.dz * force;
    if (m.slide) m.slide--;
    else m.push--;
  }
  if (clear(p.x + dx, p.z)) p.x += dx;
  if (clear(p.x, p.z + dz)) p.z += dz;
  p.y = Math.max(0, p.y + p.v);
  p.v -= 0.025;
  if (!p.y) {
    p.v = 0;
    m.kicked = false;
  }
}
