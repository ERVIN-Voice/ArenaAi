import * as THREE from "three";
import type { MaterialLibrary } from "./textures";
import type { CutawayEntry } from "./types";
import {
  makeAwning,
  makeBalcony,
  makeBox,
  makeBuilding,
  makeDecal,
  makeDome,
  makeDoubleDoors,
  makeRect,
  makeSlope,
  makeStairs,
  makeWallWithOpening,
  makeWindow,
} from "./geometryHelpers";

export interface BuiltMap {
  group: THREE.Group;
  cutaways: CutawayEntry[];
  vigaMatrices: THREE.Matrix4[];
  lanternPositions: Array<[number, number, number]>;
}

const Y_BASE = -4.2;

export function buildDust2Map(mats: MaterialLibrary): BuiltMap {
  const group = new THREE.Group();
  group.name = "Dust2Map";
  const cutaways: CutawayEntry[] = [];
  const vigaMatrices: THREE.Matrix4[] = [];
  const lanternPositions: Array<[number, number, number]> = [];

  // Shared cloned materials strictly for animated cutaway roofs
  const cutWallCream = mats.cloneForCutaway(mats.wallCream);
  const cutWallOchre = mats.cloneForCutaway(mats.wallOchre);
  const cutRoofSand = mats.cloneForCutaway(mats.roofSand);
  const cutRoofTerra = mats.cloneForCutaway(mats.roofTerra);
  const cutTrim = mats.cloneForCutaway(mats.wallTrim);
  const cutDome = mats.cloneForCutaway(mats.domeCream);
  const cutIron = mats.cloneForCutaway(mats.ironDark);
  const allCutMats = [
    cutWallCream,
    cutWallOchre,
    cutRoofSand,
    cutRoofTerra,
    cutTrim,
    cutDome,
    cutIron,
  ];

  // =========================================================================
  // 1. DEEP SOLID FOUNDATION PLINTH (prevents any seams under Pit / CT Spawn)
  // =========================================================================
  group.add(makeRect(-49, 49, -10, Y_BASE, -48, 48, mats.wallPlinth, { cast: false, tile: 14 }));

  // =========================================================================
  // 2. PLAYABLE TERRAIN, FLOORS, RAMPS & STAIRS
  // =========================================================================

  // --- T SPAWN (elevated southern terrace) ---
  group.add(makeRect(-14, 6, Y_BASE, 5.0, 34, 42, mats.road, { tile: 8 }));
  // T Spawn subtle raised edge behind Suicide balcony
  group.add(makeRect(-6.5, -1.5, 5.0, 5.72, 33.6, 34.25, mats.wallCream));
  group.add(makeRect(-6.6, -1.4, 5.72, 5.9, 33.52, 34.33, mats.wallTrim));

  // --- SUICIDE (narrow drop channel overlooking Mid) ---
  group.add(makeSlope(-6.5, -1.5, 22, 34, 2.8, 2.8, 3.85, 3.85, Y_BASE, mats.sand, 7));

  // --- OUTSIDE TUNNELS (SW plaza sloping gently to Upper Tunnels) ---
  group.add(makeSlope(-20, -14, 34, 42, 4.2, 5.0, 5.0, 4.2, Y_BASE, mats.sand, 8));
  group.add(makeSlope(-38, -20, 34, 42, 4.0, 4.2, 4.2, 4.0, Y_BASE, mats.sand, 8));
  group.add(makeSlope(-38, -18, 20, 34, 3.6, 3.6, 4.1, 4.0, Y_BASE, mats.sand, 8));
  // T-Plat slight low curb pad outside tunnels
  group.add(makeRect(-37.8, -32.5, 3.55, 3.9, 26, 33.5, mats.road, { tile: 6 }));

  // --- OUTSIDE LONG (SE lane descending from T Spawn to Long Doors) ---
  group.add(makeSlope(6, 11, 32, 40, 5.0, 4.2, 4.2, 5.0, Y_BASE, mats.road, 8));
  group.add(makeSlope(11, 20, 32, 40, 4.2, 2.6, 2.6, 4.2, Y_BASE, mats.road, 8));
  group.add(makeRect(20, 29.5, Y_BASE, 2.6, 32, 40, mats.sand, { tile: 7 }));

  // --- T-EAST TO TOP MID CONNECTOR (matches T Spawn 5.0 & Outside Long 4.2 flush) ---
  group.add(makeSlope(4, 11, 20, 32, 3.0, 3.0, 4.2, 5.0, Y_BASE, mats.road, 7));

  // --- TOP MID ---
  group.add(makeSlope(-12, 8, 12, 22, 2.6, 2.6, 3.0, 2.85, Y_BASE, mats.road, 8));
  // Small bridge slab filling gap behind Suicide/Top Mid
  group.add(makeRect(-12, -6.5, Y_BASE, 2.85, 21.5, 22.5, mats.road, { tile: 7 }));

  // --- MID (iconic sloped canyon running north to Mid Doors) ---
  group.add(makeSlope(-10, 2, -14, 12, 0.8, 0.8, 2.6, 2.6, Y_BASE, mats.road, 8));
  // Subtle sandy drift shoulder on Mid west
  group.add(makeSlope(-10, -7.8, -12, 10, 0.9, 0.84, 2.52, 2.58, Y_BASE, mats.sand, 6, false));

  // --- CT MID ---
  group.add(makeRect(-19, 2, Y_BASE, 0.8, -35, -14, mats.road, { tile: 8 }));
  group.add(makeSlope(2, 10, -35, -14, 0.8, 0.0, 0.0, 0.8, Y_BASE, mats.road, 8));

  // --- B DOORS RAMP & B WINDOW RAMP (CT Mid -> B Site) ---
  group.add(makeSlope(-19, -13.5, -23.2, -16.8, 2.6, 0.8, 0.8, 2.6, Y_BASE, mats.sand, 6));
  group.add(makeSlope(-19, -15, -32.2, -26.8, 1.5, 0.8, 0.8, 1.5, Y_BASE, mats.sand, 6));

  // --- CT SPAWN (low shaded hub beneath A Short overpass) ---
  group.add(makeRect(10, 24, Y_BASE, 0.0, -25, -16, mats.road, { tile: 8 }));

  // --- A CROSS & ELEVATOR (seamless 0.0 -> 0.8 transition into A Long & A Ramp) ---
  group.add(makeRect(24, 27, Y_BASE, 0.0, -25, -16, mats.road, { tile: 7 }));
  group.add(makeSlope(27, 30, -25, -16, 0.0, 0.8, 0.8, 0.0, Y_BASE, mats.road, 7));
  group.add(makeRect(30, 35, Y_BASE, 0.8, -25, -16, mats.road, { tile: 7 }));
  group.add(makeRect(35, 43, Y_BASE, 0.8, -20, -16, mats.road, { tile: 7 }));

  // --- A RAMP (iconic climb from A Cross up to A Site) ---
  group.add(makeSlope(35, 43, -34, -18, 4.6, 4.6, 0.8, 0.8, Y_BASE, mats.road, 7));
  // Fill under side transition at z:-25..-18, x:35..43 cleanly (slope already reaches Y_BASE!)
  // Stepped low retaining curb separating A Ramp from Elevator/Barrels edge
  group.add(makeRect(34.3, 35.2, 4.5, 5.2, -33.5, -25, mats.wallCream));
  group.add(makeRect(34.2, 35.3, 5.2, 5.38, -33.6, -24.9, mats.wallTrim));

  // --- A SITE (elevated open-air sandstone plaza) ---
  group.add(makeRect(16, 43, Y_BASE, 4.6, -41, -34, mats.road, { tile: 7 }));
  group.add(makeRect(16, 35, Y_BASE, 4.6, -34, -25, mats.road, { tile: 7 }));
  // Elevated central A Site bombsite platform pad
  group.add(makeRect(22.5, 31.8, 4.58, 4.82, -36.8, -28.8, mats.wallTrim));
  group.add(makeRect(22.9, 31.4, 4.8, 4.86, -36.4, -29.2, mats.sand, { tile: 6 }));
  // Sandstone masonry retaining wall cladding on A Site south drop (CT Spawn / Elevator)
  group.add(makeRect(10, 35.1, -0.2, 4.3, -25.05, -24.84, mats.wallOchre, { tile: 7 }));
  group.add(makeRect(10, 35.1, -0.1, 0.9, -25.05, -24.78, mats.wallPlinth, { cast: false }));
  // Sandstone masonry cladding along A Ramp west retaining edge
  group.add(makeRect(34.82, 35.12, 0.6, 4.6, -34, -24.9, mats.wallOchre, { tile: 6 }));
  // Iconic A Site south cornice rim above CT Spawn / Elevator drop
  group.add(makeRect(16, 35.2, 4.25, 4.72, -25.15, -24.72, mats.wallTrim));
  // Goose alcove low trim outline
  group.add(makeRect(32.5, 37.5, 4.58, 4.7, -40.9, -38.0, mats.sand, { tile: 5 }));
  // Elevator small boost ledge at bottom of A Site retaining wall
  group.add(makeRect(24.2, 26.8, 0.0, 0.35, -25.0, -23.6, mats.wallPlinth));

  // --- CATWALK & A SHORT ---
  // Ramp up from Top Mid to Catwalk
  group.add(makeSlope(2, 8, 6, 13.5, 3.6, 3.6, 2.6, 2.6, Y_BASE, mats.road, 6));
  // Catwalk elevated deck (plus Short Corner west landing x:2..6.5)
  group.add(makeRect(2, 8, Y_BASE, 3.6, -10, 6, mats.road, { tile: 6 }));
  group.add(makeRect(2, 6.55, Y_BASE, 3.6, -16, -10, mats.road, { tile: 6 }));
  // Sandstone masonry retaining cladding along Catwalk west face (Mid) & north face (CT Mid)
  group.add(makeRect(1.86, 2.08, 0.5, 3.35, -16, 6.2, mats.wallOchre, { tile: 6 }));
  group.add(makeRect(1.86, 10.2, 0.0, 4.5, -16.14, -15.9, mats.wallOchre, { tile: 6 }));
  // Low sandstone parapet overlooking Mid (with Xbox jump notch at z:-3.8..-0.8)
  group.add(makeRect(2.0, 2.55, 3.6, 4.65, -0.8, 6.2, mats.wallCream));
  group.add(makeRect(2.0, 2.55, 3.6, 4.65, -15.8, -3.8, mats.wallCream));
  group.add(makeRect(1.94, 2.62, 4.65, 4.8, -0.8, 6.2, mats.wallTrim));
  group.add(makeRect(1.94, 2.62, 4.65, 4.8, -15.8, -3.8, mats.wallTrim));
  // Cornice strip along Mid cliff edge under Catwalk
  group.add(makeRect(1.82, 2.15, 3.3, 3.62, -16, 6, mats.wallTrim));
  // Low north parapet at Short Corner stepping cleanly up to A Short overpass height
  group.add(makeRect(2.0, 6.6, 3.6, 4.7, -16.1, -15.5, mats.wallCream));
  group.add(makeRect(1.95, 6.65, 4.7, 4.85, -16.15, -15.45, mats.wallTrim));
  group.add(makeRect(6.55, 10.1, 4.3, 5.65, -16.1, -15.5, mats.wallCream));
  group.add(makeRect(6.5, 10.15, 5.65, 5.82, -16.15, -15.45, mats.wallTrim));

  // Short Stairs climbing eastward (+X) from 3.6 -> 4.6 right onto full-width overpass landing
  group.add(makeStairs(6.5, 10.5, -15.6, -10, 3.6, 4.6, 6, "+x", mats.road, Y_BASE));
  // Short landing above stairs (full overpass width 10.5..16)
  group.add(makeRect(10.5, 16, Y_BASE, 4.6, -16, -10, mats.road, { tile: 6 }));

  // --- A SHORT OVERPASS BRIDGE (soaring cleanly over CT Spawn!) ---
  group.add(makeRect(10, 16, 3.85, 4.6, -25, -16, mats.road, { tile: 6 }));
  // Bridge underside dark soffit beams
  group.add(makeRect(10, 16, 3.7, 3.88, -25, -16, mats.wallPlinth));
  for (const bz of [-23.2, -20.5, -17.8]) {
    group.add(makeRect(10.1, 15.9, 3.45, 3.72, bz - 0.28, bz + 0.28, mats.woodDark));
  }
  // West & east arched bridge spandrels framing the CT Spawn tunnel
  for (const bx of [10.0, 16.0]) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(1.6, 0);
    s.lineTo(0, -1.5);
    s.closePath();
    const eg = new THREE.ExtrudeGeometry(s, { depth: 0.72, bevelEnabled: false });
    eg.translate(0, 0, -0.36);
    const c1 = new THREE.Mesh(eg, mats.wallTrim);
    c1.rotation.y = -Math.PI * 0.5;
    c1.position.set(bx, 3.88, -25);
    const c2 = new THREE.Mesh(eg, mats.wallTrim);
    c2.rotation.y = Math.PI * 0.5;
    c2.position.set(bx, 3.88, -16);
    c1.castShadow = true;
    c2.castShadow = true;
    group.add(c1, c2);
  }
  // Bridge parapets (low enough to see A Short walkway clearly!)
  group.add(makeRect(10.0, 10.55, 4.6, 5.65, -25, -16, mats.wallCream));
  group.add(makeRect(15.45, 16.0, 4.6, 5.65, -25, -16, mats.wallCream));
  group.add(makeRect(9.92, 10.62, 5.65, 5.82, -25, -16, mats.wallTrim));
  group.add(makeRect(15.38, 16.08, 5.65, 5.82, -25, -16, mats.wallTrim));
  // Short landing north of bridge turning east onto A Site
  group.add(makeRect(10, 16, Y_BASE, 4.6, -32, -25, mats.road, { tile: 6 }));
  // West wall separating A Short landing from CT Mid
  group.add(makeRect(9.8, 10.6, 0, 7.6, -32, -25, mats.wallCream));
  group.add(makeRect(9.7, 10.7, 7.6, 7.85, -32, -25, mats.wallTrim));

  // --- LONG DOORS HOUSE FLOOR ---
  group.add(makeRect(20, 29, Y_BASE, 2.6, 20, 32, mats.tunnelFloor, { tile: 5 }));

  // --- A LONG, LONG CORNER & PIT ---
  // Blue dumpster pocket strip
  group.add(makeRect(29, 30.2, Y_BASE, 2.1, 14, 26, mats.sand, { tile: 6 }));
  // Long Corner landing right outside A Long Doors
  group.add(makeSlope(29, 43, 16, 26, 1.8, 1.8, 2.2, 2.6, Y_BASE, mats.sand, 8));
  // Side Pit elevated western lip
  group.add(makeSlope(29, 33, 26, 39, 2.6, 2.0, 1.6, 2.5, Y_BASE, mats.sand, 6));
  // Iconic recessed PIT (sloping down toward SE corner!)
  group.add(makeSlope(33, 43, 26, 39, 2.0, 1.9, -0.95, -0.75, Y_BASE, mats.pitSand, 7));
  // Low stone edge framing Pit drop
  group.add(makeRect(32.8, 33.4, 1.85, 2.35, 26.2, 34.5, mats.wallPlinth));
  // Main A Long sweeping corridor
  group.add(makeSlope(30, 43, -18, 16, 0.8, 0.8, 1.8, 1.8, Y_BASE, mats.road, 9));
  // Subtle sandy center drift & eastern curb sidewalk along A Long
  group.add(makeSlope(40.8, 43, -14, 14, 1.08, 1.08, 1.96, 1.96, Y_BASE, mats.wallPlinth, 6, false));
  // Slight sandy shoulder on A Long west side
  group.add(makeSlope(30, 32.5, -12, 14, 1.05, 0.98, 1.82, 1.88, Y_BASE, mats.sand, 7, false));

  // --- UPPER TUNNELS, STAIRS & LOWER TUNNELS ---
  // Upper Tunnels floor
  group.add(makeRect(-38, -26, Y_BASE, 3.6, -14, 20, mats.tunnelFloor, { tile: 5 }));
  // Short transition ramp out of Upper Tunnels into B Site
  group.add(makeSlope(-37, -29, -16.8, -14, 2.6, 2.6, 3.6, 3.6, Y_BASE, mats.tunnelFloor, 5));
  // Tunnel Stairs (8 steps descending east from 3.6 -> 1.4)
  group.add(makeStairs(-26, -18, 4, 11, 3.6, 1.4, 8, "+x", mats.tunnelFloor, Y_BASE));
  // Lower Tunnels floor (sloping gently north to sit flush with Mid arch)
  group.add(makeSlope(-18, -10, -10, 11, 1.25, 1.25, 1.45, 1.45, Y_BASE, mats.tunnelFloor, 5));

  // --- B SITE ---
  group.add(makeRect(-42, -19, Y_BASE, 2.6, -41, -14, mats.road, { tile: 8 }));
  // Dusty sand corner patch near B Tunnels & Car
  group.add(makeRect(-36, -24, 2.58, 2.65, -22, -15, mats.sand, { tile: 6, cast: false }));
  // Back Plat (elevated western terrace with sandstone vertical face)
  group.add(makeRect(-42, -37, 2.5, 4.0, -41, -22, mats.road, { tile: 6 }));
  group.add(makeRect(-37.08, -36.88, 2.55, 3.82, -41, -22, mats.wallOchre, { tile: 5 }));
  group.add(makeRect(-37.2, -36.82, 3.8, 4.08, -41, -22, mats.wallTrim));
  // Back Plat south ramp
  group.add(makeSlope(-41.8, -37.2, -22, -18, 4.0, 4.0, 2.6, 2.6, Y_BASE, mats.sand, 5));
  // Back Plat north stairs
  group.add(makeStairs(-37, -33.6, -40.6, -37.2, 4.0, 2.6, 5, "+x", mats.road, Y_BASE));
  // Subtle bombsite plant pad
  group.add(makeRect(-36.2, -27.5, 2.58, 2.74, -34.2, -26.5, mats.wallTrim));
  group.add(makeRect(-35.9, -27.8, 2.72, 2.78, -33.9, -26.8, mats.sand, { tile: 6 }));

  // =========================================================================
  // 3. ICONIC WALLS, ARCHWAYS & DOUBLE DOORS
  // =========================================================================

  // --- MID DOORS WALL & DOUBLE DOORS (z = -14) ---
  group.add(
    makeWallWithOpening(
      "x",
      -14,
      1.25,
      -10,
      2,
      -8,
      -1,
      0.0,
      0.8,
      5.1,
      6.6,
      mats.wallOchre,
      mats.wallTrim,
      true
    )
  );
  // Top trim cap across Mid Doors lintel
  group.add(makeRect(-10.1, 2.1, 6.6, 6.85, -14.75, -13.25, mats.wallTrim));
  const midDoors = makeDoubleDoors(mats, 7.0, 4.2, 0.28, 0.22);
  midDoors.position.set(-4.5, 0.8, -14);
  group.add(midDoors);

  // --- B SITE EAST WALL: B DOORS & B WINDOW (x = -19) ---
  // North segment (-41 .. -31.5)
  group.add(makeRect(-19.55, -18.45, 0, 9.2, -41, -31.5, mats.wallCream, { tile: 7 }));
  // B Window cutout (-31.5 .. -27.5, sill 3.45, top 5.75)
  group.add(
    makeWallWithOpening(
      "z",
      -19,
      1.1,
      -31.5,
      -27.5,
      -31.4,
      -27.6,
      0,
      3.45,
      5.75,
      9.2,
      mats.wallCream,
      mats.wallTrim,
      false
    )
  );
  // Rugged wooden sill plank on B Window
  group.add(makeRect(-19.7, -18.3, 3.35, 3.55, -31.5, -27.5, mats.woodDark));
  // Center pier between B Window and B Doors (-27.5 .. -23.0)
  group.add(makeRect(-19.55, -18.45, 0, 9.2, -27.5, -23.0, mats.wallOchre, { tile: 7 }));
  // B Doors cutout (-23.0 .. -17.0)
  group.add(
    makeWallWithOpening(
      "z",
      -19,
      1.1,
      -23.0,
      -17.0,
      -22.9,
      -17.1,
      0,
      2.6,
      6.45,
      9.2,
      mats.wallCream,
      mats.wallTrim,
      true
    )
  );
  // South pier (-17.0 .. -14.0)
  group.add(makeRect(-19.55, -18.45, 0, 9.2, -17.0, -14.0, mats.wallCream, { tile: 7 }));
  // Continuous top coping along B east wall
  group.add(makeRect(-19.7, -18.3, 9.2, 9.48, -41, -14, mats.wallTrim));

  const bDoors = makeDoubleDoors(mats, 5.8, 3.75, -0.56, 0.42);
  bDoors.rotation.y = Math.PI * 0.5;
  bDoors.position.set(-19, 2.6, -20);
  group.add(bDoors);

  // --- B SITE ICONIC OVERHEAD ARCH BEAM & PILLAR ---
  group.add(makeRect(-26.8, -25.1, 2.6, 8.6, -36.8, -35.1, mats.wallOchre));
  group.add(makeRect(-27.0, -24.9, 2.6, 3.3, -37.0, -34.9, mats.wallPlinth));
  group.add(makeRect(-42, -19.2, 7.5, 8.75, -36.7, -35.2, mats.wallCream));
  group.add(makeRect(-42, -19.2, 8.75, 8.95, -36.8, -35.1, mats.wallTrim));
  // Arch spandrels under B overhead beam
  for (const [ax, rot] of [
    [-37, 0],
    [-26.8, Math.PI],
    [-25.1, 0],
    [-19.5, Math.PI],
  ] as Array<[number, number]>) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(1.4, 0);
    s.lineTo(0, -1.4);
    s.closePath();
    const eg = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false });
    eg.translate(0, 0, -0.75);
    const m = new THREE.Mesh(eg, mats.wallTrim);
    m.position.set(ax, 7.5, -35.95);
    m.rotation.y = rot;
    m.castShadow = true;
    group.add(m);
  }
  // B Site Back Plat wooden shade pergola beams
  for (let bz = -39.5; bz <= -24; bz += 2.6) {
    group.add(makeRect(-42, -37.2, 7.6, 7.82, bz - 0.14, bz + 0.14, mats.woodDark));
  }
  group.add(makeRect(-37.5, -37.1, 4.0, 7.6, -24.5, -24.1, mats.woodDark));
  group.add(makeRect(-37.5, -37.1, 4.0, 7.6, -31.5, -31.1, mats.woodDark));

  // --- LONG DOORS HOUSE (x: 20..29, z: 20..32) ---
  // South wall (entry from Outside Long)
  group.add(
    makeWallWithOpening(
      "x",
      32,
      0.9,
      20,
      29,
      21.4,
      27.6,
      2.0,
      2.6,
      6.3,
      7.7,
      mats.wallOchre,
      mats.wallTrim,
      true
    )
  );
  // East wall (iconic A Long Double Doors)
  group.add(
    makeWallWithOpening(
      "z",
      29,
      0.9,
      20,
      32,
      22.0,
      28.4,
      2.0,
      2.6,
      6.4,
      7.7,
      mats.wallCream,
      mats.wallTrim,
      true
    )
  );
  // West & north interior faces (shared with adjacent building blocks, plus dark cutaway rim caps!)
  group.add(makeRect(20, 29.45, 7.7, 7.86, 31.55, 32.45, mats.roofCutRim));
  group.add(makeRect(28.55, 29.45, 7.7, 7.86, 20, 32.45, mats.roofCutRim));
  // Interior timber cross beam & lantern
  group.add(makeRect(20.2, 28.8, 7.1, 7.45, 25.8, 26.2, mats.woodDark));
  lanternPositions.push([24.5, 6.8, 26.0]);

  const longDoors = makeDoubleDoors(mats, 6.4, 3.7, 0.62, -0.56);
  longDoors.rotation.y = Math.PI * 0.5;
  longDoors.position.set(29, 2.6, 25.2);
  group.add(longDoors);

  // Authentic solid sandstone wall separating Outside Long (x<29) from Pit / Side Pit (x>29)
  group.add(makeRect(28.55, 29.75, Y_BASE, 6.4, 32, 40.5, mats.wallTerra, { tile: 7 }));
  group.add(makeRect(28.45, 29.85, 6.4, 6.68, 32, 40.5, mats.wallTrim));

  // --- UPPER & LOWER TUNNELS INTERIOR WALLS ---
  // Upper Tunnels South wall (entrance from Outside Tunnels)
  group.add(
    makeWallWithOpening(
      "x",
      20,
      1.0,
      -38,
      -26,
      -36.0,
      -29.0,
      3.0,
      3.6,
      7.2,
      8.6,
      mats.wallTerra,
      mats.wallTrim,
      true
    )
  );
  // Upper Tunnels North wall (exit into B Site)
  group.add(
    makeWallWithOpening(
      "x",
      -14,
      1.1,
      -38,
      -26,
      -36.5,
      -29.5,
      2.4,
      3.6,
      6.9,
      8.6,
      mats.wallOchre,
      mats.wallTrim,
      true
    )
  );
  // Upper Tunnels East wall (opening to Tunnel Stairs at z: +4..+11)
  group.add(
    makeWallWithOpening(
      "z",
      -26,
      1.0,
      -14,
      20,
      4.0,
      11.0,
      2.4,
      3.6,
      7.2,
      8.6,
      mats.wallTunnel,
      mats.wallTrim,
      true
    )
  );
  // Upper Tunnels iconic central pillar
  group.add(makeRect(-34.1, -32.2, 3.6, 8.5, 1.8, 3.7, mats.wallTunnel));
  group.add(makeRect(-34.3, -32.0, 3.6, 4.3, 1.6, 3.9, mats.wallPlinth));
  group.add(makeRect(-34.3, -32.0, 7.9, 8.4, 1.6, 3.9, mats.wallTrim));
  // Interior stone vaulted ribs in Upper Tunnels
  for (const rz of [-6.5, 11.5]) {
    group.add(makeRect(-37.8, -26.2, 7.8, 8.45, rz - 0.35, rz + 0.35, mats.wallPlinth));
  }
  // Cutaway dark top rims on tunnel walls (gives museum cross-section look when lifted!)
  group.add(makeRect(-38, -26, 8.6, 8.76, 19.5, 20.5, mats.roofCutRim));
  group.add(makeRect(-38, -26, 8.6, 8.76, -14.55, -13.45, mats.roofCutRim));
  group.add(makeRect(-26.5, -25.5, 8.6, 8.76, -14, 20, mats.roofCutRim));

  // Lower Tunnels East wall (opening into Mid at z: -9..-2.2)
  group.add(
    makeWallWithOpening(
      "z",
      -10,
      1.05,
      -14,
      12,
      -9.0,
      -2.2,
      0.5,
      1.0,
      4.9,
      6.8,
      mats.wallOchre,
      mats.wallTrim,
      true
    )
  );
  group.add(makeRect(-10.55, -9.45, 6.8, 6.96, -10.5, 11.5, mats.roofCutRim));
  // Lower Tunnels interior stone arch ribs
  for (const rz of [-4.0, 3.2]) {
    group.add(makeRect(-17.8, -10.2, 6.0, 6.65, rz - 0.35, rz + 0.35, mats.wallPlinth));
  }
  // Wall separating Tunnel Stairs from Lower Tunnels lintel
  group.add(makeRect(-18.4, -17.6, 5.2, 8.6, 4, 11, mats.wallTunnel));

  // Warm interior tunnel & CT underpass lanterns
  lanternPositions.push(
    [-31.8, 7.6, -6.5],
    [-31.8, 7.6, 11.5],
    [-22.0, 6.8, 7.5],
    [-14.2, 5.8, -3.5],
    [-14.2, 5.8, 5.5],
    [13.0, 3.25, -20.5]
  );

  // =========================================================================
  // 4. INTERIOR SOLID BUILDING BLOCKS (authentic Dust2 street canyons!)
  // =========================================================================

  // --- BLOCK A: Big Central East Apartment Block (between Catwalk/Short & A Long) ---
  group.add(
    makeBuilding(16, 30, Y_BASE, 13.4, -16, 12, mats, {
      tone: "cream",
      roof: "sand",
      parapet: 0.95,
      crenellated: true,
      plinthY: 0.8,
      windows: ["e", "s"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["e", "s"],
      tier: { dx: -1.2, dz: -3.0, w: 6.5, d: 8.5, h: 3.4, dome: true },
    })
  );
  // Wing right behind Catwalk (x: 8..16, z: -10..12)
  group.add(
    makeBuilding(8, 16, Y_BASE, 10.6, -10, 12, mats, {
      tone: "ochre",
      roof: "terra",
      parapet: 0.8,
      windows: ["w"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["w"],
      dome: true,
      domeRadius: 2.2,
      domeOffset: [0, 3.5],
      domeCream: false,
    })
  );
  // Balconies & awnings hanging over A Long & Catwalk
  const longBalcony = makeBalcony(mats, 4.4, 1.5, true);
  longBalcony.rotation.y = Math.PI * 0.5;
  longBalcony.position.set(30, 8.6, -4);
  group.add(longBalcony);

  const longAwning = makeAwning(mats, 4.8, 2.1, "orange");
  longAwning.rotation.y = Math.PI * 0.5;
  longAwning.position.set(30, 6.4, 5.5);
  group.add(longAwning);

  const catAwning = makeAwning(mats, 4.4, 1.7, "teal");
  catAwning.rotation.y = -Math.PI * 0.5;
  catAwning.position.set(8, 7.6, -1.5);
  group.add(catAwning);

  // --- BLOCK B: SE Connector Block (between Top Mid, Catwalk, Outside Long & Long Doors) ---
  group.add(
    makeBuilding(8, 29, Y_BASE, 10.2, 12, 20, mats, {
      tone: "terra",
      roof: "sand",
      parapet: 0.85,
      windows: ["n", "e"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["w", "e"],
      dome: true,
      domeRadius: 2.3,
      domeOffset: [-3.5, 0],
    })
  );
  group.add(
    makeBuilding(11, 20, Y_BASE, 9.6, 20, 32, mats, {
      tone: "ochre",
      roof: "sand",
      parapet: 0.75,
      windows: ["w", "s"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["s"],
    })
  );
  const outsideLongAwning = makeAwning(mats, 4.2, 1.8, "cream");
  outsideLongAwning.position.set(15.5, 6.8, 32);
  group.add(outsideLongAwning);

  // --- BLOCK C: Slender Suicide East Divider Tower (between Suicide & T-East) ---
  group.add(
    makeBuilding(-1.5, 4, Y_BASE, 10.4, 22, 34, mats, {
      tone: "cream",
      roof: "terra",
      parapet: 0.75,
      crenellated: true,
      windows: ["n", "e"],
    })
  );

  // --- BLOCK D: SW Divider Block (between Outside Tunnels & Suicide/Top Mid) ---
  group.add(
    makeBuilding(-18, -6.5, Y_BASE, 10.2, 22, 34, mats, {
      tone: "ochre",
      roof: "sand",
      parapet: 0.8,
      windows: ["n", "w", "s"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["w", "n"],
      dome: true,
      domeRadius: 2.1,
      domeOffset: [0, 0],
      domeCream: true,
    })
  );

  // --- BLOCK E: South-of-Stairs Block (between Tunnel Stairs, Outside Tunnels & Top Mid) ---
  group.add(
    makeBuilding(-26, -12, Y_BASE, 10.8, 11, 22, mats, {
      tone: "cream",
      roof: "sand",
      parapet: 0.85,
      windows: ["e", "s"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["e"],
    })
  );
  // Small bridge block connecting Block E cleanly to Mid wall at x:-12..-10, z:11..12.2
  group.add(makeRect(-12, -10, Y_BASE, 10.8, 11, 12.2, mats.wallCream));

  // --- BLOCK F: Central West Bastion (between Upper Tunnels & Lower Tunnels) ---
  group.add(
    makeBuilding(-26, -18, Y_BASE, 12.6, -14, 4, mats, {
      tone: "terra",
      roof: "terra",
      parapet: 0.9,
      crenellated: true,
      plinthY: 2.4,
      windows: ["e", "n"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["n"],
      dome: true,
      domeRadius: 2.4,
      domeOffset: [0, -2.5],
      domeCream: false,
    })
  );
  const bClosetAwning = makeAwning(mats, 4.0, 1.8, "cream");
  bClosetAwning.rotation.y = Math.PI;
  bClosetAwning.position.set(-22.2, 6.8, -14);
  group.add(bClosetAwning);

  // --- BLOCK G: North Wall of Lower Tunnels (separating Lower Tunnels from CT Mid) ---
  group.add(
    makeBuilding(-18.6, -10, Y_BASE, 9.6, -14.2, -10, mats, {
      tone: "ochre",
      roof: "sand",
      parapet: 0.7,
      windows: ["n"],
    })
  );
  const ctMidAwning = makeAwning(mats, 4.0, 1.7, "orange");
  ctMidAwning.rotation.y = Math.PI;
  ctMidAwning.position.set(-14.2, 5.4, -14.2);
  group.add(ctMidAwning);

  // --- BLOCK H: Small block filling gap north of A Short landing & west of A Site ---
  group.add(
    makeBuilding(10, 16, Y_BASE, 14.2, -41, -32, mats, {
      tone: "cream",
      roof: "sand",
      parapet: 0.9,
      windows: ["e"],
      dome: true,
      domeRadius: 2.1,
      domeOffset: [0, -0.5],
    })
  );

  // =========================================================================
  // 5. OUTER PERIMETER KASBAH ARCHITECTURE (tall dramatic north, sculpted south)
  // =========================================================================

  // --- NORTH SKYLINE: A Site Iconic Moroccan Hotel / Kasbah Facade ---
  group.add(
    makeBuilding(15, 29, Y_BASE, 16.5, -47, -41, mats, {
      tone: "cream",
      roof: "sand",
      parapet: 1.1,
      crenellated: true,
      plinthY: 4.5,
      windows: ["s"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["s"],
      tier: { dx: -2, dz: 0, w: 6, d: 4.5, h: 4.2, dome: true },
    })
  );
  group.add(
    makeBuilding(29, 44.5, Y_BASE, 14.8, -47, -41, mats, {
      tone: "ochre",
      roof: "terra",
      parapet: 1.0,
      plinthY: 4.5,
      windows: ["s"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["s"],
      dome: true,
      domeRadius: 2.5,
      domeOffset: [2.5, 0],
    })
  );
  const aHotelBalcony = makeBalcony(mats, 5.2, 1.5, true);
  aHotelBalcony.position.set(22, 10.6, -41);
  group.add(aHotelBalcony);
  const aHotelAwning = makeAwning(mats, 4.8, 2.0, "teal");
  aHotelAwning.position.set(35, 8.8, -41);
  group.add(aHotelAwning);

  // --- NORTH SKYLINE: CT Mid Triple-Arch Backdrop ---
  group.add(
    makeBuilding(-19, 10.2, Y_BASE, 15.6, -42.5, -35, mats, {
      tone: "terra",
      roof: "sand",
      parapet: 1.0,
      crenellated: true,
      windows: ["s"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["s"],
      dome: true,
      domeRadius: 3.1,
      domeOffset: [-4, 0],
      domeCream: true,
    })
  );
  // Decorative recessed blind arches along CT Mid north wall (iconic view through Mid Doors!)
  for (const ax of [-11, -4.5, 2]) {
    const archPanel = makeBox(3.4, 5.4, 0.35, mats.wallPlinth, ax, 3.6, -34.95, { cast: false });
    group.add(archPanel);
    const archInner = makeBox(2.4, 4.4, 0.18, mats.wallOchre, ax, 3.4, -34.82, { cast: false });
    group.add(archInner);
  }
  const ctBackBalcony = makeBalcony(mats, 4.8, 1.4, false);
  ctBackBalcony.position.set(-4.5, 9.8, -35);
  group.add(ctBackBalcony);

  // --- NORTH SKYLINE: B Site Fortress & Watchtower ---
  group.add(
    makeBuilding(-46, -19, Y_BASE, 15.2, -47, -41, mats, {
      tone: "cream",
      roof: "terra",
      parapet: 1.05,
      crenellated: true,
      plinthY: 2.5,
      windows: ["s"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["s"],
      tier: { dx: -7.5, dz: 0, w: 6.2, d: 4.8, h: 4.6, dome: true },
    })
  );
  const bNorthAwning = makeAwning(mats, 4.6, 2.0, "orange");
  bNorthAwning.position.set(-29, 8.6, -41);
  group.add(bNorthAwning);

  // --- WEST PERIMETER: Behind B Site, Upper Tunnels & Outside Tunnels ---
  group.add(
    makeBuilding(-47.5, -42, Y_BASE, 13.8, -42, -12, mats, {
      tone: "ochre",
      roof: "sand",
      parapet: 0.9,
      windows: ["e"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["e"],
      dome: true,
      domeRadius: 2.1,
      domeOffset: [0, -8],
    })
  );
  group.add(
    makeBuilding(-43.5, -38, Y_BASE, 11.4, -14, 21, mats, {
      tone: "cream",
      roof: "sand",
      parapet: 0.8,
      vigaCollector: vigaMatrices,
      vigaFaces: ["w"],
    })
  );
  // Subtle lower wall behind Outside Tunnels west (keeps isometric view open!)
  group.add(makeRect(-43.2, -38, Y_BASE, 8.8, 21, 42, mats.wallTerra, { tile: 8 }));
  group.add(makeRect(-43.35, -37.85, 8.8, 9.1, 21, 42, mats.wallTrim));

  // --- EAST PERIMETER: Sculpted A Long & Pit Street Wall (readable from isometric SE!) ---
  // North half behind A Site & A Ramp (taller framing!)
  group.add(
    makeBuilding(43, 47.8, Y_BASE, 12.6, -42, -12, mats, {
      tone: "cream",
      roof: "sand",
      parapet: 0.85,
      crenellated: true,
      windows: ["w"],
      vigaCollector: vigaMatrices,
      vigaFaces: ["w"],
    })
  );
  // Mid A Long wall behind A Car (medium sculpted height so A Long shines!)
  group.add(
    makeBuilding(43, 46.8, Y_BASE, 8.2, -12, 16, mats, {
      tone: "ochre",
      roof: "terra",
      parapet: 0.65,
      windows: ["w"],
    })
  );
  // Lower stepped street wall along Pit & Long Corner (so Pit is visible from overview!)
  group.add(makeRect(43, 45.6, Y_BASE, 5.4, 16, 40.2, mats.wallTerra, { tile: 7 }));
  group.add(makeRect(42.85, 45.75, 5.4, 5.68, 16, 40.2, mats.wallTrim));
  // Small corner buttress pilasters along Pit east wall
  for (const pz of [20, 27, 34]) {
    group.add(makeRect(42.5, 43.1, 0, 5.4, pz - 0.55, pz + 0.55, mats.wallPlinth));
  }

  // --- SOUTH PERIMETER: Sculpted backdrop behind T Spawn, Outside Long & Pit ---
  // South of Pit (low sandstone retaining wall with steps)
  group.add(makeRect(29, 45.6, Y_BASE, 5.0, 39, 41.2, mats.wallOchre, { tile: 7 }));
  group.add(makeRect(28.9, 45.7, 5.0, 5.25, 38.9, 41.3, mats.wallTrim));
  // South of Outside Long
  group.add(makeRect(6, 29.5, Y_BASE, 7.6, 40, 42.6, mats.wallCream, { tile: 7 }));
  group.add(makeRect(5.9, 29.6, 7.6, 7.88, 39.9, 42.7, mats.wallTrim));
  // South of T Spawn (lower sculpted kasbah parapet + iconic archway accent)
  group.add(makeRect(-16, 6.5, Y_BASE, 8.6, 42, 44.8, mats.wallOchre, { tile: 7 }));
  group.add(makeRect(-16.1, 6.6, 8.6, 8.9, 41.9, 44.9, mats.wallTrim));
  // Decorative low arched window niches on T Spawn south wall (facing north into T Spawn)
  for (const tx of [-9.5, -4, 1.5]) {
    const w = makeWindow(mats, 1.2, 1.6, true, tx === -4);
    w.rotation.y = Math.PI;
    w.position.set(tx, 6.9, 42);
    group.add(w);
  }
  // South of Outside Tunnels (low stepped village corner with compact tower)
  group.add(makeRect(-43.2, -16, Y_BASE, 8.2, 41.5, 44.4, mats.wallCream, { tile: 7 }));
  group.add(makeRect(-43.3, -15.9, 8.2, 8.48, 41.4, 44.5, mats.wallTrim));
  group.add(
    makeBuilding(-43.5, -36.5, Y_BASE, 11.6, 41.5, 46.8, mats, {
      tone: "terra",
      parapet: 0.75,
      dome: true,
      domeRadius: 1.9,
      domeCream: true,
    })
  );

  // =========================================================================
  // 6. REMOVABLE CUTAWAY ROOFS (Upper Tunnels, Lower Tunnels, Long Doors)
  // =========================================================================

  // Helper to build a flat roof slab with skylight cutout windows along Z
  const buildSkylightRoof = (
    x0: number,
    x1: number,
    y: number,
    z0: number,
    z1: number,
    skylights: Array<{ sx0: number; sx1: number; sz0: number; sz1: number }>,
    roofMat: THREE.Material,
    wallMat: THREE.Material,
    trimMat: THREE.Material,
    ironMat: THREE.Material
  ): THREE.Group => {
    const rg = new THREE.Group();
    const t = 0.34;
    // Slice along Z bands around skylights
    const sorted = [...skylights].sort((a, b) => a.sz0 - b.sz0);
    let curZ = z0;
    for (const sk of sorted) {
      if (sk.sz0 > curZ + 0.05) {
        rg.add(makeRect(x0, x1, y, y + t, curZ, sk.sz0, roofMat));
      }
      // Left & right strips beside skylight
      if (sk.sx0 > x0 + 0.05) rg.add(makeRect(x0, sk.sx0, y, y + t, sk.sz0, sk.sz1, roofMat));
      if (x1 > sk.sx1 + 0.05) rg.add(makeRect(sk.sx1, x1, y, y + t, sk.sz0, sk.sz1, roofMat));
      // Raised trim curb around skylight
      const cw = 0.24;
      rg.add(makeRect(sk.sx0 - cw, sk.sx1 + cw, y + t, y + t + 0.3, sk.sz0 - cw, sk.sz0, trimMat));
      rg.add(makeRect(sk.sx0 - cw, sk.sx1 + cw, y + t, y + t + 0.3, sk.sz1, sk.sz1 + cw, trimMat));
      rg.add(makeRect(sk.sx0 - cw, sk.sx0, y + t, y + t + 0.3, sk.sz0, sk.sz1, trimMat));
      rg.add(makeRect(sk.sx1, sk.sx1 + cw, y + t, y + t + 0.3, sk.sz0, sk.sz1, trimMat));
      // Thin iron skylight bars (lets golden sunbeams fall inside!)
      const bars = 3;
      for (let i = 1; i <= bars; i++) {
        const bz = sk.sz0 + ((sk.sz1 - sk.sz0) * i) / (bars + 1);
        rg.add(makeRect(sk.sx0, sk.sx1, y + t + 0.14, y + t + 0.24, bz - 0.05, bz + 0.05, ironMat));
      }
      curZ = sk.sz1;
    }
    if (z1 > curZ + 0.05) {
      rg.add(makeRect(x0, x1, y, y + t, curZ, z1, roofMat));
    }

    // Perimeter parapet walls on the roof assembly
    const pH = 0.72;
    const pT = 0.42;
    rg.add(makeRect(x0, x1, y + t, y + t + pH, z0, z0 + pT, wallMat));
    rg.add(makeRect(x0, x1, y + t, y + t + pH, z1 - pT, z1, wallMat));
    rg.add(makeRect(x0, x0 + pT, y + t, y + t + pH, z0 + pT, z1 - pT, wallMat));
    rg.add(makeRect(x1 - pT, x1, y + t, y + t + pH, z0 + pT, z1 - pT, wallMat));

    return rg;
  };

  // --- Upper Tunnels Roof ---
  const upperRoof = buildSkylightRoof(
    -38.1,
    -25.8,
    8.76,
    -14.2,
    20.2,
    [
      { sx0: -34.4, sx1: -29.6, sz0: -10.5, sz1: -6.5 },
      { sx0: -34.4, sx1: -29.6, sz0: -1.5, sz1: 1.4 },
      { sx0: -34.4, sx1: -29.6, sz0: 12.2, sz1: 16.0 },
    ],
    cutRoofSand,
    cutWallOchre,
    cutTrim,
    cutIron
  );
  // Decorative dome on Upper Tunnels roof
  const upperDome = makeDome(
    { ...mats, domeCream: cutDome, wallTrim: cutTrim, ironDark: cutIron },
    2.2,
    true
  );
  upperDome.position.set(-32, 9.1, 6.8);
  upperRoof.add(upperDome);
  group.add(upperRoof);
  cutaways.push({ object: upperRoof, baseY: 0, liftHeight: 11, materials: allCutMats });

  // --- Tunnel Stairs Roof ---
  const stairsRoof = buildSkylightRoof(
    -26.0,
    -17.8,
    8.76,
    3.9,
    11.1,
    [{ sx0: -23.6, sx1: -20.2, sz0: 6.0, sz1: 9.0 }],
    cutRoofTerra,
    cutWallCream,
    cutTrim,
    cutIron
  );
  group.add(stairsRoof);
  cutaways.push({ object: stairsRoof, baseY: 0, liftHeight: 10.5, materials: allCutMats });

  // --- Lower Tunnels Roof ---
  const lowerRoof = buildSkylightRoof(
    -18.1,
    -9.8,
    6.96,
    -10.2,
    11.2,
    [
      { sx0: -15.6, sx1: -12.4, sz0: -6.8, sz1: -3.2 },
      { sx0: -15.6, sx1: -12.4, sz0: 3.4, sz1: 7.0 },
    ],
    cutRoofSand,
    cutWallCream,
    cutTrim,
    cutIron
  );
  group.add(lowerRoof);
  cutaways.push({ object: lowerRoof, baseY: 0, liftHeight: 10, materials: allCutMats });

  // --- Long Doors House Roof ---
  const longRoof = buildSkylightRoof(
    20.0,
    29.3,
    7.86,
    20.0,
    32.3,
    [
      { sx0: 22.4, sx1: 26.8, sz0: 22.0, sz1: 25.0 },
      { sx0: 22.4, sx1: 26.8, sz0: 27.2, sz1: 30.0 },
    ],
    cutRoofTerra,
    cutWallOchre,
    cutTrim,
    cutIron
  );
  group.add(longRoof);
  cutaways.push({ object: longRoof, baseY: 0, liftHeight: 9.5, materials: allCutMats });

  // =========================================================================
  // 7. ICONIC COUNTER-STRIKE 2 SPRAY DECALS ("A", "B", "GOOSE", ARROWS)
  // =========================================================================
  // A Site ground stencil
  group.add(makeDecal(6.6, 6.6, mats.decalA, 27.2, 4.9, -32.8, -Math.PI * 0.5, 0));
  // A Site wall stencil & GOOSE graffiti
  group.add(makeDecal(3.8, 3.8, mats.decalA, 27.0, 7.6, -40.86, 0, 0));
  group.add(makeDecal(4.4, 2.2, mats.decalGoose, 34.8, 7.2, -40.86, 0, 0));

  // B Site ground stencil
  group.add(makeDecal(6.6, 6.6, mats.decalB, -31.8, 2.82, -30.4, -Math.PI * 0.5, 0));
  // B Site wall stencil
  group.add(makeDecal(3.8, 3.8, mats.decalB, -31.2, 6.0, -40.86, 0, 0));

  // T Spawn iconic directional arrows ("← B" and "A →")
  group.add(makeDecal(3.4, 1.7, mats.decalArrowB, -10.5, 7.2, 34.12, 0, 0));
  group.add(makeDecal(3.4, 1.7, mats.decalArrowA, 2.2, 7.2, 34.12, 0, 0));
  // Outside Tunnels arrow pointing into B Tunnels (squarely on east pier)
  group.add(makeDecal(2.35, 1.18, mats.decalArrowB, -27.4, 5.8, 20.58, 0, 0));
  // Outside Long arrow pointing to A Long Doors
  group.add(makeDecal(3.0, 1.5, mats.decalArrowA, 16.0, 5.6, 32.12, 0, 0));
  // CT Spawn & CT Mid wall arrows
  group.add(makeDecal(3.0, 1.5, mats.decalArrowA, 21.2, 2.5, -24.72, 0, 0));
  group.add(makeDecal(2.8, 1.4, mats.decalArrowB, 13.0, 2.3, -24.72, 0, 0));
  group.add(makeDecal(3.0, 1.5, mats.decalArrowB, -14.8, 3.4, -34.78, 0, 0));

  return { group, cutaways, vigaMatrices, lanternPositions };
}
