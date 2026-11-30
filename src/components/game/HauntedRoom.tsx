import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import FpsControls from "./fpsControls";
import { CHEST_RADIUS, loot } from "../../game/room1/loot";
import Loot from "./room1/Loot";
import { pushOut } from "../../game/room1/combat";
import { room1 } from "../../game/room1/store";
import Atmosphere from "./room1/Atmosphere";
import Encounter from "./room1/Encounter";
import { BOUNDS, SPAWN } from "./room1/layout";
import RoomProps from "./room1/RoomProps";
import RoomShell from "./room1/RoomShell";
import { usePointerLocked, useRoom1 } from "./room1/Room1Hud";

const floorAt = () => 0;

export function Flashlight({ enabled }: { enabled: boolean }) {
  const camera = useThree((s) => s.camera);
  const light = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!light.current) return;
    light.current.position.copy(camera.position);
    camera.getWorldDirection(direction);
    target.position.copy(camera.position).addScaledVector(direction, 12);
    target.updateMatrixWorld();
  });
  return (
    <>
      <primitive object={target} />
      <spotLight
        ref={light}
        target={target}
        color="#fff3db"
        intensity={enabled ? 70 : 0}
        distance={28}
        angle={0.57}
        penumbra={0.45}
        decay={1.4}
      />
    </>
  );
}

function Candle({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.05, 0.06, 0.28, 8]} />
        <meshStandardMaterial color="#d8cdb8" />
      </mesh>
      <pointLight
        position={[0, 0.36, 0]}
        color="#ff9a3c"
        intensity={1.6}
        distance={3}
        decay={1.7}
      />
      <mesh position={[0, 0.36, 0]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshBasicMaterial color="#ffd27a" toneMapped={false} />
      </mesh>
    </group>
  );
}

function FirstFrames({ onDrawn }: { onDrawn: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    if (frames.current < 0) return;
    if (++frames.current >= 6) {
      frames.current = -1;
      onDrawn();
    }
  });
  return null;
}

export default function HauntedRoom({
  active,
  flashlight,
  onReady,
  onEnterRoom2,
  onDoorShown,
}: {
  active: boolean;
  flashlight: boolean;
  onReady: () => void;
  onEnterRoom2: () => void;
  onDoorShown: () => void;
}) {
  const { status, run } = useRoom1();
  const locked = usePointerLocked();
  const [drawn, setDrawn] = useState(false);
  const clownAt = useRef<THREE.Vector3 | null>(null);
  const over = status === "gameover";
  const { panel } = useSyncExternalStore(loot.subscribe, loot.get);
  const walking = active && !over && !panel;
  const lastClown = useRef<THREE.Vector3 | null>(null);
  const chestAt = useRef<[number, number] | null>(null);

  useEffect(() => () => room1.reset(), []);

  useEffect(() => {
    if (over) document.exitPointerLock?.();
  }, [over]);

  useEffect(() => {
    if (!walking) return;
    const id = window.setTimeout(() => {
      if (document.pointerLockElement)
        document.dispatchEvent(new Event("pointerlockchange"));
    }, 60);
    return () => window.clearTimeout(id);
  }, [walking, run]);

  const keepOffClown = (position: THREE.Vector3) => {
    const chest = chestAt.current;
    if (chest) {
      const out = pushOut(
        position.x,
        position.z,
        chest[0],
        chest[1],
        CHEST_RADIUS,
      );
      position.x = out.x;
      position.z = out.z;
    }
    const clown = clownAt.current;
    if (!clown) return;
    (lastClown.current ??= new THREE.Vector3()).copy(clown);
    const next = pushOut(position.x, position.z, clown.x, clown.z);
    position.x = next.x;
    position.z = next.z;
  };

  return (
    <>
      <Atmosphere />
      <RoomShell />
      <Suspense fallback={null}>
        <RoomProps />
        {status !== "loading" && !drawn && (
          <FirstFrames
            onDrawn={() => {
              setDrawn(true);
              onReady();
            }}
          />
        )}
      </Suspense>
      <Candle position={[-4.7, 0, -3.5]} />
      <Candle position={[4.8, 0, -1.9]} />
      <Candle position={[3.2, 0, 4.7]} />
      <Candle position={[-4.4, 0, 3]} />
      <Flashlight enabled={flashlight} />
      <group key={run}>
        <Encounter
          active={active}
          locked={locked}
          warm={!drawn}
          status={status}
          clownAt={clownAt}
        />
        <Loot
          won={status === "victory"}
          active={walking}
          panel={panel}
          clownAt={lastClown}
          chestAt={chestAt}
          onEnterRoom2={onEnterRoom2}
          onDoorShown={onDoorShown}
        />
        <FpsControls
          active={walking}
          bounds={BOUNDS}
          floorAt={floorAt}
          spawn={SPAWN}
          onFrame={keepOffClown}
        />
      </group>
    </>
  );
}
