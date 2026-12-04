import * as THREE from "three";
import { splitCached, type MeshPiece } from "../../utils/splitMesh";

const BASE = import.meta.env.BASE_URL;

export const OBSTACLES_MODEL = `${BASE}props/escape-obstacles.glb`;
export const PUZZLE_MODEL = `${BASE}props/puzzle-props.glb`;
export const CAR_MODEL = `${BASE}props/car-parts.glb`;

export type ObstacleKind =
  | "barricade"
  | "crates"
  | "junk"
  | "barrel"
  | "turnstile"
  | "spikes"
  | "sign"
  | "arch";

const OBSTACLE_ORDER: ObstacleKind[] = [
  "barricade", "crates", "junk", "barrel", "turnstile", "spikes", "sign", "arch",
];
const PUZZLE_PIECE = { specialKey: 0, casket: 6 } as const;

export interface Prop {
  geometry: THREE.BufferGeometry;
  size: THREE.Vector3;
  material: THREE.MeshStandardMaterial;
}

const built = new WeakMap<THREE.BufferGeometry, Prop>();
const materials = new WeakMap<THREE.Material, THREE.MeshStandardMaterial>();

function litMaterial(source: THREE.Material) {
  let material = materials.get(source);
  if (!material) {
    material = (source as THREE.MeshStandardMaterial).clone();
    material.metalnessMap = null;
    material.metalness = 0.2;
    material.roughness = 0.72;
    material.side = THREE.DoubleSide;
    material.emissive = new THREE.Color("#ffffff");
    material.emissiveMap = material.map;
    material.emissiveIntensity = 0.16;
    materials.set(source, material);
  }
  return material;
}

export function standUp(piece: MeshPiece, tilt?: THREE.Matrix4): Prop {
  let prop = built.get(piece.geometry);
  if (!prop) {
    const geometry = piece.geometry.clone();
    geometry.rotateX(Math.PI / 2);
    if (tilt) geometry.applyMatrix4(tilt);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    const centre = box.getCenter(new THREE.Vector3());
    geometry.translate(-centre.x, -box.min.y, -centre.z);
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    prop = {
      geometry,
      size: geometry.boundingBox!.getSize(new THREE.Vector3()),
      material: litMaterial(piece.material),
    };
    built.set(piece.geometry, prop);
  }
  return prop;
}

export function obstacleProps(scene: THREE.Object3D): Record<ObstacleKind, Prop> {
  const pieces = splitCached(OBSTACLES_MODEL, scene, OBSTACLE_ORDER.length, -0.45);
  if (pieces.length < OBSTACLE_ORDER.length) throw new Error("obstacle pieces missing");
  return Object.fromEntries(
    OBSTACLE_ORDER.map((kind, i) => [kind, standUp(pieces[i])]),
  ) as Record<ObstacleKind, Prop>;
}

export function puzzlePiece(scene: THREE.Object3D, name: keyof typeof PUZZLE_PIECE) {
  const pieces = splitCached(PUZZLE_MODEL, scene, 10, -0.5);
  const piece = pieces[PUZZLE_PIECE[name]];
  if (!piece) throw new Error(`${name} piece missing`);
  return piece;
}

const CAR_TILT = new THREE.Matrix4().set(
  0.9806, -0.1934, 0.0331, 0,
  0.1906, 0.9789, 0.0744, 0,
  -0.0468, -0.0667, 0.9967, 0,
  0, 0, 0, 1,
);

export function carProp(scene: THREE.Object3D): Prop {
  const pieces = splitCached(CAR_MODEL, scene, 8, -0.6);
  const whole = pieces.reduce((best, p) =>
    p.geometry.getIndex()!.count > best.geometry.getIndex()!.count ? p : best,
  );
  return standUp(whole, CAR_TILT);
}

export function cutLid(prop: Prop, at: number) {
  const source = prop.geometry;
  const position = source.getAttribute("position");
  const index = source.getIndex()!;
  const seam = prop.size.y * at;
  const base: number[] = [];
  const lid: number[] = [];
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t), b = index.getX(t + 1), c = index.getX(t + 2);
    const y = (position.getY(a) + position.getY(b) + position.getY(c)) / 3;
    (y > seam ? lid : base).push(a, b, c);
  }
  const part = (indices: number[]) => {
    const geometry = new THREE.BufferGeometry();
    for (const name of Object.keys(source.attributes))
      geometry.setAttribute(name, source.getAttribute(name));
    geometry.setIndex(indices);
    return geometry;
  };
  return { base: part(base), lid: part(lid), seam };
}
