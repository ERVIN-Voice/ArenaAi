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
    (f.startsWith("three") ? "node_modules/three/build/" : "public/") + f,
    (e, b) => r.end(b),
  );
});
const net = new WebSocketServer({ server: http, maxPayload: 1024 });
http.listen(Number(process.env.PORT || 3000), "0.0.0.0");
let players = [],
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
  p.weapon = p.primary;
  p.ammo = shop.slice(0, 3).map((i) => i.size);
  p.reserve = p.ammo.map((n) => n * 3);
  p.duck = false;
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
      if (i.slot === 1 || i.slot === 2) {
        let p = ws.p,
          w = i.slot === 1 ? p.primary : 0;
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
      players.forEach(spawn);
    }
    return;
  }
  time -= 0.05;
  for (let p of players) {
    if (p.h <= 0) continue;
    let i = p.i || {},
      keys = i.keys || "",
      pitch = i.pitch || 0,
      fire = i.fire;
    if (p.bot) {
      let enemy = players
        .filter((q) => q.t !== p.t && q.h > 0)
        .sort(
          (a, b) =>
            Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z),
        )
        .find((q) => {
          p.a = Math.atan2(p.x - q.x, p.z - q.z);
          return target(p, players)[0];
        });
      fire = !!enemy;
      if (!enemy) {
        let x = (p.slot - 1) * 22,
          z = p.t ? 21 : -21;
        if (bomb && p.t) {
          x = bomb.x;
          z = bomb.z;
        }
        if (Math.abs(p.x - x) > 1 && Math.abs(p.z) > 17) z = p.z;
        else if (Math.abs(p.z) < 17 && !bomb) x = p.x;
        p.a = Math.atan2(p.x - x, p.z - z);
        keys = "w";
        if (!clear(p.x - Math.sin(p.a), p.z - Math.cos(p.a))) keys = "wd";
      }
      keys += "e";
    } else p.a = i.a || 0;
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
    const w = p.weapon,
      item = shop[w];
    if (p.reload) {
      if (!--p.reload) {
        let count = Math.min(item.size - p.ammo[w], p.reserve[w]);
        p.ammo[w] += count;
        p.reserve[w] -= count;
      }
    } else if (
      p.reserve[w] &&
      (!p.ammo[w] || (keys.includes("r") && p.ammo[w] < item.size))
    )
      p.reload = 36;
    else if (--p.cd <= 0 && fire && p.ammo[w]) {
      p.cd = p.bot ? 14 : item.delay;
      p.ammo[w]--;
      p.shot = (p.shot || 0) + 1;
      let [q, d] = target(p, players);
      if (q) {
        let y = (p.duck ? 1.08 : 1.55) + p.y + d * Math.tan(pitch) - q.y,
          scale = q.duck ? 0.7 : 1;
        if (y > 0 && y < 1.9 * scale && (!p.bot || Math.random() < 0.47)) {
          let head = y > 1.45 * scale,
            damage = p.bot ? 15 : item.damage * (head ? 3 : 1),
            blocked = Math.min(q.armor, Math.floor(damage * 0.35));
          q.armor -= blocked;
          q.h = Math.max(0, q.h - damage + blocked);
          if (!q.h) {
            p.k++;
            q.deaths++;
            p.cash = Math.min(12000, p.cash + 300);
            feed.unshift(
              `#${p.id}  ${item.name}${head ? " ◆" : ""}  →  #${q.id}`,
            );
            feed.length = Math.min(feed.length, 4);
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
