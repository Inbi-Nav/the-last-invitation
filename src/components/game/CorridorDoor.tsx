import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import styles from "./DoorPrompt.module.css";
import { HALL_DOOR_MODEL, LEAF, hallDoor } from "../shared/hallDoor";

const DOOR_Z = -41.8;
const OPEN_ANGLE = THREE.MathUtils.degToRad(100);
const PROMPT_DIST = 4.0;
const MODEL_SCALE = 4.75;
const MODEL_DEPTH = 3.1;
const DOOR_FORWARD = new THREE.Vector3(0, 0, -1);

const scale: [number, number, number] = [MODEL_SCALE, MODEL_SCALE, MODEL_DEPTH];

function CorridorDoorModel({
  hingeRef,
}: {
  hingeRef: RefObject<THREE.Group | null>;
}) {
  const { scene } = useGLTF(HALL_DOOR_MODEL);
  const door = useMemo(() => hallDoor(scene), [scene]);

  return (
    <>
      <group scale={scale}>
        <mesh
          geometry={door.frame}
          material={door.material}
          castShadow
          receiveShadow
        />
      </group>

      <group ref={hingeRef} position={[LEAF.right * MODEL_SCALE, 0, 0]}>
        <group scale={scale}>
          <mesh
            geometry={door.leaf}
            material={door.material}
            position={[-LEAF.right, 0, 0]}
            castShadow
            receiveShadow
          />
        </group>
      </group>
    </>
  );
}

interface CorridorDoorProps {
  active: boolean;
  onThrough: () => void;
}

export default function CorridorDoor({ active, onThrough }: CorridorDoorProps) {
  const camera = useThree((s) => s.camera);
  const [near, setNear] = useState(false);
  const [opening, setOpening] = useState(false);

  const doorPos = useRef(new THREE.Vector3(0, 1.4, -41.8));
  const camDir = useRef(new THREE.Vector3());

  const nearRef = useRef(false);
  const triggered = useRef(false);

  const swing = useRef(0);
  const hingeRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    const dist = camera.position.distanceTo(doorPos.current);
    camera.getWorldDirection(camDir.current);
    const facing = camDir.current.dot(DOOR_FORWARD) > 0.3;
    const isNear = dist <= PROMPT_DIST && facing;
    nearRef.current = isNear;
    setNear(isNear);

    if (!hingeRef.current) return;
    swing.current = THREE.MathUtils.damp(
      swing.current,
      opening ? OPEN_ANGLE : 0,
      4,
      dt,
    );
    hingeRef.current.rotation.y = swing.current;
  });

  useEffect(() => {
    if (!opening) return;
    const id = window.setTimeout(() => onThrough(), 900);
    return () => window.clearTimeout(id);
  }, [opening, onThrough]);

  useEffect(() => {
    if (!active) {
      triggered.current = false;
      return;
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (
        e.code === "KeyE" &&
        !e.repeat &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        if (nearRef.current && !triggered.current) {
          triggered.current = true;
          setOpening(true);
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [active]);

  return (
    <>
      <group position={[0, 0, DOOR_Z]} rotation={[0, 0, 0]}>
        <Suspense
          fallback={
            <mesh position={[0, 1.4, 0]}>
              <boxGeometry args={[1.4, 2.8, 0.12]} />
              <meshStandardMaterial color="#2a1810" />
            </mesh>
          }
        >
          <CorridorDoorModel hingeRef={hingeRef} />
        </Suspense>
      </group>

      <pointLight
        position={[0, 2, -42.3]}
        color="#ffb347"
        intensity={2.5}
        distance={8}
      />

      <pointLight
        position={[0, 0.5, -42.3]}
        color="#ff8c00"
        intensity={1}
        distance={5}
      />

      {near && (
        <Html fullscreen style={{ pointerEvents: "none" }}>
          <div className={styles.doorPrompt}>
            <span className={styles.doorSymbol}>✦</span>
            <span className={styles.doorStatus}>THE BALLROOM AWAITS</span>
            <span className={styles.doorAction}>PRESS E TO ENTER</span>
            <span className={styles.doorSymbol}>✦</span>
          </div>
        </Html>
      )}
    </>
  );
}
