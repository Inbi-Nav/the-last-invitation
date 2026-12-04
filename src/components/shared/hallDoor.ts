import * as THREE from "three";
import { firstMesh } from "../../utils/splitMesh";
import { standUp } from "./props";

export const HALL_DOOR_MODEL =
  `${import.meta.env.BASE_URL}models/interior-stairs-doors-railings.glb`;
const SOURCE_BOX = new THREE.Box3(
  new THREE.Vector3(0.63, -0.31, -1.13),
  new THREE.Vector3(0.955, -0.15, -0.4975),
);

export const LEAF = { left: -0.096, right: 0.092, top: 0.482, back: -0.021 } as const;
const PANEL_FRONT = 0.021;
const HANDLE = { right: -0.03, bottom: 0.18, top: 0.32 } as const;

export interface HallDoor {
  frame: THREE.BufferGeometry;
  leaf: THREE.BufferGeometry;
  size: THREE.Vector3;
  material: THREE.MeshStandardMaterial;
}

function pick(
  source: THREE.BufferGeometry,
  keep: (x: number, y: number, z: number) => boolean,
) {
  const position = source.getAttribute("position");
  const index = source.getIndex()!;
  const chosen: number[] = [];
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    const x = (position.getX(a) + position.getX(b) + position.getX(c)) / 3;
    const y = (position.getY(a) + position.getY(b) + position.getY(c)) / 3;
    const z = (position.getZ(a) + position.getZ(b) + position.getZ(c)) / 3;
    if (keep(x, y, z)) chosen.push(a, b, c);
  }
  return chosen;
}

function compact(source: THREE.BufferGeometry, indices: number[]) {
  const remap = new Map<number, number>();
  const order: number[] = [];
  const next = indices.map((old) => {
    let fresh = remap.get(old);
    if (fresh === undefined) {
      fresh = order.length;
      remap.set(old, fresh);
      order.push(old);
    }
    return fresh;
  });
  const geometry = new THREE.BufferGeometry();
  for (const name of Object.keys(source.attributes)) {
    const attribute = source.getAttribute(name) as THREE.BufferAttribute;
    const values = new Float32Array(order.length * attribute.itemSize);
    order.forEach((old, i) => {
      for (let k = 0; k < attribute.itemSize; k++)
        values[i * attribute.itemSize + k] = attribute.getComponent(old, k);
    });
    geometry.setAttribute(name, new THREE.BufferAttribute(values, attribute.itemSize));
  }
  geometry.setIndex(next);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

const built = new WeakMap<THREE.Object3D, HallDoor>();

export function hallDoor(scene: THREE.Object3D): HallDoor {
  let door = built.get(scene);
  if (!door) {
    const mesh = firstMesh(scene);
    const point = new THREE.Vector3();
    const chosen = pick(mesh.geometry, (x, y, z) => SOURCE_BOX.containsPoint(point.set(x, y, z)));
    if (chosen.length === 0) throw new Error("door not found in model");
    const piece = compact(mesh.geometry, chosen);
    piece.computeBoundingBox();
    const centre = piece.boundingBox!.getCenter(new THREE.Vector3());
    piece.translate(-centre.x, -centre.y, -centre.z);
    const upright = standUp({
      geometry: piece,
      size: piece.boundingBox!.getSize(new THREE.Vector3()),
      material: (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.Material,
    });
    const inLeaf = (x: number, y: number, z: number) =>
      x > LEAF.left && x < LEAF.right && y < LEAF.top && z > LEAF.back &&
      (z < PANEL_FRONT || (x < HANDLE.right && y > HANDLE.bottom && y < HANDLE.top));
    door = {
      leaf: compact(upright.geometry, pick(upright.geometry, inLeaf)),
      frame: compact(upright.geometry, pick(upright.geometry, (x, y, z) => !inLeaf(x, y, z))),
      size: upright.size,
      material: upright.material,
    };
    built.set(scene, door);
  }
  return door;
}
