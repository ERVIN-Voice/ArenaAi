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
import { route, think } from "../bots.mjs";
import { clear } from "../public/map.js";
test("both teams can reach each site via contiguous walkable cells", () => {
  for (const z of [-22, 22])
    for (const x of [-20, 20]) {
      let p = { x: 0, z };
      const path = route(p, { x, z: -10 });
      for (const n of path) {
        assert.ok(clear(n.x, n.z));
        assert.ok(Math.hypot(p.x - n.x, p.z - n.z) < 1.42);
        p = n;
      }
      assert.equal(p.x, x);
      assert.equal(p.z, -10);
    }
});
test("bots take time to acquire a visible opponent", () => {
  const bot = { t: 0, id: 1, x: 0, z: 20, a: 0, slot: 1 },
    q = { t: 1, id: 2, x: 0, z: 12, y: 0, h: 100 };
  let frames = Array.from({ length: 25 }, () => think(bot, [bot, q], null, 1));
  assert.ok(frames.slice(0, 4).every((f) => !f.fire));
  assert.ok(frames.some((f) => f.fire));
  q.z = 22;
  assert.equal(think(bot, [bot, q], null, 1).fire, false);
});

test("Medina: spawn slots and side routes connect to the courtyards", () => {
  for (const z of [-22, 22]) {
    for (const x of [-2, 0, 2]) {
      assert.ok(clear(x, z));
      for (const side of [-1, 1]) {
        const lane = { x: 22 * side, z: 2 };
        assert.ok(clear(lane.x, lane.z));
        assert.ok(route({ x, z }, lane).length);
        assert.ok(route(lane, { x: 20 * side, z: -10 }).length);
      }
    }
  }
});
import { viewpoint } from "../public/rules.js";
test("spectating cycles living allies and stops on respawn", () => {
  const self = { t: 0, h: 0, id: 1 },
    players = [
      self,
      { t: 1, h: 100, id: 2 },
      { t: 0, h: 100, id: 3 },
      { t: 0, h: 0, id: 4 },
      { t: 0, h: 90, id: 5 },
    ];
  assert.equal(viewpoint(players, self).id, 3);
  assert.equal(viewpoint(players, self, 3, -1).id, 5);
  assert.equal(viewpoint(players, self, 5, 1).id, 3);
  players[2].h = 0;
  assert.equal(viewpoint(players, self, 3).id, 5);
  players[4].h = 0;
  assert.equal(viewpoint(players, self, 5), self);
  self.h = 100;
  players[4].h = 90;
  assert.equal(viewpoint(players, self, 5), self);
});
import { nickname, controlOwner } from "../public/rules.js";
test("names support Cyrillic, filter markup and avoid duplicates", () => {
  assert.equal(nickname("  Лис! ", [{ name: "лис" }]), "Лис_2");
  assert.equal(nickname("  <> ", []), "Игрок");
  assert.equal(nickname("a".repeat(25), []).length, 16);
});
test("contested and empty zones do not score", () => {
  const a = { x: 1, z: 0, t: 0, h: 100 },
    b = { ...a, t: 1 };
  assert.equal(controlOwner([]), -1);
  assert.equal(controlOwner([a, b]), -1);
  assert.equal(controlOwner([a, { ...b, h: 0 }]), 0);
  assert.equal(controlOwner([b, { ...a, x: 15 }]), 1);
});
import { advance, resetMotion } from "../movement.mjs";
test("vault crosses only a crate and ends on clear ground", () => {
  const p = { x: -8, z: 20.65, a: 0, y: 0 };
  resetMotion(p);
  advance(p, "w ");
  assert.equal(p.move, "vault");
  for (let i = 1; i < 18; i++) advance(p, "");
  assert.equal(p.y, 0);
  assert.ok(p.z < 18 && clear(p.x, p.z));
  Object.assign(p, { x: -8, z: 16.5, y: 0 });
  resetMotion(p);
  advance(p, "w ");
  assert.notEqual(p.move, "vault");
  assert.ok(clear(p.x, p.z));
});
test("slide ends and a separate jump press rebounds off a wall", () => {
  const p = { x: 0, z: 22, y: 0, a: 0 };
  advance(p, "wc");
  assert.equal(p.move, "slide");
  for (let i = 0; i < 12; i++) advance(p, "wc");
  assert.equal(p.move, "");
  Object.assign(p, { x: -8, z: 16.5 });
  resetMotion(p);
  advance(p, " ");
  advance(p, "");
  advance(p, " ");
  assert.equal(p.move, "wall");
  assert.ok(p.z > 16.5);
});
test("new shop slots coexist and cannot buy reserved items", () => {
  let p = { h: 100, cash: 5000, ammo: [], reserve: [] };
  assert.ok(buy(p, 11));
  assert.ok(!buy(p, 12));
  assert.ok(buy(p, 13));
  assert.equal(p.secondary, 13);
  assert.ok(!buy(p, 9));
  assert.ok(!buy(p, 10));
});
import { arenas } from "../public/map.js";
for (const arena of Object.values(arenas))
  test(`${arena.title}: paths connect every spawn to both sites, flanks and centre`, () => {
    for (const team of [0, 1])
      for (const slot of [0, 1, 2]) {
        const { x, z } = arena.spawn?.(team, slot) ?? {
          x: slot * 2 - 2,
          z: team ? -22 : 22,
        };
        assert.ok(arena.clear(x, z));
        for (const goal of [...arena.sites, ...arena.lanes, { x: 1, z: 0 }]) {
          const path = route({ x, z }, goal, arena);
          assert.ok(path.length);
          assert.equal(path.at(-1).x, goal.x);
          assert.equal(path.at(-1).z, goal.z);
          assert.ok(path.every((n) => arena.clear(n.x, n.z)));
        }
      }
  });
test("Dust2: elevated spawn, jumping and the two levels of Short", () => {
  const map = arenas.dust2;
  const p = { ...map.spawn(0, 1), y: 5, a: 0 };
  advance(p, " ", map);
  assert.ok(p.y > 5);
  for (let i = 0; i < 24; i++) advance(p, "", map);
  assert.equal(p.y, 5);
  for (const y of [0, 4.6]) {
    const q = { x: 18, z: -20, y, a: 0 };
    advance(q, "w", map);
    assert.ok(q.z < -20);
    assert.equal(q.y, y);
  }
});
