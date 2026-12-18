import * as T from "./three.module.js";
import { walls, gates } from "./map.js";

export function district(scene, box, classic = true) {
  const block = (...args) => box(scene, ...args);
  const loader = new T.TextureLoader();
  function image(file) {
    const map = loader.load(file);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    return map;
  }
  const facade = image("medina.jpg"),
    indigo = image("indigo.jpg"),
    stone = image("stone.jpg"),
    crate = image("cargo.jpg");

  // Bake contact shading on the paving once, including in ECO mode.
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.fillStyle = "#514942";
  ctx.shadowColor = "#1b120bd9";
  ctx.shadowBlur = 28;
  const unit = 1024 / 60;
  for (const [x, z, w, d] of walls)
    ctx.fillRect(
      (30 + x - w / 2) * unit,
      (30 + z - d / 2) * unit,
      w * unit,
      d * unit,
    );
  const shade = new T.CanvasTexture(canvas);
  stone.repeat.set(7, 7);
  block(0, -0.1, 0, 60, 0.2, 60, {
    map: stone,
    aoMap: shade,
    aoMapIntensity: 0.92,
    bumpMap: stone,
    bumpScale: 0.035,
  });
  const sky = new T.Mesh(
    new T.SphereGeometry(99, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;void main(){vec3 d=normalize(v);float sun=pow(max(dot(d,normalize(vec3(.55,.58,.4))),0.),24.);gl_FragColor=vec4(mix(vec3(1.,.81,.56),vec3(.08,.38,.73),smoothstep(.01,.55,d.y))+sun*.55,1.);
#include <colorspace_fragment>
}`,
    }),
  );
  scene.add(sky);
  const trim = 0xe3bc88,
    blue = 0x226067,
    wood = 0x694334;
  for (const [x, z, w, d, h, kind] of walls) {
    if (kind === "crate") {
      block(x, h / 2, z, w, h, d, { map: crate });
      for (const y of [0.12, h - 0.12])
        block(x, y, z, w + 0.06, 0.11, d + 0.06, wood);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          block(
            x + sx * w * 0.49,
            h / 2,
            z + sz * d * 0.49,
            0.12,
            h,
            0.12,
            0x56493c,
          );
      continue;
    }
    if (kind === "well") {
      for (const [y, r, height, color] of [
        [0.2, 1.85, 0.4, trim],
        [1.05, 1.55, 1.4, blue],
        [1.84, 1.7, 0.32, trim],
      ])
        block(
          x,
          y,
          z,
          0,
          0,
          0,
          color,
          new T.CylinderGeometry(r, r, height, 12),
        );
      palm(x, z, 7);
      continue;
    }
    if (kind === "pillar") {
      block(x, h / 2, z, w, h, d, trim);
      for (const y of [0.35, 2.7, h - 0.22])
        block(x, y, z, w + 0.2, 0.22, d + 0.2, blue);
      continue;
    }
    const tex = (x > 0 || z === -25 ? indigo : facade).clone();
    tex.repeat.set(Math.max(1, Math.round(Math.max(w, d) / 10)), 1);
    tex.needsUpdate = true;
    block(x, h / 2, z, w, h, d, {
      map: tex,
      color: x > 0 ? 0xfff8df : 0xffdec4,
    });
    for (const [y, dy, depth, col] of [
      [0.16, 0.32, 0.1, 0x96735b],
      [h - 0.18, 0.16, 0.26, wood],
      [h + 0.12, 0.35, 0.45, trim],
    ])
      block(x, y, z, w + depth, dy, d + depth, col);
    if (w > 4 && d > 2) {
      block(x, h + 0.64, z, w * 0.68, 1.1, d * 0.62, 0xd7975d);
      block(x, h + 1.25, z, w * 0.7, 0.16, d * 0.64, trim);
      for (const side of [-1, 1])
        for (let k = -1; k <= 1; k++)
          block(
            x + k * w * 0.32,
            h - 0.55,
            z + (side * d) / 2,
            0.16,
            0.17,
            0.65,
            wood,
          );
    }
  }
  // Balconies project above street level; all footpaths stay clear.
  for (const [x, z, side] of [
    [-4, 12, 1],
    [5, 15, -1],
    [-5, -11, 1],
    [5, -10, -1],
  ]) {
    const iron = 0x353431;
    block(x + side * 0.47, 3.55, z, 1.05, 0.19, 3.6, trim);
    for (const y of [3.72, 4.4])
      block(x + side * 0.95, y, z, 0.06, 0.065, 3.5, iron);
    for (let j = -8; j <= 8; j++)
      block(x + side * 0.95, 4.02, z + j * 0.21, 0.034, 0.78, 0.034, iron);
    for (const dir of [-1, 1]) {
      block(x + side * 0.49, 4.4, z + dir * 1.7, 0.95, 0.055, 0.05, iron);
      block(
        x + side * 0.38,
        3.27,
        z + dir * 1.33,
        0.97,
        0.12,
        0.13,
        wood,
      ).rotation.z = side * 0.53;
      for (let j = 0; j < 3; j++) {
        const px = x + side * (0.22 + 0.235 * j),
          pz = z + dir * 1.4;
        block(
          px,
          3.77,
          pz,
          0,
          0,
          0,
          0xb25531,
          new T.CylinderGeometry(0.145, 0.095, 0.27, 8),
        );
        block(
          px,
          3.96,
          pz,
          0,
          0,
          0,
          j === 1 ? 0x9f2540 : 0x4a703b,
          new T.IcosahedronGeometry(0.21, 0),
        );
      }
    }
    // Indigo and terracotta canvas with contrasting woven trim.
    for (let i = -5; i <= 5; i++) {
      const col = i % 2 ? 0xffe5af : side === 1 ? 0xa7381c : 0x136178;
      block(
        x + side * 0.76,
        3.18,
        z + i * 0.31,
        1.67,
        0.045,
        0.312,
        col,
      ).rotation.z = -side * 0.21;
      block(x + side * 1.56, 2.92, z + i * 0.31, 0.04, 0.2, 0.312, col);
    }
  }
  // Suspended strings curve between the buildings, not across the walking plane.
  for (const [z, h, flags] of [
    [15, 6, true],
    [12, 6.35, false],
    [-12, 5.65, true],
    [-13, 6.2, false],
  ]) {
    const curve = new T.QuadraticBezierCurve3(
      new T.Vector3(-5, h, z),
      new T.Vector3(0, h - 2.5, z - 1),
      new T.Vector3(5, h + 0.4, z),
    );
    block(
      0,
      0,
      0,
      0,
      0,
      0,
      0x332822,
      new T.TubeGeometry(curve, 22, 0.018, 4, false),
    );
    if (flags) {
      const triangles = [],
        colors = [];
      for (let j = 1; j < 17; j++) {
        const t = j / 18,
          p = curve.getPoint(t),
          q = curve.getPoint(t + 0.044),
          v = curve.getPoint(t + 0.022);
        v.y -= 0.54;
        v.z += 0.12 * Math.sin(j * 9);
        triangles.push(...p.toArray(), ...q.toArray(), ...v.toArray());
        const tint = new T.Color(
          [0xba392b, 0xe6a634, 0x167b83, 0xf9e6b9][j % 4],
        );
        for (let i = 0; i < 3; i++) colors.push(...tint.toArray());
      }
      const cloth = new T.BufferGeometry();
      cloth.setAttribute(
        "position",
        new T.Float32BufferAttribute(triangles, 3),
      );
      cloth.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      cloth.computeVertexNormals();
      block(
        0,
        0,
        0,
        0,
        0,
        0,
        { vertexColors: true, side: T.DoubleSide },
        cloth,
      );
    }
  }
  // Carved masonry spans above the walkable openings.
  for (const [x, z, width] of gates) {
    const r = width / 2;
    const shape = new T.Shape();
    shape.moveTo(-r, 2.8);
    shape.bezierCurveTo(-r, 5.9, r, 5.9, r, 2.8);
    shape.lineTo(r, 5.8);
    shape.lineTo(-r, 5.8);
    shape.closePath();
    block(
      x,
      0,
      z - 0.55,
      0,
      0,
      0,
      0xd29761,
      new T.ExtrudeGeometry(shape, { depth: 1.1, bevelEnabled: false }),
    );
    block(x, 5.9, z, width + 2.4, 0.24, 1.6, trim);
    block(x, 5.65, z, width + 2.15, 0.12, 1.43, blue);
    for (let j = -3; j <= 3; j++)
      block(x + (j * width) / 7, 6.24, z, 0.58, 0.5, 1.2, 0xdca671);
    for (let i = 0; i < 23; i++) {
      const t = (i + 0.5) / 23;
      const dx = r * (-1 + 6 * t * t - 4 * t * t * t),
        dy = 2.8 + 9.3 * t * (1 - t);
      const slope = Math.atan2(9.3 * (1 - 2 * t), 12 * r * t * (1 - t));
      block(
        x + dx,
        dy + 0.05,
        z,
        0.42,
        0.22,
        1.34,
        i % 2 ? trim : 0xffe2af,
      ).rotation.z = slope;
    }
  }
  for (let j = 0; j < 16; j++) {
    block(
      -19,
      4.14 + 0.08 * Math.sin(j),
      -5 + j * 0.71,
      8.6,
      0.13,
      0.7,
      j % 2 ? 0xc14d33 : 0xfbd198,
    );
  }
  for (const z of [-5, 6]) block(-19, 4, z, 9, 0.23, 0.18, wood);
  if (classic)
    for (const x of [-20, 20]) {
      const label = x < 0 ? "A" : "B";
      const color = x < 0 ? 0xcf5325 : blue;
      block(
        x,
        0.025,
        -10,
        0,
        0,
        0,
        color,
        new T.RingGeometry(3.74, 3.96, 64),
      ).rotation.x = -Math.PI / 2;
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const ctx = c.getContext("2d");
      ctx.fillStyle = x < 0 ? "#b64120" : "#125663";
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = ctx.fillStyle = "#fff1c8";
      ctx.lineWidth = 6;
      ctx.strokeRect(9, 9, 238, 238);
      ctx.textAlign = "center";
      ctx.font = "bold 176px Arial";
      ctx.fillText(label, 128, 190);
      const map = new T.CanvasTexture(c);
      map.colorSpace = T.SRGBColorSpace;
      block(Math.sign(x) * 15.11, 2.4, -10, 0.14, 2.7, 2.7, { map });
      block(Math.sign(x) * 2.67, 5.38, 8, 0.82, 0.82, 1.52, { map });
    }
  for (const side of [-1, 1]) {
    for (let j = -3; j <= 3; j++) {
      const h = 7 + Math.sin(j * side * 11) * 2;
      block(j * 10, h / 2, side * 32, 9, h, 7, 0xd8ad7d);
      if (j % 2 === 0)
        block(
          j * 10,
          h,
          side * 32,
          0,
          0,
          0,
          blue,
          new T.SphereGeometry(3, 20, 12),
        );
    }
    for (const z of [-16, -3, 14]) palm(27 * side, z, 10);
    for (const x of [-17, 10]) palm(x, 27 * side, 10);
    const x = side * 8,
      z = -side * 29;
    block(x, 7, z, 3.5, 14, 3.5, trim);
    for (const y of [10, 13.9]) block(x, y, z, 4, 0.4, 4, blue);
    block(x, 14.5, z, 0, 0, 0, blue, new T.SphereGeometry(1.65, 16, 12));
  }
  function palm(x, z, h) {
    block(x, h / 2, z, 0, 0, 0, wood, new T.CylinderGeometry(0.2, 0.42, h, 9));
    const verts = [],
      colors = [];
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4,
        len = 2.7 + (i % 4) * 0.51,
        shade = new T.Color([0x325438, 0x617533, 0x849346][i % 3]);
      function point(t, b) {
        return [
          x + Math.cos(a) * t * len - Math.sin(a) * b,
          h + Math.sin(t * 3.14) * 1.1 - t * (i % 5) * 0.43,
          z + Math.sin(a) * t * len + Math.cos(a) * b,
        ];
      }
      for (let k = 0; k < 17; k++)
        for (const s of [-1, 1]) {
          let t = k / 17,
            b = s * 0.56 * Math.sin(t * 3.14);
          verts.push(
            ...point(t, 0),
            ...point(t + 0.07, 0),
            ...point(t + 0.14, b),
          );
          for (let n = 0; n < 3; n++) colors.push(...shade.toArray());
        }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    block(0, 0, 0, 0, 0, 0, { vertexColors: true, side: T.DoubleSide }, geo);
  }
}
