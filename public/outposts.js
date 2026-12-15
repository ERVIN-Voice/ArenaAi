import * as T from "./three.module.js";

// The floor texture bakes contact shadows, traffic paint and pools of reflected light.
function paving(arena, snow) {
  const c = document.createElement("canvas");
  c.width = c.height = 1536;
  const g = c.getContext("2d");
  g.fillStyle = snow ? "#e3ecfa" : "#333e54";
  g.fillRect(0, 0, 1536, 1536);
  g.translate(768, 768);
  g.scale(30, 30);
  for (let i = -24; i <= 24; i += 4) {
    g.fillStyle = snow ? "#617a9410" : "#080f2266";
    g.fillRect(i, -25, 0.035, 50);
    g.fillRect(-25, i, 50, 0.035);
  }
  for (const x of [-19, -3, 3, 19]) {
    g.fillStyle = snow ? "#91abc14d" : "#d9ab61";
    for (let z = -24; z < 25; z += 2) g.fillRect(x, z, snow ? 0.26 : 0.1, 1.4);
  }
  for (const [x, z, w, d] of arena.walls) {
    g.shadowColor = "#070d19cf";
    g.shadowBlur = 32;
    g.fillStyle = "#182239";
    g.fillRect(x - w / 2, z - d / 2, w, d);
  }
  g.shadowBlur = 0;
  if (!snow)
    for (const [x, z, w, d, h] of arena.walls) {
      if (h < 2.8 || w > 20 || d > 20) continue;
      for (const side of [-1, 1]) {
        const gradient = g.createRadialGradient(
          x,
          z + (side * d) / 2,
          0,
          x,
          z + (side * d) / 2,
          5,
        );
        gradient.addColorStop(0, x < 0 ? "#ff9322cf" : "#39dfffbe");
        gradient.addColorStop(1, "#15243900");
        g.fillStyle = gradient;
        g.fillRect(x - 6, z + (side * d) / 2 - 6, 12, 12);
      }
    }
  const pixels = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    let amt = (Math.random() - 0.5) * (snow ? 17 : 39);
    for (let j = 0; j < 3; j++) pixels.data[i + j] += amt;
  }
  g.putImageData(pixels, 0, 0);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function outpost(scene, box, arena, classic, sun) {
  const snow = arena.id === "polar",
    orange = 0xeb6628,
    white = 0xecf6ff,
    steel = 0x24364b;
  const block = (...args) => box(scene, ...args),
    loader = new T.TextureLoader();
  function load(url) {
    const t = loader.load(url);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const facade = load(snow ? "lab.jpg" : "freight.jpg"),
    crate = load("cargo.jpg");
  const haze = snow ? 0xc4ddf6 : 0x1b3554;
  scene.background = new T.Color(haze);
  scene.fog = new T.FogExp2(haze, snow ? 0.02 : 0.024);
  const ambient = scene.children.find((o) => o.isHemisphereLight);
  ambient.color.set(snow ? 0xe2efff : 0x9acbff);
  ambient.groundColor.set(snow ? 0xb0c4dc : 0x6870a2);
  ambient.intensity = snow ? 1.48 : 1.78;
  sun.color.set(snow ? 0xffe2ba : 0x9bcbff);
  sun.intensity = snow ? 2.13 : 1.6;
  sun.position.set(-28, 25, 19);
  const sky = new T.Mesh(
    new T.SphereGeometry(98, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        horizon: { value: new T.Color(haze) },
        zenith: { value: new T.Color(snow ? 0x4986c9 : 0x04091e) },
      },
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;uniform vec3 horizon,zenith;void main(){float y=normalize(dir).y;gl_FragColor=vec4(mix(horizon,zenith,smoothstep(.0,.55,y)),1.);
#include <colorspace_fragment>
}`,
    }),
  );
  scene.add(sky);
  block(0, -0.11, 0, 51.2, 0.22, 51.2, {
    map: paving(arena, snow),
    roughness: snow ? 0.96 : 0.31,
  });
  function glow(x, y, z, w, h, d, col) {
    block(x, y, z, w, h, d, {
      color: col,
      emissive: col,
      emissiveIntensity: 1.5,
    });
  }
  for (const [i, [x, z, w, d, h, kind]] of arena.walls.entries()) {
    if (kind === "crate") {
      block(x, h / 2, z, w, h, d, { map: crate });
      if (snow) block(x, h + 0.04, z, w + 0.08, 0.1, d + 0.08, white);
      continue;
    }
    if (w > 30 || d > 30) {
      block(x, h / 2, z, w, h, d, steel);
      block(x, h, z, w + 0.08, 0.18, d + 0.08, snow ? white : orange);
      for (let j = -24; j <= 24; j += 4)
        block(
          x + (w > 30 ? j : 0),
          h * 0.5,
          z + (d > 30 ? j : 0),
          w > 30 ? 0.2 : 1.2,
          h + 0.3,
          d > 30 ? 0.2 : 1.2,
          0x49607a,
        );
      continue;
    }
    const layers = !snow && h > 5 ? 2 : 1;
    for (let k = 0; k < layers; k++) {
      const color = snow
        ? white
        : [0xff6524, 0x32b5db, 0xd1eaff, 0xe44326, 0x3777be][(i + k * 2) % 5];
      block(x, (h * (k + 0.5)) / layers, z, w, h / layers, d, {
        map: facade,
        color,
        roughness: 0.65,
      });
      for (const y of [(k * h) / layers + 0.12, ((k + 1) * h) / layers - 0.1])
        block(x, y, z, w + 0.09, 0.14, d + 0.09, snow ? steel : color);
    }
    for (const s of [-1, 1]) {
      for (const side of [-1, 1])
        block(
          x + s * (w / 2 - 0.08),
          h / 2,
          z + side * (d / 2 - 0.08),
          0.24,
          h,
          0.24,
          steel,
        );
      block(x, h - 0.43, z + s * (d / 2 + 0.12), 2.6, 0.26, 0.36, steel);
      glow(
        x,
        h - 0.49,
        z + s * (d / 2 + 0.31),
        2.33,
        0.1,
        0.06,
        snow ? 0xffca75 : x < 0 ? 0xff8e24 : 0x37eaff,
      );
    }
    if (snow) {
      block(x, h + 0.1, z, w + 0.24, 0.23, d + 0.24, white);
      block(x, h + 0.62, z, 2.3, 1, 1.65, 0x889bab);
      block(x, h + 1.16, z, 2.46, 0.15, 1.76, white);
      if (i % 3 === 1) {
        block(x, h + 2, z, 0.09, 4, 0.09, steel);
        glow(x, h + 4, z, 0.22, 0.24, 0.22, 0xff4015);
      }
    }
  }
  for (const side of [-1, 1]) {
    if (snow) {
      for (let j = -4; j <= 4; j++) {
        const h = 28 + 7 * Math.sin(j * 2.2 + side);
        const mountain = new T.ConeGeometry(19, h, 14, 8).toNonIndexed();
        const pos = mountain.attributes.position;
        for (let n = 0; n < pos.count; n++) {
          const y = pos.getY(n),
            x = pos.getX(n),
            z = pos.getZ(n);
          const ridge = Math.sin(3 * x + z) * 1.6 + Math.cos(x - y) * 1.4;
          pos.setXYZ(n, x + side * y * 0.24, y + ridge, z);
        }
        mountain.computeVertexNormals();
        block(j * 14, h / 2 - 3, side * 45, 0, 0, 0, 0xacc3de, mountain);
        for (let i = 0; i < 3; i++) {
          const y = 2.3 + 2 * i;
          block(
            j * 6.9,
            y,
            side * 28,
            0,
            0,
            0,
            0x214a52,
            new T.ConeGeometry(2.8 - i * 0.57, 5, 8),
          );
          block(
            j * 6.9,
            y + 0.52,
            side * 28,
            0,
            0,
            0,
            white,
            new T.ConeGeometry(2.42 - i * 0.56, 4.6, 8),
          );
        }
      }
      const x = side * 4,
        z = -side * 30;
      block(x, 6, z, 0, 0, 0, steel, new T.CylinderGeometry(4, 5, 12, 16));
      block(x, 13, z, 0, 0, 0, 0xe1edff, new T.IcosahedronGeometry(5.4, 2));
      block(
        x,
        13,
        z,
        0,
        0,
        0,
        { color: 0x4f6d91, wireframe: true },
        new T.IcosahedronGeometry(5.42, 2),
      );
    } else {
      for (let j = -5; j <= 5; j++) {
        let height = 8 + Math.sin(55 * j) * 5;
        block(j * 7, height / 2, side * 40, 6, height, 5, steel);
        for (let n = 0; n < height - 2; n += 2)
          glow(
            j * 7,
            n + 1,
            side * 37.45,
            4,
            0.22,
            0.1,
            j % 2 ? 0x69dcff : 0xffb554,
          );
      }
      const z = side * 18;
      for (const x of [-22, 22]) {
        block(x, 7, z, 0.85, 14, 1, orange);
        block(x, 11, z + side * 2, 0.4, 7, 0.5, orange).rotation.x =
          -side * 0.63;
        glow(x, 14.6, z, 0.32, 0.3, 0.32, 0xff3312);
      }
      block(0, 13, z, 48, 1.2, 1.5, orange);
      block(0, 14, z, 48, 0.1, 1.6, steel);
      for (let x = -21; x <= 21; x += 6)
        glow(x, 12.35, z, 1.5, 0.14, 1.2, 0xffdc91);
      for (let x of [10, 13]) block(side * x, 10, z, 0.07, 6, 0.07, steel);
      block(side * 11.5, 7, z, 4, 0.5, 1.5, orange);
      const point = new T.PointLight(side < 0 ? 0xff8033 : 0x39beff, 38, 14);
      point.position.set(side * 4, 3, side * 8);
      scene.add(point);
    }
  }
  if (classic)
    arena.sites.forEach(({ x, z }, i) => {
      const color = i ? 0x24d7ff : 0xff832a;
      const circle = new T.Mesh(
        new T.RingGeometry(3.8, 4, 64),
        new T.MeshBasicMaterial({ color }),
      );
      circle.rotation.x = -Math.PI / 2;
      circle.position.set(x, 0.025, z);
      scene.add(circle);
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d");
      g.fillStyle = i ? "#10699b" : "#c44e14";
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = "white";
      g.font = "bold 90px Arial";
      g.textAlign = "center";
      g.fillText(i ? "B" : "A", 64, 96);
      const sprite = new T.Sprite(
        new T.SpriteMaterial({ map: new T.CanvasTexture(c) }),
      );
      sprite.position.set(x, 3.4, z);
      sprite.scale.setScalar(1.65);
      scene.add(sprite);
    });
  const particles = new T.BufferGeometry(),
    arr = new Float32Array(3 * (snow ? 2300 : 1400));
  for (let i = 0; i < arr.length; i++)
    arr[i] = (Math.random() - 0.5) * (i % 3 === 1 ? 24 : 50);
  particles.setAttribute("position", new T.BufferAttribute(arr, 3));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock: { value: 0 } },
    vertexShader: `uniform float clock;void main(){vec3 p=position;p.y=mod(p.y-clock*${snow ? "1.4" : "14.0"},24.);p.x+=sin(clock+p.z)*.48;vec4 pos=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*pos;gl_PointSize=clamp(${snow ? "21." : "65."}/-pos.z,1.,${snow ? "5." : "14."});}`,
    fragmentShader: `void main(){vec2 uv=gl_PointCoord-.5;uv.x*= ${snow ? "1." : "7."};gl_FragColor=vec4(.8,.92,1.,(1.-smoothstep(.0,.5,length(uv)))*${snow ? ".85" : ".48"});}`,
  });
  const weather = new T.Points(particles, material);
  scene.add(weather);
  return (t, low) => {
    weather.visible = !low;
    material.uniforms.clock.value = t * 0.001;
  };
}
