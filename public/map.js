export const walls = [
  [0, -25, 50, 1, 7],
  [0, 25, 50, 1, 7],
  [-25, 0, 1, 50, 7],
  [25, 0, 1, 50, 7],
];
for (let s of [-1, 1]) {
  for (let t of [-1, 1])
    walls.push(
      [s * 10, t * 11, 10, 10, 6 + t * s],
      [s * 20, t * 15, 3, 3, 3],
      [s * 4, t * 19, 2, 2, 2],
    );
  walls.push(
    [s * 18, 0, 4, 6, 3],
    [s * 7, 1, 3, 3, 2],
    [s * 2, s * 6, 2, 2, 2],
  );
}
// Bazaar colonnades and staggered courtyard entrances.
for (const side of [-1, 1]) {
  for (const z of [-5, 5]) walls.push([side * 12, z, 1, 1, 4]);
  walls.push([side * 16, side * 5, 2, 1, 2.4], [side * 12, side * 19, 4, 2, 2]);
}
walls.push([-22, 7, 2, 3, 2.5], [22, -5, 2, 2, 2.5]);
export function clear(x, z, r = 0.35) {
  return !walls.some(
    ([a, b, w, d]) =>
      Math.abs(x - a) < w / 2 + r && Math.abs(z - b) < d / 2 + r,
  );
}
