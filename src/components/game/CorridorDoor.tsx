import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { HALL_DOOR_MODEL, LEAF, hallDoor } from "../shared/hallDoor";
import { DOOR, canOpenDoor } from "./final-scene/rules";
import { scenePalette } from "./final-scene/palette";
import { openFinalDoorAudio } from "./final-scene/audio";
import { SceneButton } from "./final-scene/Button";
function DoorModel({
  hinge,
  onLoaded,
}: {
  hinge: React.RefObject<THREE.Group | null>;
  onLoaded?: () => void;
}) {
  const { scene } = useGLTF(HALL_DOOR_MODEL);
  const door = useMemo(() => hallDoor(scene), [scene]);
  useEffect(() => {
    onLoaded?.();
  }, [onLoaded]);
  return (
    <>
      <group scale={[4.75, 4.75, 3.1]}>
        <mesh geometry={door.frame} material={door.material} receiveShadow />
      </group>
      <group ref={hinge} position={[LEAF.right * 4.75, 0, 0]}>
        <group scale={[4.75, 4.75, 3.1]}>
          <mesh
            geometry={door.leaf}
            material={door.material}
            position={[-LEAF.right, 0, 0]}
            receiveShadow
          />
        </group>
      </group>
    </>
  );
}
export default function CorridorDoor({
  active,
  onThrough,
  onLoaded,
}: {
  active: boolean;
  onThrough: () => void;
  onLoaded?: () => void;
}) {
  const camera = useThree((s) => s.camera),
    hinge = useRef<THREE.Group>(null),
    light = useRef<THREE.PointLight>(null);
  const glow = useRef<THREE.Mesh>(null);
  const [near, setNear] = useState(false);
  const nearRef = useRef(false),
    opened = useRef(false),
    elapsed = useRef(0),
    done = useRef(false);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const p = scenePalette();
  const open = useCallback(() => {
    if (!nearRef.current || opened.current || !active) return;
    opened.current = true;
    setNear(false);
    openFinalDoorAudio();
  }, [active]);
  useFrame((_, delta) => {
    camera.getWorldDirection(dir);
    const isNear = canOpenDoor(camera.position, dir, active, opened.current);
    if (isNear !== nearRef.current) {
      nearRef.current = isNear;
      setNear(isNear);
    }
    if (!opened.current) return;
    if (glow.current) glow.current.visible = true;
    elapsed.current += Math.min(delta, 0.05);
    const u = Math.min(1, elapsed.current / 1.8),
      ease = u * u * (3 - 2 * u);
    if (hinge.current) hinge.current.rotation.y = -ease * Math.PI * 0.56;
    if (light.current) light.current.intensity = 60 * ease;
    if (elapsed.current >= DOOR.openSeconds && !done.current) {
      done.current = true;
      onThrough();
    }
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "KeyE" && !e.repeat) open();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const api = window.__game;
    if (api) api.openDoor = open;
  }, [open]);
  return (
    <>
      <group position={[0, 0, DOOR.z]} rotation={[0, 0, 0]}>
        <Suspense fallback={null}>
          <DoorModel hinge={hinge} {...(onLoaded ? { onLoaded } : {})} />
        </Suspense>
        <mesh ref={glow} visible={false} position={[0, 1.7, -0.52]}>
          <planeGeometry args={[1.05, 3.1]} />
          <meshBasicMaterial color={p.flame} toneMapped={false} />
        </mesh>
      </group>
      <pointLight
        ref={light}
        position={[0, 2, DOOR.z + 0.2]}
        color={p.flame}
        intensity={0.15}
        distance={12}
      />
      {near && active && (
        <Html fullscreen style={{ pointerEvents: "none" }}>
          <div className="scene-door-prompt">
            <p>THE LAST INVITATION</p>
            <span>
              <b className="scene-key">E</b> PRESS E TO OPEN
            </span>
          </div>
          <SceneButton
            className="scene-touch-action"
            style={{ pointerEvents: "auto" }}
            onClick={open}
          >
            Open door
          </SceneButton>
        </Html>
      )}
    </>
  );
}
