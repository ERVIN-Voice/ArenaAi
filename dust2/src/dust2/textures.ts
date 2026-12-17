import * as THREE from "three";

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  repeat = true,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function createSandTexture(): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const rand = seededRand(101);

  ctx.fillStyle = "#e1c292";
  ctx.fillRect(0, 0, size, size);

  // Subtle warm wind-blown sand ripples (seamless vertically)
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin((y / size) * Math.PI * 16) * 0.5 + 0.5;
    ctx.fillStyle = `rgba(182, 134, 78, ${0.04 + wave * 0.09})`;
    ctx.fillRect(0, y, size, 2);
  }

  // Soft tonal ochre patches (wrapped for seamless tiling)
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 34;
    const warm = rand() > 0.45 ? "190,142,84" : "245,222,184";
    const alpha = 0.05 + rand() * 0.07;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const g = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        g.addColorStop(0, `rgba(${warm},${alpha})`);
        g.addColorStop(1, `rgba(${warm},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Subtle stylized low-poly speckles / pebbles
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 2.2;
    ctx.fillStyle =
      rand() > 0.4 ? "rgba(128, 92, 52, 0.14)" : "rgba(255, 244, 224, 0.16)";
    ctx.fillRect(x, y, s, s);
  }

  return toTexture(c, true, true);
}

function createRoadStoneTexture(): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const rand = seededRand(202);

  // Packed sunlit sandy stone base (Dust2 iconic walkable plaza tone)
  ctx.fillStyle = "#e6cca2";
  ctx.fillRect(0, 0, size, size);

  // Soft flagstone slabs with staggered rows
  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4;
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const y = r * rowH;
      const shade = Math.floor((rand() - 0.5) * 16);
      const R = Math.min(255, Math.max(0, 228 + shade));
      const G = Math.min(255, Math.max(0, 201 + shade));
      const B = Math.min(255, Math.max(0, 158 + shade));
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.fillRect(x + 1.5, y + 1.5, colW - 3, rowH - 3);

      // Subtle bevel highlight top-left
      ctx.fillStyle = "rgba(255, 246, 228, 0.14)";
      ctx.fillRect(x + 1.5, y + 1.5, colW - 3, 2);
    }
  }

  // Drifting sand wash hiding most harsh mortar lines
  for (let i = 0; i < 28; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 38;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, `rgba(222, 188, 136, ${0.18 + rand() * 0.18})`);
    g.addColorStop(1, "rgba(222, 188, 136, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return toTexture(c, true, true);
}

function createTunnelFloorTexture(): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const rand = seededRand(303);

  ctx.fillStyle = "#8a755c";
  ctx.fillRect(0, 0, size, size);

  const step = 32;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const d = Math.floor((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${144 + d},${124 + d},${98 + d})`;
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      ctx.fillStyle = "rgba(255, 238, 210, 0.08)";
      ctx.fillRect(x + 2, y + 2, step - 4, 2);
    }
  }

  for (let i = 0; i < 160; i++) {
    ctx.fillStyle =
      rand() > 0.5 ? "rgba(56,42,28,0.16)" : "rgba(218,192,154,0.1)";
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  return toTexture(c, true, true);
}

function createSandstoneWallTexture(
  baseHex: string,
  courseTint: string,
  seed: number
): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const rand = seededRand(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal masonry stucco bands
  const bands = 8;
  const bh = size / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = courseTint;
    ctx.globalAlpha = 0.03 + rand() * 0.055;
    ctx.fillRect(0, i * bh, size, bh - 1);
    ctx.globalAlpha = 0.1;
    ctx.fillRect(0, i * bh, size, 1.2);
  }
  ctx.globalAlpha = 1;

  // Exposed subtle sandstone brick hints peeking through plaster
  for (let i = 0; i < 20; i++) {
    const row = Math.floor(rand() * bands);
    const x = rand() * size;
    const w = 18 + rand() * 26;
    ctx.fillStyle =
      rand() > 0.45 ? "rgba(150, 102, 58, 0.11)" : "rgba(255, 240, 212, 0.11)";
    ctx.fillRect(x, row * bh + 2, w, bh - 4);
  }

  // Soft vertical stucco mottling
  for (let i = 0; i < 26; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const col = rand() > 0.5 ? "148, 100, 56" : "255, 242, 218";
    g.addColorStop(0, `rgba(${col}, 0.07)`);
    g.addColorStop(1, `rgba(${col}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return toTexture(c, true, true);
}

function createCrateTexture(): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const rand = seededRand(404);

  // Classic Dust2 pine shipping crate
  ctx.fillStyle = "#b88750";
  ctx.fillRect(0, 0, size, size);

  // Horizontal wood planks inside frame
  const planks = 6;
  const ph = size / planks;
  for (let i = 0; i < planks; i++) {
    const d = Math.floor((rand() - 0.5) * 18);
    ctx.fillStyle = `rgb(${186 + d},${138 + d},${82 + d})`;
    ctx.fillRect(0, i * ph + 1, size, ph - 2);
    ctx.fillStyle = "rgba(74, 46, 20, 0.35)";
    ctx.fillRect(0, i * ph, size, 2);
  }

  // Diagonal cross brace
  ctx.save();
  ctx.strokeStyle = "#9c6d3a";
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(22, size - 22);
  ctx.lineTo(size - 22, 22);
  ctx.stroke();
  ctx.strokeStyle = "rgba(70, 42, 18, 0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, size - 32);
  ctx.lineTo(size - 32, 14);
  ctx.moveTo(32, size - 14);
  ctx.lineTo(size - 14, 32);
  ctx.stroke();
  ctx.restore();

  // Outer perimeter frame
  const b = 26;
  ctx.fillStyle = "#9a6c39";
  ctx.fillRect(0, 0, size, b);
  ctx.fillRect(0, size - b, size, b);
  ctx.fillRect(0, 0, b, size);
  ctx.fillRect(size - b, 0, b, size);

  ctx.strokeStyle = "rgba(62, 37, 16, 0.65)";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, size - 4, size - 4);
  ctx.strokeRect(b, b, size - b * 2, size - b * 2);

  // Subtle corner bolts/nails
  ctx.fillStyle = "#3f2916";
  for (const x of [13, size - 13]) {
    for (const y of [13, size - 13]) {
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return toTexture(c, false, true);
}

function createDoorWoodTexture(): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const rand = seededRand(505);

  // Iconic Dust2 heavy weathered cedar/walnut double doors
  ctx.fillStyle = "#6c472b";
  ctx.fillRect(0, 0, size, size);

  const planks = 6;
  const pw = size / planks;
  for (let i = 0; i < planks; i++) {
    const d = Math.floor((rand() - 0.5) * 18);
    ctx.fillStyle = `rgb(${112 + d},${74 + d},${44 + d})`;
    ctx.fillRect(i * pw + 2, 0, pw - 4, size);
    ctx.fillStyle = "rgba(38, 22, 10, 0.65)";
    ctx.fillRect(i * pw, 0, 3, size);
  }

  // Heavy outer stile border
  ctx.strokeStyle = "#4d301a";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, size - 14, size - 14);

  // Subtle weathered dust at bottom of door
  const g = ctx.createLinearGradient(0, size * 0.65, 0, size);
  g.addColorStop(0, "rgba(196, 162, 114, 0)");
  g.addColorStop(1, "rgba(196, 162, 114, 0.28)");
  ctx.fillStyle = g;
  ctx.fillRect(0, size * 0.65, size, size * 0.35);

  return toTexture(c, false, true);
}

function createAwningTexture(
  stripeA: string,
  stripeB: string
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const stripes = 8;
  const sw = 128 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    ctx.fillRect(i * sw, 0, sw, 128);
  }
  // Soft sunlit wash
  ctx.fillStyle = "rgba(255, 240, 210, 0.08)";
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(c, true, true);
}

function createSiteDecalTexture(letter: "A" | "B"): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Subtle faded tactical square stencil corners
  ctx.strokeStyle = "rgba(186, 62, 32, 0.72)";
  ctx.lineWidth = 10;
  const m = 28;
  const len = 46;
  ctx.beginPath();
  // TL
  ctx.moveTo(m, m + len);
  ctx.lineTo(m, m);
  ctx.lineTo(m + len, m);
  // TR
  ctx.moveTo(256 - m - len, m);
  ctx.lineTo(256 - m, m);
  ctx.lineTo(256 - m, m + len);
  // BL
  ctx.moveTo(m, 256 - m - len);
  ctx.lineTo(m, 256 - m);
  ctx.lineTo(m + len, 256 - m);
  // BR
  ctx.moveTo(256 - m - len, 256 - m);
  ctx.lineTo(256 - m, 256 - m);
  ctx.lineTo(256 - m, 256 - m - len);
  ctx.stroke();

  // Inner circle
  ctx.strokeStyle = "rgba(186, 62, 32, 0.58)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(128, 128, 72, 0, Math.PI * 2);
  ctx.stroke();

  // Bold stenciled A / B
  ctx.fillStyle = "rgba(186, 62, 32, 0.84)";
  ctx.font = "900 124px 'Rajdhani', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, 128, 134);

  return toTexture(c, false, true);
}

function createWallArrowDecal(text: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = "rgba(176, 58, 30, 0.82)";
  ctx.font = "900 76px 'Rajdhani', Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 66);
  return toTexture(c, false, true);
}

function createDustSprite(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(255, 244, 214, 0.95)");
  g.addColorStop(0.45, "rgba(252, 224, 170, 0.45)");
  g.addColorStop(1, "rgba(252, 224, 170, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return toTexture(c, false, true);
}

export interface MaterialLibrary {
  sand: THREE.MeshStandardMaterial;
  road: THREE.MeshStandardMaterial;
  tunnelFloor: THREE.MeshStandardMaterial;
  pitSand: THREE.MeshStandardMaterial;
  wallCream: THREE.MeshStandardMaterial;
  wallOchre: THREE.MeshStandardMaterial;
  wallTerra: THREE.MeshStandardMaterial;
  wallPlinth: THREE.MeshStandardMaterial;
  wallTrim: THREE.MeshStandardMaterial;
  wallTunnel: THREE.MeshStandardMaterial;
  roofSand: THREE.MeshStandardMaterial;
  roofTerra: THREE.MeshStandardMaterial;
  roofCutRim: THREE.MeshStandardMaterial;
  domeCream: THREE.MeshStandardMaterial;
  domeOchre: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodDoor: THREE.MeshStandardMaterial;
  woodCrate: THREE.MeshStandardMaterial;
  ironDark: THREE.MeshStandardMaterial;
  shutterTeal: THREE.MeshStandardMaterial;
  shutterWood: THREE.MeshStandardMaterial;
  windowDark: THREE.MeshStandardMaterial;
  awningOrange: THREE.MeshStandardMaterial;
  awningTeal: THREE.MeshStandardMaterial;
  awningCream: THREE.MeshStandardMaterial;
  flagOrange: THREE.MeshStandardMaterial;
  flagTeal: THREE.MeshStandardMaterial;
  flagCream: THREE.MeshStandardMaterial;
  blueDumpster: THREE.MeshStandardMaterial;
  barrelRust: THREE.MeshStandardMaterial;
  barrelOlive: THREE.MeshStandardMaterial;
  barrelBlue: THREE.MeshStandardMaterial;
  clayPot: THREE.MeshStandardMaterial;
  metalLight: THREE.MeshStandardMaterial;
  sandbag: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshBasicMaterial;
  decalA: THREE.MeshBasicMaterial;
  decalB: THREE.MeshBasicMaterial;
  decalArrowA: THREE.MeshBasicMaterial;
  decalArrowB: THREE.MeshBasicMaterial;
  decalGoose: THREE.MeshBasicMaterial;
  dustSprite: THREE.CanvasTexture;
  textures: THREE.Texture[];
  materials: THREE.Material[];
  cloneForCutaway: (mat: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterialLibrary(): MaterialLibrary {
  const sandTex = createSandTexture();
  const roadTex = createRoadStoneTexture();
  const tunnelTex = createTunnelFloorTexture();
  const wallCreamTex = createSandstoneWallTexture("#e7cea6", "#8c5c30", 11);
  const wallOchreTex = createSandstoneWallTexture("#d9b27d", "#7b4e26", 22);
  const wallTerraTex = createSandstoneWallTexture("#cb9667", "#6f3f1d", 33);
  const wallTunnelTex = createSandstoneWallTexture("#b19168", "#4e3922", 44);
  const crateTex = createCrateTexture();
  const doorTex = createDoorWoodTexture();
  const awningOrangeTex = createAwningTexture("#c65b30", "#eedbc0");
  const awningTealTex = createAwningTexture("#3f7274", "#ebd8bc");
  const awningCreamTex = createAwningTexture("#d79f62", "#f0e1c8");
  const decalATex = createSiteDecalTexture("A");
  const decalBTex = createSiteDecalTexture("B");
  const decalArrowATex = createWallArrowDecal("A →");
  const decalArrowBTex = createWallArrowDecal("← B");
  const decalGooseTex = createWallArrowDecal("GOOSE");
  const dustSprite = createDustSprite();

  const textures: THREE.Texture[] = [
    sandTex,
    roadTex,
    tunnelTex,
    wallCreamTex,
    wallOchreTex,
    wallTerraTex,
    wallTunnelTex,
    crateTex,
    doorTex,
    awningOrangeTex,
    awningTealTex,
    awningCreamTex,
    decalATex,
    decalBTex,
    decalArrowATex,
    decalArrowBTex,
    decalGooseTex,
    dustSprite,
  ];

  const materials: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const lib: MaterialLibrary = {
    sand: reg(
      new THREE.MeshStandardMaterial({
        map: sandTex,
        roughness: 0.94,
        metalness: 0.0,
        flatShading: true,
      })
    ),
    road: reg(
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: 0.88,
        metalness: 0.02,
        flatShading: true,
      })
    ),
    tunnelFloor: reg(
      new THREE.MeshStandardMaterial({
        map: tunnelTex,
        roughness: 0.92,
        metalness: 0.02,
        flatShading: true,
      })
    ),
    pitSand: reg(
      new THREE.MeshStandardMaterial({
        map: sandTex,
        color: "#d4ac76",
        roughness: 0.96,
        metalness: 0.0,
        flatShading: true,
      })
    ),
    wallCream: reg(
      new THREE.MeshStandardMaterial({
        map: wallCreamTex,
        roughness: 0.86,
        metalness: 0.02,
        flatShading: true,
      })
    ),
    wallOchre: reg(
      new THREE.MeshStandardMaterial({
        map: wallOchreTex,
        roughness: 0.88,
        metalness: 0.02,
        flatShading: true,
      })
    ),
    wallTerra: reg(
      new THREE.MeshStandardMaterial({
        map: wallTerraTex,
        roughness: 0.88,
        metalness: 0.02,
        flatShading: true,
      })
    ),
    wallPlinth: reg(
      new THREE.MeshStandardMaterial({
        color: "#b78d5c",
        roughness: 0.92,
        metalness: 0.0,
        flatShading: true,
      })
    ),
    wallTrim: reg(
      new THREE.MeshStandardMaterial({
        color: "#f0dcc0",
        roughness: 0.84,
        metalness: 0.02,
        flatShading: true,
      })
    ),
    wallTunnel: reg(
      new THREE.MeshStandardMaterial({
        map: wallTunnelTex,
        roughness: 0.92,
        metalness: 0.02,
        flatShading: true,
      })
    ),
    roofSand: reg(
      new THREE.MeshStandardMaterial({
        color: "#c99f6b",
        roughness: 0.94,
        metalness: 0.0,
        flatShading: true,
      })
    ),
    roofTerra: reg(
      new THREE.MeshStandardMaterial({
        color: "#ba7c50",
        roughness: 0.9,
        metalness: 0.02,
        flatShading: true,
      })
    ),
    roofCutRim: reg(
      new THREE.MeshStandardMaterial({
        color: "#6b4f34",
        roughness: 0.95,
        metalness: 0.0,
        flatShading: true,
      })
    ),
    domeCream: reg(
      new THREE.MeshStandardMaterial({
        color: "#ebd4b0",
        roughness: 0.82,
        metalness: 0.03,
        flatShading: true,
      })
    ),
    domeOchre: reg(
      new THREE.MeshStandardMaterial({
        color: "#d49b62",
        roughness: 0.84,
        metalness: 0.03,
        flatShading: true,
      })
    ),
    woodDark: reg(
      new THREE.MeshStandardMaterial({
        color: "#5d3d23",
        roughness: 0.88,
        metalness: 0.04,
        flatShading: true,
      })
    ),
    woodDoor: reg(
      new THREE.MeshStandardMaterial({
        map: doorTex,
        roughness: 0.84,
        metalness: 0.06,
        flatShading: true,
      })
    ),
    woodCrate: reg(
      new THREE.MeshStandardMaterial({
        map: crateTex,
        roughness: 0.86,
        metalness: 0.03,
        flatShading: true,
      })
    ),
    ironDark: reg(
      new THREE.MeshStandardMaterial({
        color: "#363331",
        roughness: 0.52,
        metalness: 0.65,
        flatShading: true,
      })
    ),
    shutterTeal: reg(
      new THREE.MeshStandardMaterial({
        color: "#437576",
        roughness: 0.78,
        metalness: 0.06,
        flatShading: true,
      })
    ),
    shutterWood: reg(
      new THREE.MeshStandardMaterial({
        color: "#7a4e2d",
        roughness: 0.84,
        metalness: 0.04,
        flatShading: true,
      })
    ),
    windowDark: reg(
      new THREE.MeshStandardMaterial({
        color: "#2c2017",
        roughness: 0.92,
        metalness: 0.05,
        flatShading: true,
      })
    ),
    awningOrange: reg(
      new THREE.MeshStandardMaterial({
        map: awningOrangeTex,
        roughness: 0.9,
        side: THREE.DoubleSide,
        flatShading: true,
      })
    ),
    awningTeal: reg(
      new THREE.MeshStandardMaterial({
        map: awningTealTex,
        roughness: 0.9,
        side: THREE.DoubleSide,
        flatShading: true,
      })
    ),
    awningCream: reg(
      new THREE.MeshStandardMaterial({
        map: awningCreamTex,
        roughness: 0.9,
        side: THREE.DoubleSide,
        flatShading: true,
      })
    ),
    flagOrange: reg(
      new THREE.MeshStandardMaterial({
        color: "#cf5e2e",
        roughness: 0.86,
        side: THREE.DoubleSide,
        flatShading: true,
      })
    ),
    flagTeal: reg(
      new THREE.MeshStandardMaterial({
        color: "#3e7678",
        roughness: 0.86,
        side: THREE.DoubleSide,
        flatShading: true,
      })
    ),
    flagCream: reg(
      new THREE.MeshStandardMaterial({
        color: "#ebd5b0",
        roughness: 0.88,
        side: THREE.DoubleSide,
        flatShading: true,
      })
    ),
    blueDumpster: reg(
      new THREE.MeshStandardMaterial({
        color: "#2b6f93",
        roughness: 0.62,
        metalness: 0.32,
        flatShading: true,
      })
    ),
    barrelRust: reg(
      new THREE.MeshStandardMaterial({
        color: "#b9532b",
        roughness: 0.68,
        metalness: 0.35,
        flatShading: true,
      })
    ),
    barrelOlive: reg(
      new THREE.MeshStandardMaterial({
        color: "#5f6f4a",
        roughness: 0.72,
        metalness: 0.28,
        flatShading: true,
      })
    ),
    barrelBlue: reg(
      new THREE.MeshStandardMaterial({
        color: "#3d657c",
        roughness: 0.66,
        metalness: 0.34,
        flatShading: true,
      })
    ),
    clayPot: reg(
      new THREE.MeshStandardMaterial({
        color: "#c06c43",
        roughness: 0.82,
        metalness: 0.02,
        flatShading: true,
      })
    ),
    metalLight: reg(
      new THREE.MeshStandardMaterial({
        color: "#b5aca0",
        roughness: 0.56,
        metalness: 0.42,
        flatShading: true,
      })
    ),
    sandbag: reg(
      new THREE.MeshStandardMaterial({
        color: "#c3a77d",
        roughness: 0.96,
        metalness: 0.0,
        flatShading: true,
      })
    ),
    lanternGlow: reg(
      new THREE.MeshBasicMaterial({
        color: "#ffd082",
      })
    ),
    decalA: reg(
      new THREE.MeshBasicMaterial({
        map: decalATex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    ),
    decalB: reg(
      new THREE.MeshBasicMaterial({
        map: decalBTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    ),
    decalArrowA: reg(
      new THREE.MeshBasicMaterial({
        map: decalArrowATex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    ),
    decalArrowB: reg(
      new THREE.MeshBasicMaterial({
        map: decalArrowBTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    ),
    decalGoose: reg(
      new THREE.MeshBasicMaterial({
        map: decalGooseTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    ),
    dustSprite,
    textures,
    materials,
    cloneForCutaway: (mat: THREE.MeshStandardMaterial) => {
      const cloned = mat.clone();
      cloned.transparent = true;
      cloned.opacity = 1;
      cloned.needsUpdate = true;
      materials.push(cloned);
      return cloned;
    },
    dispose: () => {
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };

  return lib;
}
