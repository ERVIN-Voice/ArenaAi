import { test } from "node:test";
import assert from "node:assert/strict";
import { buy, target } from "../public/rules.js";
test("budget, slots and team restrictions", () => {
  const p = { cash: 3000, h: 100, t: 0, ammo: [], reserve: [] };
  assert.equal(buy(p, 4), false);
  assert.equal(buy(p, 1), true);
  assert.equal(buy(p, 1), false);
  assert.equal(p.cash, 1800);
  assert.equal(buy(p, 3), true);
  assert.equal(buy(p, 3), false);
  p.t = 1;
  assert.equal(buy(p, 4), true);
  assert.equal(p.cash, 750);
  p.cash = 10;
  p.armor = 0;
  assert.equal(buy(p, 3), false);
});
test("nearest visible player and wall occlusion", () => {
  let p = { x: 0, z: 22, a: 0, t: 0 },
    q = { x: 0, z: 5, h: 100, t: 1 },
    r = { ...q, z: 10 };
  assert.equal(target(p, [q, r])[0], r);
  r.h = 0;
  assert.equal(target(p, [q, r])[0], q);
  p.x = q.x = 10;
  assert.deepEqual(target(p, [q]), []);
});
