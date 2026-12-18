import { arenas } from "./public/map.js";
import { target } from "./public/rules.js";
// Walkable cells and legal diagonal connections are shared across all agents.
const graphs = new WeakMap();
function graph(arena) {
  if (graphs.has(arena)) return graphs.get(arena);
  const { clear, limit = 24 } = arena;
  const cells = new Map();
  for (let x = -limit; x <= limit; x++)
    for (let z = -limit; z <= limit; z++)
      if (clear(x, z, 0.42))
        cells.set(x * 128 + z, {
          x,
          z,
          height: arena.ground?.(x, z) ?? 0,
          links: [],
        });
  for (const cell of cells.values())
    for (const dx of [-1, 0, 1])
      for (const dz of [-1, 0, 1]) {
        const { x, z } = cell,
          next = cells.get((x + dx) * 128 + z + dz);
        if (
          next &&
          cell !== next &&
          Math.abs(cell.height - next.height) < 0.59 &&
          cells.has((x + dx) * 128 + z) &&
          cells.has(x * 128 + z + dz)
        )
          cell.links.push(next);
      }
  graphs.set(arena, cells);
  return cells;
}
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function nearest(p, cells) {
  const exact = cells.get(Math.round(p.x) * 128 + Math.round(p.z));
  if (exact) return exact;
  let best,
    d = Infinity;
  for (const c of cells.values()) {
    const n = distance(c, p);
    if (n < d) {
      best = c;
      d = n;
    }
  }
  return best;
}
// Reverse BFS: bots heading toward the same cell reuse the next-hop tree.
// Bound the cache so transient goal positions cannot grow it indefinitely.
const paths = new WeakMap();
export function route(start, goal, arena = arenas.medina) {
  const cells = graph(arena),
    first = nearest(start, cells),
    last = nearest(goal, cells);
  if (!paths.has(arena)) paths.set(arena, new Map());
  const cache = paths.get(arena);
  let next = cache.get(last);
  if (!next) {
    next = new Map([[last, null]]);
    const queue = [last];
    for (let i = 0; i < queue.length; i++) {
      const current = queue[i];
      for (const n of current.links)
        if (!next.has(n)) {
          next.set(n, current);
          queue.push(n);
        }
    }
    if (cache.size >= 24) cache.delete(cache.keys().next().value);
    cache.set(last, next);
  }
  const path = [];
  for (let n = next.get(first); n; n = next.get(n)) path.push(n);
  return path;
}
const minds = new WeakMap();
export function resetBot(p) {
  minds.delete(p);
}
const delta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const bearing = (a, b) => Math.atan2(a.x - b.x, a.z - b.z);
function turn(p, a) {
  p.a += Math.max(-0.15, Math.min(0.15, delta(a - p.a)));
}
export function think(
  p,
  players,
  bomb,
  round,
  mode = "classic",
  arena = arenas.medina,
) {
  if (!minds.has(p))
    minds.set(p, {
      tick: 0,
      route: [],
      memory: 0,
      side: (p.slot === 1 ? round : p.slot / 2) % 2 ? 1 : -1,
    });
  const m = minds.get(p);
  m.tick++;
  let seen,
    closest = 36;
  for (const q of players) {
    if (!q.h || q.t === p.t) continue;
    let d = distance(p, q),
      angle = bearing(p, q);
    if (d >= closest || Math.abs(delta(angle - p.a)) > 1.12) continue;
    if (
      target(
        { x: p.x, z: p.z, t: p.t, y: p.y, a: angle },
        players,
        arena,
      )[0] === q
    ) {
      seen = q;
      closest = d;
    }
  }
  if (seen) {
    if (m.focus !== seen.id) {
      m.focus = seen.id;
      m.wait = 5 + Math.floor(Math.random() * 7);
    }
    m.memory = 48;
    m.last = { x: seen.x, z: seen.z };
    if (m.tick % 6 === 0 || m.error === undefined)
      m.error = (Math.random() - 0.5) * 0.085;
    const aim = bearing(p, seen) + m.error;
    turn(p, aim);
    return {
      keys: p.progress
        ? "e"
        : p.reload
          ? "s"
          : m.tick % 60 < 10
            ? "a"
            : m.tick % 60 > 49
              ? "d"
              : "",
      fire:
        --m.wait <= 0 && Math.abs(delta(aim - p.a)) < 0.06 && m.tick % 22 < 14,
      pitch: Math.atan2(
        (seen.duck ? 0.77 : 1.13) + seen.y - p.y - 1.55,
        closest,
      ),
    };
  }
  m.focus = null;
  let goal = bomb || arena.sites[+(m.side > 0)];
  if (!bomb && p.t && p.slot === 1) goal = { x: 0, z: -4 };
  if (!bomb && !p.t && p.slot !== 1 && p.z > 4)
    goal = arena.lanes[+(m.side > 0)];
  if (mode === "control") goal = { x: p.slot + 0.2, z: p.t ? -1 : 1 };
  if (mode === "elimination") goal = { x: 1, z: p.t ? 2 : -2 };
  if (!bomb && m.memory-- > 0) goal = m.last;
  if (distance(p, goal) < (bomb ? 2 : 1.2)) {
    turn(p, (p.t ? Math.PI : 0) + Math.sin(m.tick * 0.035) * 1.35);
    return { keys: "e", fire: false, pitch: 0 };
  }
  if (m.goal !== goal.x + ":" + goal.z || (m.tick + p.id * 7) % 45 === 0) {
    m.route = route(p, goal, arena);
    m.goal = goal.x + ":" + goal.z;
  }
  while (m.route.length && distance(p, m.route[0]) < 0.26) m.route.shift();
  const a = bearing(p, m.route[0] || goal);
  turn(p, a);
  return {
    keys: Math.abs(delta(a - p.a)) < 0.16 ? "we" : "e",
    fire: false,
    pitch: 0,
  };
}
