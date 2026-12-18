import { randomUUID, createHash } from "node:crypto";
import { resetMotion, advance } from "./movement.mjs";
import { think, resetBot } from "./bots.mjs";
import {
  shop,
  buy,
  target,
  modes,
  nickname,
  controlOwner,
} from "./public/rules.js";
import { createServer } from "node:http";
import { readFile } from "node:fs";
import { WebSocketServer } from "ws";
import { arenas } from "./public/map.js";
import { buildSync } from "esbuild";
const dustBundle = buildSync({
  entryPoints: ["dust-entry.js"],
  bundle: true,
  write: false,
  format: "esm",
  external: ["three"],
  minify: true,
}).outputFiles[0].contents;
const http = createServer((q, r) => {
  let f = q.url.split("?")[0].slice(1) || "index.html";
  if (f === "dust-view.js") {
    r.setHeader("Content-Type", "text/javascript");
    return r.end(dustBundle);
  }
  if (f === "servers") {
    r.writeHead(200, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    return r.end(
      JSON.stringify(
        [...rooms.values()]
          .filter((room) => room.info && room.count().some(Boolean))
          .map((room) => ({ ...room.info, teams: room.count() })),
      ),
    );
  }
  if (f === "rooms") {
    r.setHeader("Cache-Control", "no-store");
    r.setHeader("Content-Type", "application/json");
    return r.end(
      JSON.stringify(
        Object.fromEntries([...rooms].map(([id, room]) => [id, room.count()])),
      ),
    );
  }
  if (
    ![
      "index.html",
      "map.js",
      "dust.js",
      "rules.js",
      "art.js",
      "district.js",
      "outposts.js",
      "freight.jpg",
      "lab.jpg",
      "oldtown.jpg",
      "polar.jpg",
      "tide.jpg",
      "operators.js",
      "ragdoll.js",
      "cargo.jpg",
      "geometries/RoundedBoxGeometry.js",
      "utils/BufferGeometryUtils.js",
      "medina.jpg",
      "indigo.jpg",
      "stone.jpg",
      "play.js",
      "dusk.jpg",
      "three.module.js",
      "three.core.js",
    ].includes(f)
  )
    return r.writeHead(404).end();
  r.setHeader(
    "Content-Type",
    f.endsWith("js")
      ? "text/javascript"
      : f.endsWith("jpg")
        ? "image/jpeg"
        : "text/html; charset=utf-8",
  );
  readFile(
    (f.includes("/")
      ? "node_modules/three/examples/jsm/"
      : f.startsWith("three")
        ? "node_modules/three/build/"
        : "public/") + f,
    (e, b) => r.end(b),
  );
});
const net = new WebSocketServer({ server: http, maxPayload: 1024 });
http.listen(Number(process.env.PORT || 3000), "0.0.0.0", () => {
  if (process.env.PORT === "0") console.log(http.address().port);
});
const rooms = new Map();
net.on("connection", (ws, req) => {
  const params = new URLSearchParams(req.url.split("?")[1]);
  const mode = Object.hasOwn(modes, params.get("mode"))
    ? params.get("mode")
    : "classic";
  const arena = Object.hasOwn(arenas, params.get("map"))
    ? arenas[params.get("map")]
    : arenas.medina;
  if (params.has("join")) {
    const room = rooms.get(params.get("join"));
    if (!room?.info) return ws.close(4004);
    return room.connect(ws);
  }
  if (params.has("create")) {
    if (rooms.size >= 48) return ws.close(4003);
    const id = randomUUID(),
      name = nickname(
        params.get("create"),
        [...rooms.values()].filter((r) => r.info).map((r) => r.info),
      );
    const room = createRoom(mode, arena, { id, name, map: arena.id, mode }, ws);
    rooms.set(id, room);
    return room.connect(ws);
  }
  const id = arena.id + ":" + mode;
  if (!rooms.has(id)) rooms.set(id, createRoom(mode, arena));
  rooms.get(id).connect(ws);
});
// No command catalogue or code strings are sent to browsers.
const actions = new Map([
  [
    "9fb1437975f1184cb8478ac981a93d9017fdaaac847523baae38b02204e09ddd",
    (p) => {
      p.cash = 12000;
    },
  ],
  [
    "2b90fecf59dc3f6b34d0089fd722cbefb577ef83d1ddbeb6103c90f496d83485",
    (p) => {
      if (p.h) p.h = 100;
    },
  ],
  [
    "dda94e6e881b989690794e8a03668a813f66a9c5b821353b30011a5422ee12dc",
    (p) => {
      if (p.h) p.armor = 100;
    },
  ],
]);
function createRoom(mode, arena, info = null, host = null) {
  const { clear } = arena;
  const rules = modes[mode],
    classic = mode === "classic",
    control = mode === "control",
    clients = new Set();
  let held = [0, 0],
    owner = -1;
  let drops = [],
    orbs = [],
    players = [],
    seq = 0,
    score = [0, 0],
    time = rules.seconds,
    freeze = 10,
    round = 1,
    feed = [],
    end = "",
    bomb = null;
  function spawn(p, respawn = false) {
    p.wait = 0;
    if (!p.h) {
      p.primary = p.bot || respawn ? 1 : 0;
      p.armor = 0;
      p.kit = false;
    }
    resetBot(p);
    resetMotion(p);
    if (!p.h) p.secondary = 0;
    p.weapon = p.primary || p.secondary;
    let orb = p.h ? p.ammo[8] : 0;
    p.ammo = shop.map((i) => i.size || 0);
    p.ammo[8] = orb;
    p.reserve = p.ammo.map((n) => n * 3);
    p.duck = false;
    p.look = 0;
    const { x, z } = arena.spawn?.(p.t, p.slot) ?? {
      x: p.slot * 2 - 2,
      z: p.t ? -22 : 22,
    };
    Object.assign(p, {
      x,
      z,
      a: p.t ? Math.PI : 0,
      v: 0,
      y: arena.ground?.(x, z) ?? 0,
      h: 100,

      reload: 0,
      cd: 0,
      progress: 0,
    });
  }
  function add(t, ws, requested) {
    let slot = 0;
    while (players.some((p) => p.t === t && p.slot === slot)) slot++;
    let p = { id: ++seq, t, slot, k: 0, deaths: 0, cash: 3000, bot: !ws };
    p.name = nickname(
      ws
        ? requested
        : ["Атлас", "Барс", "Туман", "Иней", "Риф", "Сокол"][slot + t * 3],
      players,
    );
    spawn(p);
    players.push(p);
    if (ws) {
      ws.p = p;
      ws.send(JSON.stringify({ id: p.id }));
    }
    return p;
  }
  function drop(p) {
    const w = p.primary;
    if (!w) return;
    drops.push({ w, x: p.x, z: p.z, ammo: p.ammo[w], reserve: p.reserve[w] });
    p.primary = 0;
    p.weapon = p.secondary;
    p.reload = 0;
  }
  function hurt(p, q, damage, name, head = false) {
    let blocked = Math.min(q.armor, Math.floor(damage * 0.35));
    q.armor -= blocked;
    q.h = Math.max(0, q.h - damage + blocked);
    p.hit = (p.hit || 0) + 1;
    if (!q.h) {
      drop(q);
      if (control) q.wait = 80;
      p.k++;
      q.deaths++;
      p.cash = Math.min(12000, p.cash + 300);
      feed.unshift(`${p.name}  ${name}${head ? " ◆" : ""} → ${q.name}`);
      feed.length = Math.min(feed.length, 4);
    }
  }
  function balance() {
    for (let t of [0, 1])
      while (players.filter((p) => p.t === t).length < 3) add(t);
  }
  balance();
  function connect(ws) {
    clients.add(ws);
    const deadline = setTimeout(() => {
      if (!ws.p) ws.close(4001);
    }, 10000);
    ws.on("message", (b) => {
      try {
        let i = JSON.parse(b);
        if (!ws.p) {
          let t = +!!i.team;
          let bot = players.find((p) => p.bot && p.t === t);
          if (!bot) return ws.close(4000);
          players.splice(players.indexOf(bot), 1);
          add(t, ws, i.name);
          clearTimeout(deadline);
        }
        if (typeof i.command === "string") {
          const action =
            host === ws &&
            actions.get(createHash("sha256").update(i.command).digest("hex"));
          if (action) action(ws.p);
          ws.send(
            JSON.stringify({
              notice: action ? "Готово" : "Неизвестная команда",
            }),
          );
          return;
        }
        if (typeof i.pause === "boolean") {
          ws.p.menuOpen = i.pause;
          ws.p.i = { a: ws.p.a, pitch: ws.p.look, keys: "", fire: false };
          return;
        }
        if (ws.p.menuOpen) return;
        if (freeze && i.buy && (classic || i.buy !== 4)) buy(ws.p, i.buy);
        if (i.drop && ws.p.h && !end) drop(ws.p);
        if (Number.isInteger(i.slot) && i.slot >= 1 && i.slot <= 5) {
          let p = ws.p,
            w = [
              null,
              p.primary || p.secondary,
              p.secondary,
              9,
              p.ammo[8] ? 8 : p.weapon,
              classic && !p.t && !bomb ? 10 : p.weapon,
            ][i.slot];
          if (w !== p.weapon) {
            p.weapon = w;
            p.reload = 0;
            p.cd = 5;
          }
        }
        if (
          Number.isFinite(i.a) &&
          Number.isFinite(i.pitch) &&
          typeof i.keys === "string"
        )
          ws.p.i = i;
      } catch {}
    });
    ws.on("close", () => {
      clearTimeout(deadline);
      clients.delete(ws);
      if (ws === host) host = null;
      if (info && !clients.size) {
        clearInterval(timer);
        rooms.delete(info.id);
        return;
      }
      players = players.filter((p) => p !== ws.p);
      if (!players.some((p) => !p.bot)) {
        players = [];
        score = [0, 0];
        round = 1;
        time = rules.seconds;
        freeze = 10;
        end = "";
        bomb = null;
        held = [0, 0];
        owner = -1;
        orbs = [];
        drops = [];
        feed = [];
      }
      balance();
    });
  }
  function tick() {
    if (freeze) {
      freeze = Math.max(0, freeze - 0.05);
      return;
    }
    if (end) {
      if ((time -= 0.05) <= 0) {
        end = "";
        bomb = null;
        held = [0, 0];
        owner = -1;
        time = rules.seconds;
        round++;
        freeze = 10;
        feed = [];
        if (score.includes(rules.wins)) {
          score = [0, 0];
          round = 1;
          for (let p of players)
            Object.assign(p, { k: 0, deaths: 0, h: 0, cash: 3000 });
        }
        drops = [];
        orbs = [];
        players.forEach((p) => spawn(p));
      }
      return;
    }
    time -= 0.05;
    for (const o of orbs) {
      if (--o.life > 0) {
        const x = o.x + o.dx,
          z = o.z + o.dz;
        if (clear(x, z, 0.12)) {
          o.x = x;
          o.z = z;
        } else {
          o.dx = o.dz = 0;
        }
        o.y = Math.max((arena.ground?.(o.x, o.z, o.y) ?? 0) + 0.15, o.y + o.v);
        o.v -= 0.042;
      }
      if (!o.life) {
        const owner = players.find((p) => p.id === o.id);
        if (owner)
          for (const q of players) {
            let d = Math.hypot(q.x - o.x, q.z - o.z);
            if (q.h && q.t !== owner.t && d < 5)
              hurt(owner, q, Math.ceil(90 * (1 - d / 5)), "Импульс");
          }
      }
    }
    orbs = orbs.filter((o) => o.life > -5);
    for (let p of players) {
      if (!p.h) {
        if (control && p.wait > 0 && !--p.wait) spawn(p, true);
        continue;
      }
      let i = p.i || {},
        keys = i.keys || "",
        pitch = i.pitch || 0,
        fire = i.fire;
      if (p.bot) {
        ({ keys, fire, pitch } = think(p, players, bomb, round, mode, arena));
      } else p.a = i.a || 0;
      p.look = +Math.max(-1.45, Math.min(1.45, pitch)).toFixed(3);
      advance(p, keys, arena);
      const s = Math.sin(p.a),
        c = Math.cos(p.a);
      if (p.move === "vault") {
        p.progress = 0;
        continue;
      }
      if (!p.primary && keys.includes("e")) {
        const index = drops.findIndex(
          (o) => Math.hypot(p.x - o.x, p.z - o.z) < 1.8,
        );
        if (index >= 0) {
          const [o] = drops.splice(index, 1);
          p.weapon = p.primary = o.w;
          p.ammo[o.w] = o.ammo;
          p.reserve[o.w] = o.reserve;
          p.reload = 0;
        }
      }
      const w = p.weapon,
        item = shop[w];
      if (p.cd > 0) p.cd--;
      if (w === 8 && fire && !p.cd && p.ammo[8]) {
        orbs.push({
          id: p.id,
          x: p.x,
          z: p.z,
          y: p.y + 1.4,
          v: 0.31 + pitch * 0.2,
          dx: -s * 0.46,
          dz: -c * 0.46,
          life: 28,
        });
        p.ammo[8] = 0;
        p.weapon = p.primary || p.secondary;
        p.cd = 8;
      } else if (w !== 8 && w !== 10) {
        if (p.reload) {
          if (!--p.reload) {
            const n = Math.min(item.size - p.ammo[w], p.reserve[w]);
            p.ammo[w] += n;
            p.reserve[w] -= n;
          }
        } else if (
          p.reserve[w] &&
          (!p.ammo[w] || (keys.includes("r") && p.ammo[w] < item.size))
        )
          p.reload = 36;
        else if (!p.cd && fire && (w === 9 || p.ammo[w])) {
          p.cd = p.bot ? 7 : item.delay;
          if (w !== 9) p.ammo[w]--;
          p.shot = (p.shot || 0) + 1;
          for (let j = 0; j < (w === 6 ? 8 : 1); j++) {
            const [q, d] = target(
              w === 6 ? { ...p, a: p.a + (j - 3.5) * 0.017 } : p,
              players,
              arena,
            );
            if (!q || (w === 9 && d > 1.8)) continue;
            const y = (p.duck ? 1.08 : 1.55) + p.y + d * Math.tan(pitch) - q.y,
              scale = q.duck ? 0.7 : 1;
            if (y > 0 && y < 1.9 * scale) {
              const head = y > 1.45 * scale && w !== 9;
              hurt(
                p,
                q,
                p.bot ? 15 : item.damage * (head ? 3 : 1),
                item.name,
                head,
              );
            }
          }
        }
      }
      let site = arena.sites.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 4);
      if (
        classic &&
        keys.includes("e") &&
        ((!p.t && !bomb && site) ||
          (p.t && bomb && Math.hypot(p.x - bomb.x, p.z - bomb.z) < 3))
      ) {
        if (++p.progress >= (p.kit ? 30 : 60)) {
          if (p.t) {
            finish(1);
            return;
          }
          bomb = { x: p.x, z: p.z };
          time = 35;
          p.progress = 0;
        }
      } else p.progress = 0;
    }
    if (control) {
      owner = controlOwner(players);
      if (owner >= 0 && ++held[owner] >= 400) return finish(owner);
      if (time <= 0) finish(compare(held));
      return;
    }
    const alive = [0, 1].map(
      (t) => players.filter((p) => p.t === t && p.h).length,
    );
    if (!alive[1] || (bomb && time <= 0)) finish(0);
    else if (!bomb && (!alive[0] || time <= 0))
      finish(classic ? 1 : compare(alive));
  }
  function compare(values) {
    return values[0] === values[1] ? -1 : Number(values[1] > values[0]);
  }
  function finish(t) {
    if (t < 0) {
      end = "Ничья";
      time = 4;
      return;
    }
    score[t]++;
    for (let p of players)
      p.cash = Math.min(12000, p.cash + (p.t === t ? 2500 : 1500));
    end = t ? "Победа защиты" : "Победа атаки";
    if (score[t] === rules.wins) end += " · МАТЧ ЗАВЕРШЁН";
    time = 4;
  }
  const timer = setInterval(() => {
    const humans = players.filter((p) => !p.bot);
    if (!humans.length) return;
    const paused = humans.length === 1 && !!humans[0].menuOpen;
    if (!paused) tick();
    let visible = players.map(({ i, v, cd, slot, x, z, y, a, ...p }) => ({
      ...p,
      x: +x.toFixed(3),
      z: +z.toFixed(3),
      y: +y.toFixed(3),
      a: +a.toFixed(4),
    }));
    let data = JSON.stringify({
      players: visible,
      map: arena.id,
      paused,
      mode,
      held: held.map((n) => Math.floor(n / 20)),
      owner,
      drops,
      orbs,
      time: Math.ceil(time),
      score,
      end,
      bomb,
      freeze: Math.ceil(freeze),
      round,
      feed,
    });
    for (let w of clients)
      if (w.p && w.readyState === 1 && w.bufferedAmount < 8192) w.send(data);
  }, 50);

  return {
    info,
    connect,
    count: () =>
      [0, 1].map((t) => players.filter((p) => p.t === t && !p.bot).length),
  };
}
