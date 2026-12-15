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
