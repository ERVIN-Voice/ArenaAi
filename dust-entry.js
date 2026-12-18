import { buildDust2Map } from "./dust2/src/dust2/buildMap";
import { buildDust2Props } from "./dust2/src/dust2/buildProps";
import { createMaterialLibrary } from "./dust2/src/dust2/textures";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export function districtDust(scene) {
  const mats = createMaterialLibrary(),
    map = buildDust2Map(mats),
    root = map.group;
  root.add(buildDust2Props(mats, map.vigaMatrices, map.lanternPositions).group);
  root.updateMatrixWorld(true);
  const batches = new Map();
  root.traverse((m) => {
    if (
      !m.isMesh ||
      m.isInstancedMesh ||
      Array.isArray(m.material) ||
      m.material.transparent ||
      m.geometry.type !== "BoxGeometry"
    )
      return;
    if (!batches.has(m.material)) batches.set(m.material, []);
    batches.get(m.material).push(m);
  });
  for (const group of batches.values()) {
    if (group.length < 2) continue;
    const geometry = mergeGeometries(
      group.map((m) => m.geometry.clone().applyMatrix4(m.matrixWorld)),
    );
    if (!geometry) continue;
    const mesh = group[0].clone(false);
    mesh.geometry = geometry;
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.setScalar(1);
    for (const m of group) m.removeFromParent();
    root.add(mesh);
  }
  root.position.x = 5;
  scene.add(root);
}
