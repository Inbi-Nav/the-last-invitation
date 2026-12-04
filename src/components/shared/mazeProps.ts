import type * as THREE from "three";
import { splitCached } from "../../utils/splitMesh";
import { standUp, type Prop } from "./props";

export const MAZE_PROPS_MODEL =
  `${import.meta.env.BASE_URL}props/maze-props.glb`;
  
const ORDER = [
  "cabinet", "barricade", "chainDoor", "cage", "spikes", "pedestal", "mirror", "lantern",
] as const;
export type MazePropName = (typeof ORDER)[number];

export function mazeProps(scene: THREE.Object3D): Record<MazePropName, Prop> {
  const pieces = splitCached(MAZE_PROPS_MODEL, scene, ORDER.length, -0.65);
  if (pieces.length < ORDER.length) throw new Error("maze prop pieces missing");
  return Object.fromEntries(ORDER.map((name, i) => [name, standUp(pieces[i])])) as Record<MazePropName, Prop>;
}
