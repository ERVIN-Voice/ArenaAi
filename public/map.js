// [centre X, centre Z, width, length, height, finish]. Shared by physics, bots and renderer.
export const gates = [
  [0, 8, 7],
  [0, -6, 8],
  [19, -5, 6],
  [19, 6, 6],
];
export const walls = [
  [0, -25, 50, 1, 6],
  [0, 25, 50, 1, 6],
  [-25, 0, 1, 50, 6],
  [25, 0, 1, 50, 6],
  // South: two offset blocks with a cut-through on the east.
  [-10, 12, 12, 8, 7],
  [10, 15, 10, 6, 6],
  [9, 7, 8, 4, 5],
  [-18, 16, 4, 4, 4],
  [-8, 19, 3, 2, 2, "crate"],
  [16, 20, 3, 2, 2.4, "crate"],
  // North: courtyards and the old bathhouse.
  [-10, -11, 10, 10, 6],
  [10, -10, 10, 8, 7],
  [-8, -18, 6, 4, 4],
  [-21, -16, 5, 2, 2.3, "crate"],
  [18, -17, 6, 3, 2.5, "crate"],
  [6, -19, 3, 2, 2, "crate"],
  // Central square, palm well and stepped shopfronts.
  [-3, 0, 3, 3, 2, "well"],
  [5, 1, 3, 3, 2, "crate"],
  [8, -3, 4, 2, 2, "crate"],
  [-6, 6, 2, 2, 2, "crate"],
  [3, -11, 2, 2, 2, "crate"],
  // Market hall on the west, eastern gallery and service lane.
  [-17, 1, 4, 6, 4],
  [-22, 9, 3, 4, 2.2, "crate"],
  [-11, -1, 2, 3, 2, "crate"],
  [13, 0, 4, 4, 5],
  [18, 11, 4, 3, 2.5, "crate"],
  [23, -2, 2, 3, 2, "crate"],
];
for (const [x, z, width] of gates)
  for (const side of [-1, 1])
    walls.push([x + side * (width / 2 + 0.5), z, 1, 1.2, 5.8, "pillar"]);
for (const x of [-23, -15])
  for (const z of [-5, 6]) walls.push([x, z, 0.6, 0.6, 4, "pillar"]);
export function clear(x, z, r = 0.35) {
  return !walls.some(
    ([a, b, w, d]) =>
      Math.abs(x - a) < w / 2 + r && Math.abs(z - b) < d / 2 + r,
  );
}

// Geometry and objective positions are authoritative for a map in every mode.
function arena(id, title, region, geometry, sites, lanes) {
  const bounds = geometry.map(([x, z, w, d]) => [
    x - w / 2,
    x + w / 2,
    z - d / 2,
    z + d / 2,
  ]);
  return {
    id,
    title,
    region,
    walls: geometry,
    sites,
    lanes,
    bounds,
    clear: (x, z, r = 0.35) =>
      !bounds.some(
        ([l, h, t, b]) => x > l - r && x < h + r && z > t - r && z < b + r,
      ),
  };
}
function perimeter(h) {
  return [
    [0, -25, 50, 1, h],
    [0, 25, 50, 1, h],
    [-25, 0, 1, 50, h],
    [25, 0, 1, 50, h],
  ];
}
export const arenas = {
  medina: arena(
    "medina",
    "Бархан",
    "Сахара · Медина",
    walls,
    [
      { x: -20, z: -10 },
      { x: 20, z: -10 },
    ],
    [
      { x: -22, z: 2 },
      { x: 22, z: 2 },
    ],
  ),
  tide: arena(
    "tide",
    "Прилив",
    "Грузовой порт · Ночь",
    [
      ...perimeter(3),
      [-10, 16, 13, 3, 5.8],
      [11, 17, 10, 3, 2.9],
      [-20, 12, 3, 9, 3],
      [-6, 9, 3, 8, 3],
      [6, 9, 3, 10, 5.8],
      [16, 9, 10, 3, 3],
      [-13, 3, 10, 3, 5.8],
      [-18, -2, 3, 6, 3],
      [13, 1, 3, 9, 3],
      [21, 1, 3, 5, 5.8],
      [-7, -5, 3, 9, 3],
      [7, -7, 3, 11, 5.8],
      [15, -14, 11, 3, 3],
      [-15, -15, 13, 3, 5.8],
      [-2, -17, 10, 3, 3],
      [1, 13, 2, 2, 2, "crate"],
      [-14, 10, 2, 2, 2, "crate"],
      [12, 12, 2, 2, 2, "crate"],
      [1, -8, 3, 2, 2, "crate"],
      [-3, 1, 2, 2, 2, "crate"],
      [18, -3, 2, 2, 2, "crate"],
      [13, -19, 3, 2, 2, "crate"],
      [-21, -9, 2, 2, 2, "crate"],
    ],
    [
      { x: -14, z: -10 },
      { x: 17, z: -8 },
    ],
    [
      { x: -22, z: 2 },
      { x: 17, z: 2 },
    ],
  ),
  polar: arena(
    "polar",
    "Полюс",
    "Северная станция · Снег",
    [
      ...perimeter(2.8),
      [-12, 13, 9, 9, 5],
      [12, 12, 11, 6, 6],
      [4, 16, 3, 2, 2, "crate"],
      [0, 8, 8, 3, 4],
      [-20, 5, 5, 6, 4],
      [18, 3, 5, 6, 5],
      [-9, 1, 4, 6, 6],
      [8, -2, 5, 7, 4],
      [-15, -12, 6, 7, 5],
      [16, -12, 5, 10, 6],
      [0, -10, 12, 4, 5],
      [-5, -17, 7, 3, 3.5],
      [9, -18, 6, 3, 4],
      [-5, 5, 2, 2, 2, "crate"],
      [5, 5, 2, 2, 2, "crate"],
      [-19, -5, 3, 2, 2, "crate"],
      [-22, 15, 2, 2, 2, "crate"],
      [21, 14, 2, 3, 2, "crate"],
      [-1, -5, 3, 2, 2, "crate"],
      [19, -19, 2, 2, 2, "crate"],
    ],
    [
      { x: -21, z: -11 },
      { x: 11, z: -11 },
    ],
    [
      { x: -14, z: 2 },
      { x: 13, z: 2 },
    ],
  ),
};
import { cover, ground } from "./dust.js";
const dust = arena(
  "dust2",
  "Dust2",
  "Песчаный город",
  cover,
  [
    { x: 32, z: -33 },
    { x: -26, z: -29 },
  ],
  [
    { x: -27, z: 1 },
    { x: 41, z: 2 },
  ],
);
const inside = dust.clear;
dust.clear = (x, z, r) => Number.isFinite(ground(x, z)) && inside(x, z, r);
dust.ground = ground;
dust.limit = 49;
dust.spawn = (team, slot) => ({
  x: (team ? 23 : 1) + slot * 2 - 2,
  z: team ? -20 : 39,
});
arenas.dust2 = dust;
