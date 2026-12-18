import * as T from "./three.module.js";
import { createOperatorMesh, pose } from "./operators.js";
import { walls } from "./map.js";

// A fixed-step Verlet skeleton. Render meshes borrow the team's cached geometry.
const active = [];
const delta = new T.Vector3();
export function fall(scene, player, now, geometry = walls, base = 0) {
  const actor = createOperatorMesh(player.t),
    r = actor.userData;
  pose(actor, now, player);
  actor.position.set(player.x, player.y, player.z);
  actor.rotation.y = player.a;
  actor.updateMatrixWorld(true);
  const group = new T.Group();
  scene.add(group);
  const points = [],
    links = [],
    bones = [];
  function point(node, radius, offset = [0, 0, 0]) {
    const pos = node.localToWorld(new T.Vector3(...offset));
    const prev = pos.clone();
    prev.z -= Math.cos(player.a) * 0.027;
    prev.x -= Math.sin(player.a) * 0.027 + (Math.random() - 0.5) * 0.012;
    points.push({ pos, prev, radius });
    return pos;
  }
  function link(a, b) {
    links.push({ a, b, len: a.distanceTo(b) });
  }
  function bone(node, a, b) {
    const mesh = node.children.find((m) => m.isMesh);
    const rotation = node.getWorldQuaternion(new T.Quaternion());
    bones.push({ mesh, a, b, rotation, axis: b.clone().sub(a).normalize() });
    link(a, b);
  }
  const pelvis = point(r.hips, 0.19),
    neck = point(r.head, 0.23),
    crown = point(r.head, 0.15, [0, 0.21, 0]);
  bone(r.body, pelvis, neck);
  bone(r.head, neck, crown);
  link(pelvis, crown);
  const shoulders = [],
    hips = [];
  for (const s of [-1, 1]) {
    const hip = point(r["thigh" + s], 0.13),
      knee = point(r["shin" + s], 0.12),
      ankle = point(r["foot" + s], 0.1),
      toe = point(r["foot" + s], 0.08, [0, 0, -0.15]);
    const shoulder = point(r["upper" + s], 0.13),
      elbow = point(r["lower" + s], 0.1),
      hand = point(r.body, 0.08, [
        s > 0 ? 0.094 : 0.036,
        0.357,
        s > 0 ? -0.328 : -0.518,
      ]);
    bone(r["thigh" + s], hip, knee);
    bone(r["shin" + s], knee, ankle);
    bone(r["foot" + s], ankle, toe);
    bone(r["upper" + s], shoulder, elbow);
    bone(r["lower" + s], elbow, hand);
    for (const p of [hip, shoulder]) {
      link(p, neck);
      link(p, pelvis);
    }
    link(hip, shoulder);
    hips.push(hip);
    shoulders.push(shoulder);
  }
  link(...hips);
  link(...shoulders);
  link(hips[0], shoulders[1]);
  link(hips[1], shoulders[0]);
  for (const { mesh } of bones) group.add(mesh);
  active.push({
    geometry,
    base,
    points,
    links,
    bones,
    group,
    start: now,
    elapsed: 0,
  });
}
function step(d) {
  for (const { pos, prev } of d.points) {
    delta.subVectors(pos, prev).multiplyScalar(0.984);
    prev.copy(pos);
    pos.add(delta);
    pos.y -= 0.00273;
  }
  for (let pass = 0; pass < 6; pass++) {
    for (const { a, b, len } of d.links) {
      delta.subVectors(b, a);
      delta.multiplyScalar(0.5 * (1 - len / Math.max(0.0001, delta.length())));
      a.add(delta);
      b.sub(delta);
    }
    for (const { pos, prev, radius } of d.points) {
      let floor = radius + d.base;
      for (const [x, z, w, l, h] of d.geometry) {
        const dx = pos.x - x,
          dz = pos.z - z,
          px = w * 0.5 + radius - Math.abs(dx),
          pz = l * 0.5 + radius - Math.abs(dz);
        if (px <= 0 || pz <= 0) continue;
        if (prev.y >= h + radius - 0.04) {
          floor = Math.max(floor, h + radius);
          continue;
        }
        if (px < pz) pos.x += Math.sign(dx || 1) * px;
        else pos.z += Math.sign(dz || 1) * pz;
      }
      if (pos.y < floor) {
        pos.y = floor;
        prev.lerp(pos, 0.34);
      }
    }
  }
}
export function animateFalls(now, clear = false) {
  for (let i = active.length - 1; i >= 0; i--) {
    const d = active[i],
      age = now - d.start;
    if (clear || age >= 2000) {
      d.group.removeFromParent();
      active.splice(i, 1);
      continue;
    }
    for (let n = 0; n < 8 && d.elapsed < age; n++) {
      step(d);
      d.elapsed += 1000 / 60;
    }
    for (const { mesh, a, b, axis, rotation } of d.bones) {
      mesh.position.copy(a);
      mesh.quaternion
        .setFromUnitVectors(axis, delta.subVectors(b, a).normalize())
        .multiply(rotation);
    }
    d.group.position.y = -0.55 * Math.max(0, (age - 1750) / 250);
  }
}
