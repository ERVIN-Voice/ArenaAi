import { arenas } from "./map.js";
export const shop = [
  { name: "Искра", price: 0, size: 12, damage: 23, delay: 5 },
  { name: "Вектор", price: 1200, size: 24, damage: 19, delay: 2 },
  { name: "Шторм", price: 2400, size: 30, damage: 34, delay: 3 },
  { name: "Броня", price: 650 },
  { name: "Комплект защиты", price: 400 },
  { name: "Зенит", price: 2900, size: 5, damage: 104, delay: 25 },
  { name: "Волна", price: 1500, size: 8, damage: 16, delay: 16 },
  { name: "Оникс", price: 700, size: 7, damage: 45, delay: 7 },
  { name: "Импульс", price: 300, size: 1 },
  { name: "Клинок", price: 0, damage: 55, delay: 10 },
  { name: "Модуль", price: 0 },
  { name: "Пульсар", price: 1850, size: 40, damage: 13, delay: 2 },
  { name: "Комета", price: 2200, size: 14, damage: 49, delay: 6 },
  { name: "Неон", price: 900, size: 18, damage: 18, delay: 3 },
];
export const offers = [1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 13];
export function buy(p, n) {
  const item = shop[n];
  if (
    !Number.isInteger(n) ||
    !item ||
    !n ||
    !offers.includes(n) ||
    !p.h ||
    p.cash < item.price
  )
    return false;
  if (n === 8) {
    if (p.ammo[n]) return false;
    p.ammo[n] = 1;
  } else if (n === 7 || n === 13) {
    if (p.secondary) return false;
    p.secondary = n;
    p.weapon = n;
    p.ammo[n] = item.size;
    p.reserve[n] = item.size * 5;
    p.reload = 0;
  } else if (n === 4) {
    if (!p.t || p.kit) return false;
    p.kit = true;
  } else if (n === 3) {
    if (p.armor === 100) return false;
    p.armor = 100;
  } else {
    if (p.primary) return false;
    p.primary = n;
    p.ammo[n] = item.size;
    p.reserve[n] = item.size * 3;
    p.weapon = n;
    p.reload = 0;
  }
  p.cash -= item.price;
  return true;
}
// Precompute wall bounds once; test the ray against each rectangle, not every step.
export function target(p, players, { bounds, ground } = arenas.medina) {
  const dx = -Math.sin(p.a),
    dz = -Math.cos(p.a);
  let hit,
    near = Infinity;
  for (const q of players) {
    if (q.t === p.t || !q.h) continue;
    const x = q.x - p.x,
      z = q.z - p.z,
      d = x * dx + z * dz;
    if (d <= 0 || d >= near || Math.abs(x * dz - z * dx) > 0.41) continue;
    near = d;
    hit = q;
  }
  if (!hit) return [];
  if (ground) {
    const start = (p.y ?? 0) + (p.duck ? 1.08 : 1.55),
      end = (hit.y ?? 0) + (hit.duck ? 0.77 : 1.13);
    for (let s = 0.35; s < near; s += 0.35) {
      const y = start + ((end - start) * s) / near;
      if (ground(p.x + s * dx, p.z + s * dz, y) > y) return [];
    }
  }
  const ix = 1 / (dx || 1e-12),
    iz = 1 / (dz || 1e-12);
  for (const [left, right, top, bottom] of bounds) {
    const a = (left - p.x) * ix,
      b = (right - p.x) * ix,
      c = (top - p.z) * iz,
      d = (bottom - p.z) * iz;
    if (
      Math.max(0, Math.min(a, b), Math.min(c, d)) <=
      Math.min(near, Math.max(a, b), Math.max(c, d))
    )
      return [];
  }
  return [hit, near];
}
// A dead player may only follow a living member of their own team.
export function viewpoint(players, self, previous, step = 0) {
  if (self.h) return self;
  const options = players.filter((p) => p.t === self.t && p.h > 0);
  if (!options.length) return self;
  const index = options.findIndex((p) => p.id === previous);
  return options[
    index < 0 ? 0 : (index + step + options.length) % options.length
  ];
}
export const modes = {
  classic: {
    title: "Закладка",
    seconds: 120,
    wins: 7,
    hint: "Точки A и B · до 7 побед",
  },
  elimination: {
    title: "Выбывание",
    seconds: 75,
    wins: 5,
    hint: "Без возрождений · до 5 побед",
  },
  control: {
    title: "Контроль площади",
    seconds: 120,
    wins: 3,
    hint: "Удерживайте центр 20 с · возрождение через 4 с",
  },
};
export function nickname(raw, players) {
  const base =
    (typeof raw === "string" ? raw : "")
      .normalize("NFC")
      .replace(/[^\p{L}\p{N}_ -]/gu, "")
      .trim()
      .replace(/ +/g, " ")
      .slice(0, 16)
      .trim() || "Игрок";
  let name = base;
  for (
    let n = 2;
    players.some((p) => p.name.toLowerCase() === name.toLowerCase());
    n++
  )
    name = base.slice(0, 15 - String(n).length) + "_" + n;
  return name;
}
export const zone = { x: 1, z: 0, r: 3.5 };
export function controlOwner(players) {
  const teams = new Set(
    players
      .filter((p) => p.h && Math.hypot(p.x - zone.x, p.z - zone.z) <= zone.r)
      .map((p) => p.t),
  );
  return teams.size === 1 ? [...teams][0] : -1;
}
