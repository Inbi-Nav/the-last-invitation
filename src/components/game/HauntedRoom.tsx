import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import FpsControls from "./fpsControls";
import { pushOut } from "../../game/room1/combat";
import { room1 } from "../../game/room1/store";
import Atmosphere from "./room1/Atmosphere";
import Encounter from "./room1/Encounter";
import { BOUNDS, SPAWN } from "./room1/layout";
import RoomProps from "./room1/RoomProps";
import RoomShell from "./room1/RoomShell";
import { usePointerLocked, useRoom1 } from "./room1/Room1Hud";

const floorAt = () => 0;

function Flashlight({ enabled }: { enabled: boolean }) {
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

function GhostFigure({ position }: { position: [number, number, number] }) {
  const body = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!body.current) return;
    const t = clock.elapsedTime;
    body.current.position.y = Math.sin(t * 0.8) * 0.08;
    const material = body.current.material as THREE.MeshStandardMaterial;
    material.opacity = 0.16 + Math.abs(Math.sin(t * 0.5)) * 0.14;
  });
  return (
    <group position={position}>
      <mesh ref={body}>
        <capsuleGeometry args={[0.26, 1.1, 4, 10]} />
        <meshStandardMaterial
          color="#cfd6ff"
          transparent
          opacity={0.22}
          emissive="#8899ff"
          emissiveIntensity={0.4}
        />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <sphereGeometry args={[0.22, 12, 12]} />
        <meshStandardMaterial
          color="#e8ecff"
          transparent
          opacity={0.28}
          emissive="#aabbff"
          emissiveIntensity={0.5}
        />
      </mesh>
    </group>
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
}: {
  active: boolean;
  flashlight: boolean;
  onReady: () => void;
}) {
  const { status, run } = useRoom1();
  const locked = usePointerLocked();
  const [drawn, setDrawn] = useState(false);
  const clownAt = useRef<THREE.Vector3 | null>(null);
  const over = status === "gameover";

  useEffect(() => () => room1.reset(), []);

  useEffect(() => {
    if (over) document.exitPointerLock?.();
  }, [over]);

  useEffect(() => {
    if (!active) return;
    const id = window.setTimeout(() => {
      if (document.pointerLockElement)
        document.dispatchEvent(new Event("pointerlockchange"));
    }, 60);
    return () => window.clearTimeout(id);
  }, [active, run]);

  const keepOffClown = (position: THREE.Vector3) => {
    const clown = clownAt.current;
    if (!clown) return;
    const next = pushOut(position.x, position.z, clown.x, clown.z);
    position.x = next.x;
    position.z = next.z;
  };

  return (
    <>
      <Atmosphere flashlight={flashlight} /> <RoomShell />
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
        <FpsControls
          active={active && !over}
          bounds={BOUNDS}
          floorAt={floorAt}
          spawn={SPAWN}
          onFrame={keepOffClown}
        />
      </group>
    </>
  );
}
