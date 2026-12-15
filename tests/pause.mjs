import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import WebSocket from "ws";

test(
  "solo pause freezes the clock; a second player resumes the room",
  { timeout: 10000 },
  async (t) => {
    const server = spawn(process.execPath, ["game.mjs"], {
      env: { ...process.env, PORT: "0" },
    });
    t.after(() => server.kill());
    const [out] = await once(server.stdout, "data");
    const url = `ws://127.0.0.1:${Number(out.toString().trim())}`;
    async function join(team) {
      const ws = new WebSocket(url);
      t.after(() => ws.terminate());
      await once(ws, "open");
      ws.send(JSON.stringify({ team }));
      await once(ws, "message");
      return ws;
    }
    const first = await join(0);
    async function until(check) {
      for (;;) {
        const [data] = await once(first, "message");
        const snapshot = JSON.parse(data);
        if (check(snapshot)) return snapshot;
      }
    }
    first.send(JSON.stringify({ pause: true }));
    const frozen = await until((d) => d.paused);
    for (let i = 0; i < 22; i++) {
      const snapshot = await until(() => true);
      assert.equal(snapshot.freeze, frozen.freeze);
      assert.equal(snapshot.paused, true);
    }
    const second = await join(1);
    await until((d) => !d.paused && d.freeze < frozen.freeze);
    second.close();
    await until((d) => d.paused);
    first.send(JSON.stringify({ pause: false }));
    await until((d) => !d.paused);
  },
);
test(
  "LAN lobby isolates maps and modes and reports only humans",
  { timeout: 10000 },
  async (t) => {
    const server = spawn(process.execPath, ["game.mjs"], {
      env: { ...process.env, PORT: "0" },
    });
    t.after(() => server.kill());
    const [out] = await once(server.stdout, "data");
    const host = `127.0.0.1:${Number(out.toString().trim())}`;
    for (const map of ["medina", "tide", "polar"])
      for (const mode of ["classic", "control", "elimination"]) {
        const ws = new WebSocket(`ws://${host}/?map=${map}&mode=${mode}`);
        t.after(() => ws.terminate());
        await once(ws, "open");
        ws.send(JSON.stringify({ team: 1 }));
        await once(ws, "message");
        const [data] = await once(ws, "message");
        const snapshot = JSON.parse(data);
        assert.equal(snapshot.map, map);
        assert.equal(snapshot.mode, mode);
        assert.equal(snapshot.players.filter((p) => !p.bot).length, 1);
      }
    const counts = await (await fetch(`http://${host}/rooms`)).json();
    assert.equal(Object.keys(counts).length, 9);
    for (const teams of Object.values(counts)) assert.deepEqual(teams, [0, 1]);
  },
);
