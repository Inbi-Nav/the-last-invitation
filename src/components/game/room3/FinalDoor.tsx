import { Suspense, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { sound } from "../../../audio/SoundEngine";
import { EXIT_DOOR } from "../../../game/room3/layout";
import { room3, type Room3Status } from "../../../game/room3/store";
import AssetBoundary from "../../shared/AssetBoundary";
import DoorWalk from "../DoorWalk";
import ExitDoor from "../room1/ExitDoor";
import MazeProp from "../../shared/MazeProp";
import { MysteriousKey } from "./World";

const LOCK: [number, number, number] = [EXIT_DOOR.x, 1.25, EXIT_DOOR.z + 0.42];
const FLY = 1.2;
const PUSH = 1.65;
const TURN = 2.4;
const DONE = 3;
const KEY_HALF = 0.25;
const FACE = LOCK[2] + 0.06;
const AIMED = new THREE.Vector3(LOCK[0], LOCK[1], FACE + KEY_HALF + 0.18);
const SEATED = new THREE.Vector3(LOCK[0], LOCK[1], FACE + KEY_HALF - 0.13);
const POINTED = new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(1, 0, 0),
  Math.PI / 2,
);
const SHAFT = new THREE.Vector3(0, 0, 1);

function Padlock({ status, solved }: { status: Room3Status; solved: boolean }) {
  const shackle = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const key = useRef<THREE.Group>(null);
  const camera = useThree((s) => s.camera);
  const time = useRef(0);
  const from = useRef(new THREE.Vector3());
  const pose = useRef(new THREE.Quaternion());
  const turned = useRef(false);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (shackle.current)
      shackle.current.rotation.z = THREE.MathUtils.damp(
        shackle.current.rotation.z,
        status === "opening" ? 0.9 : 0,
        6,
        dt,
      );
    if (root.current) {
      const y = status === "opening" ? 0.08 : LOCK[1];
      root.current.position.y = THREE.MathUtils.damp(
        root.current.position.y,
        y,
        5,
        dt,
      );
    }
    if (!key.current) return;
    key.current.visible = status === "inserting";
    if (status !== "inserting") {
      time.current = 0;
      turned.current = false;
      return;
    }
    if (time.current === 0) {
      camera
        .getWorldDirection(from.current)
        .multiplyScalar(0.7)
        .add(camera.position);
      from.current.y -= 0.2;
    }
    time.current += dt;
    const now = time.current;
    const fly = THREE.MathUtils.smoothstep(now, 0, FLY);
    const push = THREE.MathUtils.smoothstep(now, FLY, PUSH);
    const twist = THREE.MathUtils.smoothstep(now, PUSH + 0.1, TURN);
    if (now < FLY) key.current.position.lerpVectors(from.current, AIMED, fly);
    else key.current.position.lerpVectors(AIMED, SEATED, push);
    pose.current
      .setFromAxisAngle(SHAFT, (Math.PI / 2) * (1 + twist))
      .multiply(POINTED);
    key.current.quaternion.identity().slerp(pose.current, fly);
    if (now >= TURN && !turned.current) {
      turned.current = true;
      sound.solved();
    }
    if (time.current >= DONE && room3.get().status === "inserting") {
      sound.doorCreak();
      room3.openDoor();
    }
  });

  return (
    <>
      <group ref={root} position={LOCK}>
        <mesh>
          <boxGeometry args={[0.32, 0.3, 0.12]} />
          <meshStandardMaterial
            color={solved ? "#e2b84e" : "#6d5a3a"}
            metalness={0.6}
            roughness={0.4}
            emissive={solved ? "#6a4400" : "#150c02"}
          />
        </mesh>
        <mesh position={[0, 0, 0.065]}>
          <circleGeometry args={[0.04, 16]} />
          <meshBasicMaterial color="#050203" />
        </mesh>
        <group ref={shackle} position={[0.1, 0.15, 0]}>
          <mesh position={[-0.1, 0.02, 0]}>
            <torusGeometry args={[0.1, 0.025, 8, 20, Math.PI]} />
            <meshStandardMaterial
              color="#9a9088"
              metalness={0.7}
              roughness={0.35}
            />
          </mesh>
        </group>
        {status !== "opening" && (
          <pointLight
            position={[0, 0.1, 0.5]}
            color={solved ? "#ffc85a" : "#ff3a4a"}
            intensity={3}
            distance={3}
          />
        )}
      </group>
      <group ref={key} visible={false}>
        <MysteriousKey />
      </group>
    </>
  );
}

const plainDoor = (
  <mesh position={[0, 1.4, 0]}>
    <boxGeometry args={[1.4, 2.8, 0.15]} />
    <meshStandardMaterial color="#3a2018" emissive="#1a0b2a" />
  </mesh>
);

export default function FinalDoor({
  status,
  lockSolved,
  onThrough,
}: {
  status: Room3Status;
  lockSolved: boolean;
  onThrough: () => void;
}) {
  const opening = status === "opening";
  const position: [number, number, number] = [EXIT_DOOR.x, 0, EXIT_DOOR.z];
  return (
    <>
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[EXIT_DOOR.x + side * 1.35, 0, EXIT_DOOR.z - 0.1]}
        >
          <mesh position={[0, 1.6, 0]}>
            <boxGeometry args={[0.55, 3.2, 0.7]} />
            <meshStandardMaterial color="#2c2230" roughness={0.9} />
          </mesh>
          <group position={[0, 1.7, 0.45]}>
            <MazeProp name="lantern" height={0.7} fallback={<group />} />
          </group>
          <pointLight
            position={[0, 2.1, 0.9]}
            color="#d95cff"
            intensity={5}
            distance={5}
          />
        </group>
      ))}
      <AssetBoundary
        label="final door"
        fallback={<group position={position}>{!opening && plainDoor}</group>}
      >
        <Suspense fallback={<group position={position}>{plainDoor}</group>}>
          <ExitDoor shown opening={opening} position={position} yaw={0} />
        </Suspense>
      </AssetBoundary>
      <Padlock status={status} solved={lockSolved} />
      {opening && <DoorWalk door={position} yaw={0} onDone={onThrough} />}
    </>
  );
}
