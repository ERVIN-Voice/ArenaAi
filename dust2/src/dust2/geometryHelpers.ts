import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MaterialLibrary } from "./textures";

export function applyBoxUVs(
  geo: THREE.BoxGeometry,
  w: number,
  h: number,
  d: number,
  tile = 6
): THREE.BoxGeometry {
  const uv = geo.attributes.uv;
  const norm = geo.attributes.normal;
  const pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const px = pos.getX(i) + w * 0.5;
    const py = pos.getY(i) + h * 0.5;
    const pz = pos.getZ(i) + d * 0.5;
    if (ny > 0.5) {
      uv.setXY(i, px / tile, pz / tile);
    } else if (nx > 0.5) {
      uv.setXY(i, pz / tile, py / tile);
    } else {
      uv.setXY(i, px / tile, py / tile);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

export function makeBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number, // bottom Y if fromBottom = true (default center? let's use center with helper makeSlab!)
  z: number,
  opts?: { cast?: boolean; receive?: boolean; tile?: number; rotY?: number }
): THREE.Mesh {
  const geo = applyBoxUVs(new THREE.BoxGeometry(w, h, d), w, h, d, opts?.tile ?? 6);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  if (opts?.rotY) mesh.rotation.y = opts.rotY;
  mesh.castShadow = opts?.cast ?? true;
  mesh.receiveShadow = opts?.receive ?? true;
  return mesh;
}

/** Creates a solid rectangular prism from [x0..x1], [y0..y1], [z0..z1] */
export function makeRect(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  mat: THREE.Material,
  opts?: { cast?: boolean; receive?: boolean; tile?: number }
): THREE.Mesh {
  const w = Math.max(0.05, Math.abs(x1 - x0));
  const h = Math.max(0.05, Math.abs(y1 - y0));
  const d = Math.max(0.05, Math.abs(z1 - z0));
  return makeBox(
    w,
    h,
    d,
    mat,
    (x0 + x1) * 0.5,
    (y0 + y1) * 0.5,
    (z0 + z1) * 0.5,
    opts
  );
}

/** Creates a solid quad-top slope/ramp wedge from [x0..x1] × [z0..z1] with 4 corner top heights */
export function makeSlope(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  yNW: number,
  yNE: number,
  ySE: number,
  ySW: number,
  yBase: number,
  mat: THREE.Material,
  tile = 7,
  castShadow = true
): THREE.Mesh {
  const p00 = [x0, yNW, z0];
  const p10 = [x1, yNE, z0];
  const p11 = [x1, ySE, z1];
  const p01 = [x0, ySW, z1];
  const b00 = [x0, yBase, z0];
  const b10 = [x1, yBase, z0];
  const b11 = [x1, yBase, z1];
  const b01 = [x0, yBase, z1];

  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (a: number[], b: number[], c: number[], mode: "top" | "x" | "z") => {
    positions.push(...a, ...b, ...c);
    for (const p of [a, b, c]) {
      if (mode === "top") uvs.push(p[0] / tile, p[2] / tile);
      else if (mode === "x") uvs.push(p[2] / tile, p[1] / tile);
      else uvs.push(p[0] / tile, p[1] / tile);
    }
  };

  // Top (+Y)
  pushTri(p00, p01, p11, "top");
  pushTri(p00, p11, p10, "top");
  // North (-Z)
  pushTri(p10, b10, b00, "z");
  pushTri(p10, b00, p00, "z");
  // South (+Z)
  pushTri(p01, b01, b11, "z");
  pushTri(p01, b11, p11, "z");
  // West (-X)
  pushTri(p00, b00, b01, "x");
  pushTri(p00, b01, p01, "x");
  // East (+X)
  pushTri(p11, b11, b10, "x");
  pushTri(p11, b10, p10, "x");

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

/** Creates stepped low-poly stairs along +X or +Z or -X or -Z */
export function makeStairs(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  yStart: number,
  yEnd: number,
  steps: number,
  direction: "+x" | "-x" | "+z" | "-z",
  mat: THREE.Material,
  yBase: number
): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const yTop = yStart + (yEnd - yStart) * ((i + 0.5) / steps);
    if (direction === "+x") {
      const sx0 = x0 + (x1 - x0) * t0;
      const sx1 = x0 + (x1 - x0) * t1;
      g.add(makeRect(sx0, sx1 + 0.02, yBase, yTop, z0, z1, mat, { tile: 5 }));
    } else if (direction === "-x") {
      const sx1 = x1 - (x1 - x0) * t0;
      const sx0 = x1 - (x1 - x0) * t1;
      g.add(makeRect(sx0 - 0.02, sx1, yBase, yTop, z0, z1, mat, { tile: 5 }));
    } else if (direction === "+z") {
      const sz0 = z0 + (z1 - z0) * t0;
      const sz1 = z0 + (z1 - z0) * t1;
      g.add(makeRect(x0, x1, yBase, yTop, sz0, sz1 + 0.02, mat, { tile: 5 }));
    } else {
      const sz1 = z1 - (z1 - z0) * t0;
      const sz0 = z1 - (z1 - z0) * t1;
      g.add(makeRect(x0, x1, yBase, yTop, sz0 - 0.02, sz1, mat, { tile: 5 }));
    }
  }
  return g;
}

/** Creates a recessed Moroccan shuttered window on a facade */
export function makeWindow(
  mats: MaterialLibrary,
  w = 1.4,
  h = 2.0,
  arched = true,
  tealShutter = true
): THREE.Group {
  const g = new THREE.Group();
  // Outer plaster frame
  const frame = makeBox(w + 0.34, h + 0.34, 0.22, mats.wallTrim, 0, 0, 0.06, {
    cast: false,
    receive: true,
    tile: 4,
  });
  g.add(frame);

  // Dark recessed interior
  const pane = makeBox(w, h, 0.14, mats.windowDark, 0, 0, 0.13, {
    cast: false,
    receive: false,
  });
  g.add(pane);

  if (arched) {
    // theta -PI/2..+PI/2 spans -X -> +Z -> +X; rotating -PI/2 around X puts axis on Z and arch upward (+Y)
    const archGeo = new THREE.CylinderGeometry(
      w * 0.5,
      w * 0.5,
      0.14,
      7,
      1,
      false,
      -Math.PI * 0.5,
      Math.PI
    );
    archGeo.rotateX(-Math.PI * 0.5);
    const archTrimGeo = new THREE.CylinderGeometry(
      w * 0.5 + 0.17,
      w * 0.5 + 0.17,
      0.22,
      7,
      1,
      false,
      -Math.PI * 0.5,
      Math.PI
    );
    archTrimGeo.rotateX(-Math.PI * 0.5);
    const archTrim = new THREE.Mesh(archTrimGeo, mats.wallTrim);
    archTrim.position.set(0, h * 0.5, 0.06);
    g.add(archTrim);

    const archDark = new THREE.Mesh(archGeo, mats.windowDark);
    archDark.position.set(0, h * 0.5, 0.13);
    g.add(archDark);
  }

  // Sill ledge
  g.add(
    makeBox(w + 0.54, 0.18, 0.42, mats.wallTrim, 0, -h * 0.5 - 0.16, 0.18, {
      cast: true,
      receive: true,
    })
  );

  // Shutters on sides
  const sMat = tealShutter ? mats.shutterTeal : mats.shutterWood;
  const sw = w * 0.34;
  g.add(makeBox(sw, h - 0.08, 0.09, sMat, -w * 0.5 - sw * 0.5 - 0.1, 0, 0.17, { cast: false }));
  g.add(makeBox(sw, h - 0.08, 0.09, sMat, w * 0.5 + sw * 0.5 + 0.1, 0, 0.17, { cast: false }));

  return g;
}

/** Creates a small projecting low-poly sandstone balcony with wood balustrade */
export function makeBalcony(
  mats: MaterialLibrary,
  w = 3.8,
  depth = 1.45,
  tealAccent = false
): THREE.Group {
  const g = new THREE.Group();
  // Floor slab
  g.add(makeBox(w, 0.28, depth, mats.wallTrim, 0, 0, depth * 0.5, { cast: true }));
  // Timber corbel brackets underneath
  for (const bx of [-w * 0.36, 0, w * 0.36]) {
    g.add(makeBox(0.22, 0.38, depth * 0.85, mats.woodDark, bx, -0.28, depth * 0.4, { cast: false }));
  }
  // Low parapet railing
  const railH = 0.88;
  g.add(makeBox(w, railH, 0.18, mats.wallCream, 0, railH * 0.5 + 0.14, depth - 0.09));
  g.add(makeBox(0.18, railH, depth, mats.wallCream, -w * 0.5 + 0.09, railH * 0.5 + 0.14, depth * 0.5));
  g.add(makeBox(0.18, railH, depth, mats.wallCream, w * 0.5 - 0.09, railH * 0.5 + 0.14, depth * 0.5));
  // Top timber/teal cap
  const capMat = tealAccent ? mats.shutterTeal : mats.woodDark;
  g.add(makeBox(w + 0.12, 0.12, 0.26, capMat, 0, railH + 0.18, depth - 0.09, { cast: false }));
  return g;
}

/** Creates a sloped striped cloth awning */
export function makeAwning(
  mats: MaterialLibrary,
  w = 4.2,
  depth = 2.0,
  variant: "orange" | "teal" | "cream" = "orange"
): THREE.Group {
  const g = new THREE.Group();
  const mat =
    variant === "orange"
      ? mats.awningOrange
      : variant === "teal"
      ? mats.awningTeal
      : mats.awningCream;
  const geo = new THREE.PlaneGeometry(w, depth, 6, 2);
  // Subtle sag & faceted drape
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const sag = Math.sin(((x / w) + 0.5) * Math.PI) * -0.08 * (0.5 - y / depth);
    pos.setZ(i, sag);
  }
  geo.computeVertexNormals();
  const cloth = new THREE.Mesh(geo, mat);
  cloth.rotation.x = -Math.PI * 0.36;
  cloth.position.set(0, -0.32, depth * 0.45);
  cloth.castShadow = true;
  cloth.receiveShadow = true;
  g.add(cloth);

  // Wooden support struts
  for (const sx of [-w * 0.45, w * 0.45]) {
    const strut = makeBox(0.11, 0.11, depth * 0.92, mats.woodDark, sx, -0.42, depth * 0.44, {
      cast: false,
    });
    strut.rotation.x = 0.38;
    g.add(strut);
  }
  return g;
}

/** Creates a faceted low-poly sandstone dome with octagonal drum and brass finial */
export function makeDome(
  mats: MaterialLibrary,
  radius = 2.4,
  cream = true
): THREE.Group {
  const g = new THREE.Group();
  // Octagonal drum base
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.04, radius * 1.08, radius * 0.48, 8),
    mats.wallTrim
  );
  drum.position.y = radius * 0.24;
  drum.castShadow = true;
  drum.receiveShadow = true;
  g.add(drum);

  // Faceted onion/hemisphere dome
  const domeGeo = new THREE.SphereGeometry(radius, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.54);
  domeGeo.scale(1, 1.08, 1);
  const dome = new THREE.Mesh(domeGeo, cream ? mats.domeCream : mats.domeOchre);
  dome.position.y = radius * 0.42;
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);

  // Slender finial spire
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.08, radius * 0.55, 5),
    mats.ironDark
  );
  spire.position.y = radius * 1.62;
  g.add(spire);

  return g;
}

export interface BuildingOptions {
  tone?: "cream" | "ochre" | "terra";
  roof?: "sand" | "terra";
  parapet?: number;
  crenellated?: boolean;
  /** Optional street-level Y where the darker sandstone plinth baseboard begins */
  plinthY?: number;
  dome?: boolean;
  domeCream?: boolean;
  domeOffset?: [number, number];
  domeRadius?: number;
  /** Which faces get automatic shuttered windows: n (-Z), s (+Z), e (+X), w (-X) */
  windows?: Array<"n" | "s" | "e" | "w">;
  /** Optional penthouse / upper-tier step for skyline silhouette variety */
  tier?: { dx?: number; dz?: number; w: number; d: number; h: number; dome?: boolean };
  vigaCollector?: THREE.Matrix4[];
  vigaFaces?: Array<"n" | "s" | "e" | "w">;
}

/**
 * Creates a detailed low-poly Moroccan sandstone building mass from [x0..x1], [y0..y1], [z0..z1]
 * with plinth trim, cornice ledge, recessed flat roof, parapet wall, optional windows, dome, & stepped tier.
 */
export function makeBuilding(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  mats: MaterialLibrary,
  opts: BuildingOptions = {}
): THREE.Group {
  const g = new THREE.Group();
  const w = Math.abs(x1 - x0);
  const h = Math.abs(y1 - y0);
  const d = Math.abs(z1 - z0);
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;

  const wallMat =
    opts.tone === "terra"
      ? mats.wallTerra
      : opts.tone === "ochre"
      ? mats.wallOchre
      : mats.wallCream;
  const roofMat = opts.roof === "terra" ? mats.roofTerra : mats.roofSand;

  // Main body
  g.add(makeRect(x0, x1, y0, y1, z0, z1, wallMat, { tile: 7 }));

  // Darker grounded plinth band at street level (anchors every building visually to sand)
  const pBase = opts.plinthY ?? Math.max(y0, 0.0);
  const plinthH = Math.min(1.35, Math.max(0.6, (y1 - pBase) * 0.14));
  if (pBase + plinthH < y1 - 1.2) {
    g.add(
      makeRect(
        x0 - 0.1,
        x1 + 0.1,
        pBase,
        pBase + plinthH,
        z0 - 0.1,
        z1 + 0.1,
        mats.wallPlinth,
        { cast: false, receive: true }
      )
    );
  }

  // Projecting upper cornice trim just below parapet
  g.add(
    makeRect(
      x0 - 0.18,
      x1 + 0.18,
      y1 - 0.28,
      y1 + 0.04,
      z0 - 0.18,
      z1 + 0.18,
      mats.wallTrim,
      { cast: true, receive: true }
    )
  );

  // Flat recessed rooftop surface
  g.add(
    makeRect(
      x0 + 0.42,
      x1 - 0.42,
      y1 - 0.02,
      y1 + 0.08,
      z0 + 0.42,
      z1 - 0.42,
      roofMat,
      { cast: false, receive: true }
    )
  );

  // Parapet perimeter walls
  const pH = opts.parapet ?? 0.85;
  const pT = 0.48;
  if (pH > 0 && w > 1.4 && d > 1.4) {
    g.add(makeRect(x0 - 0.05, x1 + 0.05, y1, y1 + pH, z0 - 0.05, z0 + pT, wallMat));
    g.add(makeRect(x0 - 0.05, x1 + 0.05, y1, y1 + pH, z1 - pT, z1 + 0.05, wallMat));
    g.add(makeRect(x0 - 0.05, x0 + pT, y1, y1 + pH, z0 + pT, z1 - pT, wallMat));
    g.add(makeRect(x1 - pT, x1 + 0.05, y1, y1 + pH, z0 + pT, z1 - pT, wallMat));

    // Optional stepped desert merlons / corner pinnacles
    if (opts.crenellated) {
      for (const mx of [x0 + 0.25, x1 - 0.25]) {
        for (const mz of [z0 + 0.25, z1 - 0.25]) {
          g.add(makeBox(0.68, 0.52, 0.68, mats.wallTrim, mx, y1 + pH + 0.26, mz));
        }
      }
    }
  }

  // Optional windows on requested faces
  if (opts.windows && h >= 5.5) {
    const winY = y1 - Math.min(2.8, h * 0.32);
    const placeRow = (
      face: "n" | "s" | "e" | "w",
      span: number,
      count: number
    ) => {
      for (let i = 0; i < count; i++) {
        const offset = ((i + 0.5) / count - 0.5) * (span - 3.0);
        const win = makeWindow(mats, 1.25, 1.85, (i + Math.round(cx)) % 2 === 0, i % 2 === 0);
        if (face === "s") {
          win.position.set(cx + offset, winY, z1);
        } else if (face === "n") {
          win.position.set(cx + offset, winY, z0);
          win.rotation.y = Math.PI;
        } else if (face === "e") {
          win.position.set(x1, winY, cz + offset);
          win.rotation.y = Math.PI * 0.5;
        } else {
          win.position.set(x0, winY, cz + offset);
          win.rotation.y = -Math.PI * 0.5;
        }
        g.add(win);
      }
    };
    for (const f of opts.windows) {
      const span = f === "n" || f === "s" ? w : d;
      if (span >= 5.2) {
        const count = Math.max(1, Math.min(4, Math.floor((span - 2.2) / 4.2)));
        placeRow(f, span, count);
      }
    }
  }

  // Optional projecting timber beams (vigas) collected for instancing
  if (opts.vigaCollector && opts.vigaFaces) {
    const vy = y1 - 0.65;
    const dummy = new THREE.Object3D();
    for (const f of opts.vigaFaces) {
      const span = f === "n" || f === "s" ? w : d;
      const step = 2.0;
      const count = Math.floor((span - 1.6) / step);
      for (let i = 0; i < count; i++) {
        const off = -((count - 1) * step) * 0.5 + i * step;
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        if (f === "s") {
          dummy.position.set(cx + off, vy, z1 + 0.25);
        } else if (f === "n") {
          dummy.position.set(cx + off, vy, z0 - 0.25);
        } else if (f === "e") {
          dummy.position.set(x1 + 0.25, vy, cz + off);
          dummy.rotation.y = Math.PI * 0.5;
        } else {
          dummy.position.set(x0 - 0.25, vy, cz + off);
          dummy.rotation.y = Math.PI * 0.5;
        }
        dummy.updateMatrix();
        opts.vigaCollector.push(dummy.matrix.clone());
      }
    }
  }

  // Optional upper penthouse / stepped tier
  if (opts.tier) {
    const tx = cx + (opts.tier.dx ?? 0);
    const tz = cz + (opts.tier.dz ?? 0);
    const sub = makeBuilding(
      tx - opts.tier.w * 0.5,
      tx + opts.tier.w * 0.5,
      y1,
      y1 + opts.tier.h,
      tz - opts.tier.d * 0.5,
      tz + opts.tier.d * 0.5,
      mats,
      {
        tone: opts.tone === "cream" ? "ochre" : "cream",
        parapet: 0.55,
        dome: opts.tier.dome,
        domeRadius: Math.min(opts.tier.w, opts.tier.d) * 0.34,
      }
    );
    g.add(sub);
  }

  // Optional rooftop dome
  if (opts.dome) {
    const r = opts.domeRadius ?? Math.min(w, d) * 0.3;
    const dome = makeDome(mats, r, opts.domeCream ?? true);
    const [ox, oz] = opts.domeOffset ?? [0, 0];
    dome.position.set(cx + ox, y1 + 0.05, cz + oz);
    g.add(dome);
  }

  return g;
}

/** Creates an iconic wall with a clean rectangular or arched open doorway cutout */
export function makeWallWithOpening(
  axis: "x" | "z", // "x" = wall runs along X at fixed coord; "z" = wall runs along Z at fixed coord
  fixedCoord: number,
  thickness: number,
  spanStart: number,
  spanEnd: number,
  openStart: number,
  openEnd: number,
  yBottom: number,
  yOpenBottom: number, // equal to yBottom for doorways, higher for windows!
  yOpenTop: number,
  yTop: number,
  mat: THREE.Material,
  trimMat?: THREE.Material,
  archCorners = true
): THREE.Group {
  const g = new THREE.Group();
  const halfT = thickness * 0.5;

  const addSeg = (a0: number, a1: number, yb: number, yt: number, m = mat) => {
    if (a1 - a0 < 0.08 || yt - yb < 0.08) return;
    if (axis === "x") {
      g.add(makeRect(a0, a1, yb, yt, fixedCoord - halfT, fixedCoord + halfT, m, { tile: 7 }));
    } else {
      g.add(makeRect(fixedCoord - halfT, fixedCoord + halfT, yb, yt, a0, a1, m, { tile: 7 }));
    }
  };

  // Left pier
  addSeg(spanStart, openStart, yBottom, yTop);
  // Right pier
  addSeg(openEnd, spanEnd, yBottom, yTop);
  // Lintel above opening
  addSeg(openStart, openEnd, yOpenTop, yTop);
  // Sill below opening (if window)
  if (yOpenBottom > yBottom + 0.05) {
    addSeg(openStart, openEnd, yBottom, yOpenBottom);
  }

  // Stylized faceted angled corner corbels / arch spandrels inside opening
  if (archCorners && openEnd - openStart >= 2.8 && yOpenTop - yOpenBottom >= 2.4) {
    const cMat = trimMat ?? mat;
    const cornerSize = Math.min(0.95, (openEnd - openStart) * 0.18);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(cornerSize, 0);
    shape.lineTo(0, -cornerSize);
    shape.closePath();
    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: thickness + 0.08,
      bevelEnabled: false,
    });
    extrude.translate(0, 0, -(thickness + 0.08) * 0.5);

    const leftCorner = new THREE.Mesh(extrude, cMat);
    const rightCorner = new THREE.Mesh(extrude, cMat);

    if (axis === "x") {
      leftCorner.position.set(openStart, yOpenTop, fixedCoord);
      rightCorner.rotation.y = Math.PI;
      rightCorner.position.set(openEnd, yOpenTop, fixedCoord);
    } else {
      leftCorner.rotation.y = -Math.PI * 0.5;
      leftCorner.position.set(fixedCoord, yOpenTop, openStart);
      rightCorner.rotation.y = Math.PI * 0.5;
      rightCorner.position.set(fixedCoord, yOpenTop, openEnd);
    }
    leftCorner.castShadow = true;
    rightCorner.castShadow = true;
    g.add(leftCorner, rightCorner);
  }

  // Optional decorative header cornice ledge above lintel
  if (trimMat && yTop - yOpenTop >= 0.4) {
    const tm = thickness + 0.34;
    if (axis === "x") {
      g.add(
        makeRect(
          openStart - 0.3,
          openEnd + 0.3,
          yOpenTop,
          yOpenTop + 0.28,
          fixedCoord - tm * 0.5,
          fixedCoord + tm * 0.5,
          trimMat
        )
      );
    } else {
      g.add(
        makeRect(
          fixedCoord - tm * 0.5,
          fixedCoord + tm * 0.5,
          yOpenTop,
          yOpenTop + 0.28,
          openStart - 0.3,
          openEnd + 0.3,
          trimMat
        )
      );
    }
  }

  return g;
}

/**
 * Creates iconic Counter-Strike 2 Dust2 cracked-open wooden double doors
 * with timber frame, thick planked leaves, dark iron hinge straps, and angled gap.
 */
export function makeDoubleDoors(
  mats: MaterialLibrary,
  openingWidth: number,
  doorHeight: number,
  leftAngle: number,
  rightAngle: number
): THREE.Group {
  const g = new THREE.Group();
  const postT = 0.28;
  const innerW = openingWidth - postT * 2;
  const leafW = innerW * 0.48;
  const leafT = 0.24;

  // Heavy timber jamb posts & header beam
  g.add(makeBox(postT, doorHeight, 0.52, mats.woodDark, -openingWidth * 0.5 + postT * 0.5, doorHeight * 0.5, 0));
  g.add(makeBox(postT, doorHeight, 0.52, mats.woodDark, openingWidth * 0.5 - postT * 0.5, doorHeight * 0.5, 0));
  g.add(makeBox(openingWidth + 0.2, 0.34, 0.62, mats.woodDark, 0, doorHeight + 0.14, 0));

  const buildLeaf = (sign: 1 | -1, angle: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sign * (openingWidth * 0.5 - postT), 0, 0);
    pivot.rotation.y = angle;

    // Use clean default 0..1 UVs so the plank door border fits every leaf edge-to-edge
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(leafW, doorHeight - 0.08, leafT),
      mats.woodDoor
    );
    leaf.position.set(-sign * leafW * 0.5, doorHeight * 0.5, 0);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    pivot.add(leaf);

    // 3 heavy horizontal dark iron reinforcement hinge straps (both sides)
    for (const frac of [0.22, 0.5, 0.78]) {
      const strap = makeBox(
        leafW * 0.92,
        0.16,
        leafT + 0.08,
        mats.ironDark,
        -sign * leafW * 0.5,
        doorHeight * frac,
        0,
        { cast: false }
      );
      pivot.add(strap);
    }

    // Iron vertical locking bar & handle ring near edge
    pivot.add(
      makeBox(
        0.1,
        doorHeight * 0.62,
        leafT + 0.07,
        mats.ironDark,
        -sign * (leafW - 0.16),
        doorHeight * 0.5,
        0,
        { cast: false }
      )
    );

    return pivot;
  };

  g.add(buildLeaf(-1, leftAngle));
  g.add(buildLeaf(1, rightAngle));
  return g;
}

/** Creates a crisp painted decal plane */
export function makeDecal(
  w: number,
  h: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rotX = -Math.PI * 0.5,
  rotY = 0
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.order = "YXZ";
  mesh.rotation.y = rotY;
  mesh.rotation.x = rotX;
  mesh.renderOrder = 2;
  return mesh;
}

/**
 * Merges static meshes sharing material & shadow flags inside `root` (at world identity)
 * to drastically reduce WebGL draw calls while skipping excluded dynamic objects & LODs.
 */
export function mergeStaticMeshes(
  root: THREE.Object3D,
  excluded: Set<THREE.Object3D>
): void {
  root.updateMatrixWorld(true);

  const isExcluded = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur && cur !== root) {
      if (excluded.has(cur) || cur instanceof THREE.LOD) return true;
      cur = cur.parent;
    }
    return false;
  };

  interface Bucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    renderOrder: number;
    hasUV: boolean;
    hasColor: boolean;
    meshes: THREE.Mesh[];
  }

  const buckets = new Map<string, Bucket>();
  const candidates: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh &&
      !(obj instanceof THREE.InstancedMesh) &&
      !Array.isArray(obj.material) &&
      !isExcluded(obj) &&
      obj.matrixWorld.determinant() > 0
    ) {
      candidates.push(obj);
    }
  });

  for (const mesh of candidates) {
    const g = mesh.geometry;
    if (!g.attributes.position) continue;
    const hasUV = Boolean(g.attributes.uv);
    const hasColor = Boolean(g.attributes.color);
    const mat = mesh.material as THREE.Material;
    const key = `${mat.uuid}|${mesh.castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}|${mesh.renderOrder}|${hasUV ? 1 : 0}|${hasColor ? 1 : 0}`;
    let b = buckets.get(key);
    if (!b) {
      b = {
        material: mat,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        renderOrder: mesh.renderOrder,
        hasUV,
        hasColor,
        meshes: [],
      };
      buckets.set(key, b);
    }
    b.meshes.push(mesh);
  }

  const oldGeosToDispose = new Set<THREE.BufferGeometry>();

  for (const b of buckets.values()) {
    if (b.meshes.length < 4) continue;
    const baked: THREE.BufferGeometry[] = [];
    for (const m of b.meshes) {
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(m.matrixWorld);
      if (!g.attributes.normal) g.computeVertexNormals();
      // Keep strictly identical attribute set across the bucket
      for (const attrName of Object.keys(g.attributes)) {
        if (
          attrName !== "position" &&
          attrName !== "normal" &&
          !(b.hasUV && attrName === "uv") &&
          !(b.hasColor && attrName === "color")
        ) {
          g.deleteAttribute(attrName);
        }
      }
      g.clearGroups();
      baked.push(g);
    }

    const merged = mergeGeometries(baked, false);
    for (const g of baked) g.dispose();
    if (!merged) continue;

    const mergedMesh = new THREE.Mesh(merged, b.material);
    mergedMesh.castShadow = b.castShadow;
    mergedMesh.receiveShadow = b.receiveShadow;
    mergedMesh.renderOrder = b.renderOrder;
    root.add(mergedMesh);

    for (const m of b.meshes) {
      oldGeosToDispose.add(m.geometry);
      m.parent?.remove(m);
    }
  }

  // Also avoid disposing any geometry still referenced by remaining meshes
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      oldGeosToDispose.delete(obj.geometry);
    }
  });
  for (const g of oldGeosToDispose) g.dispose();
}
