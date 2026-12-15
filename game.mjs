import { think, resetBot } from "./bots.mjs";
import { shop, buy, target } from "./public/rules.js";
import { createServer } from "node:http";
import { readFile } from "node:fs";
import { WebSocketServer } from "ws";
import { clear } from "./public/map.js";
const http = createServer((q, r) => {
  let f = q.url.split("?")[0].slice(1) || "index.html";
  if (
    ![
      "index.html",
      "map.js",
      "rules.js",
      "art.js",
      "district.js",
      "operators.js",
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
http.listen(Number(process.env.PORT || 3000), "0.0.0.0");
let drops = [],
  orbs = [],
  players = [],
  seq = 0,
  score = [0, 0],
  time = 120,
  freeze = 10,
  round = 1,
  feed = [],
  end = "",
  bomb = null;
function spawn(p) {
  if (!p.h) {
    p.primary = p.bot ? 1 : 0;
    p.armor = 0;
    p.kit = false;
  }
  resetBot(p);
  if (!p.h) p.secondary = 0;
  p.weapon = p.primary || p.secondary;
  let orb = p.h ? p.ammo[8] : 0;
  p.ammo = shop.map((i) => i.size || 0);
  p.ammo[8] = orb;
  p.reserve = p.ammo.map((n) => n * 3);
  p.duck = false;
  p.look = 0;
  Object.assign(p, {
    x: p.slot * 2 - 2,
    z: p.t ? -22 : 22,
    a: p.t ? Math.PI : 0,
    v: 0,
    y: 0,
    h: 100,

    reload: 0,
    cd: 0,
    progress: 0,
  });
}
function add(t, ws) {
  let slot = 0;
  while (players.some((p) => p.t === t && p.slot === slot)) slot++;
  let p = { id: ++seq, t, slot, k: 0, deaths: 0, cash: 3000, bot: !ws };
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
    p.k++;
    q.deaths++;
    p.cash = Math.min(12000, p.cash + 300);
    feed.unshift(`#${p.id}  ${name}${head ? " ◆" : ""} → #${q.id}`);
    feed.length = Math.min(feed.length, 4);
  }
}
function balance() {
  for (let t of [0, 1])
    while (players.filter((p) => p.t === t).length < 3) add(t);
}
balance();
net.on("connection", (ws) => {
  ws.on("message", (b) => {
    try {
      let i = JSON.parse(b);
      if (!ws.p) {
        let t = +!!i.team;
        let bot = players.find((p) => p.bot && p.t === t);
        if (!bot) return ws.close(4000);
        players.splice(players.indexOf(bot), 1);
        add(t, ws);
      }
      if (freeze && i.buy) buy(ws.p, i.buy);
      if (i.drop && ws.p.h && !end) drop(ws.p);
      if (Number.isInteger(i.slot) && i.slot >= 1 && i.slot <= 5) {
        let p = ws.p,
          w = [
            null,
            p.primary || p.secondary,
            p.secondary,
            9,
            p.ammo[8] ? 8 : p.weapon,
            !p.t && !bomb ? 10 : p.weapon,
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
    players = players.filter((p) => p !== ws.p);
    if (!players.some((p) => !p.bot)) {
      players = [];
      score = [0, 0];
      round = 1;
      time = 120;
      freeze = 10;
      end = "";
      bomb = null;
      orbs = [];
      drops = [];
      feed = [];
    }
    balance();
  });
});
function tick() {
  if (freeze) {
    freeze = Math.max(0, freeze - 0.05);
    return;
  }
  if (end) {
    if ((time -= 0.05) <= 0) {
      end = "";
      bomb = null;
      time = 120;
      round++;
      freeze = 10;
      feed = [];
      if (score.includes(7)) {
        score = [0, 0];
        round = 1;
        for (let p of players)
          Object.assign(p, { k: 0, deaths: 0, h: 0, cash: 3000 });
      }
      drops = [];
      orbs = [];
      players.forEach(spawn);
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
      o.y = Math.max(0.15, o.y + o.v);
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
    if (p.h <= 0) continue;
    let i = p.i || {},
      keys = i.keys || "",
      pitch = i.pitch || 0,
      fire = i.fire;
    if (p.bot) {
      ({ keys, fire, pitch } = think(p, players, bomb, round));
    } else p.a = i.a || 0;
    p.look = +Math.max(-1.45, Math.min(1.45, pitch)).toFixed(3);
    p.duck = keys.includes("c") && !p.y;
    let f = keys.includes("w") - keys.includes("s"),
      l = keys.includes("d") - keys.includes("a"),
      speed =
        (p.bot ? 0.14 : p.duck ? 0.095 : keys.includes("q") ? 0.13 : 0.26) /
        Math.max(1, Math.hypot(f, l)),
      c = Math.cos(p.a),
      s = Math.sin(p.a),
      x = p.x + (l * c - f * s) * speed,
      z = p.z - (f * c + l * s) * speed;
    if (clear(x, p.z)) p.x = x;
    if (clear(p.x, z)) p.z = z;
    if (!p.duck && keys.includes(" ") && !p.y) p.v = 0.23;
    p.y = Math.max(0, p.y + p.v);
    p.v -= 0.025;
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
        y: 1.4,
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
    let site = Math.hypot(Math.abs(p.x) - 20, p.z + 10) < 4;
    if (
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
  if (!players.some((p) => p.t && p.h) || (bomb && time <= 0)) finish(0);
  else if (!bomb && (time <= 0 || !players.some((p) => !p.t && p.h))) finish(1);
}
function finish(t) {
  score[t]++;
  for (let p of players)
    p.cash = Math.min(12000, p.cash + (p.t === t ? 2500 : 1500));
  end = t ? "Победа защиты" : "Победа атаки";
  if (score[t] === 7) end += " · МАТЧ ЗАВЕРШЁН";
  time = 4;
}
setInterval(() => {
  if (!players.some((p) => !p.bot)) return;
  tick();
  let visible = players.map(({ i, v, cd, slot, x, z, y, a, ...p }) => ({
    ...p,
    x: +x.toFixed(3),
    z: +z.toFixed(3),
    y: +y.toFixed(3),
    a: +a.toFixed(4),
  }));
  let data = JSON.stringify({
    players: visible,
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
  for (let w of net.clients)
    if (w.p && w.readyState === 1 && w.bufferedAmount < 8192) w.send(data);
}, 50);
