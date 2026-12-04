import * as THREE from "three";
import { useGLTF } from "@react-three/drei";

export const BALLROOM_MODEL =`${import.meta.env.BASE_URL}models/ball-room.glb`;export function ballroomScene(scene: THREE.Group): void {
  scene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

export function preloadBallroom(): void {
  useGLTF.preload(BALLROOM_MODEL);
}
