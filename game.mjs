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
http.listen(3000, "0.0.0.0");
let players = [],
  seq = 0,
  score = [0, 0],
  time = 120,
  end = "",
  bomb = null;
function spawn(p) {
  Object.assign(p, {
    x: p.slot * 2 - 2,
    z: p.t ? -22 : 22,
    a: p.t ? Math.PI : 0,
    v: 0,
    y: 0,
    h: 100,
    m: 30,
    reload: 0,
    cd: 0,
    progress: 0,
  });
}
function add(t, ws) {
  let slot = 0;
  while (players.some((p) => p.t === t && p.slot === slot)) slot++;
  let p = { id: ++seq, t, slot, k: 0, bot: !ws };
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
function target(p) {
  let dx = -Math.sin(p.a),
    dz = -Math.cos(p.a);
  for (let d = 0.2; d < 65; d += 0.15) {
    let x = p.x + dx * d,
      z = p.z + dz * d;
    if (!clear(x, z, 0)) break;
    let q = players.find(
      (q) => q.t !== p.t && q.h > 0 && Math.hypot(x - q.x, z - q.z) < 0.41,
    );
    if (q) return [q, d];
  }
  return [];
}
function tick() {
  if (end) {
    if ((time -= 0.05) <= 0) {
      end = "";
      bomb = null;
      time = 120;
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
          return target(p)[0];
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
    let f = keys.includes("w") - keys.includes("s"),
      l = keys.includes("d") - keys.includes("a"),
      speed = (p.bot ? 0.14 : 0.26) / Math.max(1, Math.hypot(f, l)),
      c = Math.cos(p.a),
      s = Math.sin(p.a),
      x = p.x + (l * c - f * s) * speed,
      z = p.z - (f * c + l * s) * speed;
    if (clear(x, p.z)) p.x = x;
    if (clear(p.x, z)) p.z = z;
    if (keys.includes(" ") && !p.y) p.v = 0.23;
    p.y = Math.max(0, p.y + p.v);
    p.v -= 0.025;
    if (p.reload) {
      if (!--p.reload) p.m = 30;
    } else if (!p.m || (keys.includes("r") && p.m < 30)) p.reload = 36;
    else if (--p.cd <= 0 && fire) {
      p.cd = p.bot ? 14 : 2;
      p.m--;
      p.shot = (p.shot || 0) + 1;
      let [q, d] = target(p);
      if (q) {
        let y = 1.55 + p.y + d * Math.tan(pitch) - q.y;
        if (y > 0 && y < 1.9 && (!p.bot || Math.random() < 0.47)) {
          q.h = Math.max(0, q.h - (p.bot ? 15 : y > 1.45 ? 100 : 34));
          if (!q.h) p.k++;
        }
      }
    }
    let site = Math.hypot(Math.abs(p.x) - 20, p.z + 10) < 4;
    if (
      keys.includes("e") &&
      ((!p.t && !bomb && site) ||
        (p.t && bomb && Math.hypot(p.x - bomb.x, p.z - bomb.z) < 3))
    ) {
      if (++p.progress >= 60) {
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
  end = t ? "Победа защиты" : "Победа атаки";
  time = 4;
}
setInterval(() => {
  if (!players.some((p) => !p.bot)) return;
  tick();
  let data = JSON.stringify({ players, time, score, end, bomb }, (k, v) =>
    k === "i" ? undefined : v,
  );
  for (let w of net.clients) if (w.p && w.readyState === 1) w.send(data);
}, 50);
