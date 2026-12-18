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
    for (const map of ["medina", "tide", "polar", "dust2"])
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
    assert.equal(Object.keys(counts).length, 12);
    for (const teams of Object.values(counts)) assert.deepEqual(teams, [0, 1]);
  },
);
test(
  "named LAN servers isolate matches and disappear after the last exit",
  { timeout: 10000 },
  async (t) => {
    const server = spawn(process.execPath, ["game.mjs"], {
      env: { ...process.env, PORT: "0" },
    });
    t.after(() => server.kill());
    const [out] = await once(server.stdout, "data");
    const host = `127.0.0.1:${Number(out.toString().trim())}`;
    const list = async () =>
      await (await fetch(`http://${host}/servers`)).json();
    // The client close event may precede the server's socket cleanup.
    async function waitForLobby(expected) {
      for (let i = 0; i < 30; i++) {
        const rows = await list();
        if (expected(rows)) return rows;
        await new Promise((resolve) => setTimeout(resolve, 15));
      }
      assert.fail("Lobby did not update after disconnect");
    }
    async function join(query, team) {
      const socket = new WebSocket(`ws://${host}/?${query}`);
      t.after(() => socket.terminate());
      await once(socket, "open");
      socket.send(JSON.stringify({ team }));
      await once(socket, "message");
      return socket;
    }
    const owner = await join("map=polar&mode=control&create=Snow", 0);
    const [room] = await list();
    assert.equal(room.name, "Snow");
    assert.equal(room.map, "polar");
    const guest = await join("join=" + room.id, 1);
    assert.deepEqual((await list())[0].teams, [1, 1]);
    const other = await join("map=polar&mode=control&create=Snow", 0);
    assert.equal((await list()).length, 2);
    owner.close();
    await once(owner, "close");
    assert.deepEqual(
      (await waitForLobby((rows) => rows[0]?.teams[0] === 0))[0].teams,
      [0, 1],
    );
    guest.close();
    await once(guest, "close");
    await waitForLobby((rows) => rows.length === 1 && rows[0].id !== room.id);
    other.close();
    await once(other, "close");
    await waitForLobby((rows) => rows.length === 0);
  },
);
