import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { sound } from "../../../audio/SoundEngine";
import { newSim } from "../../../game/room2/sim";
import { room2 } from "../../../game/room2/store";
import AssetBoundary from "../../shared/AssetBoundary";
import {
  CAR_MODEL,
  OBSTACLES_MODEL,
  carProp,
  obstacleProps,
} from "../../shared/props";
import { HALL_DOOR_MODEL, hallDoor } from "../../shared/hallDoor";
import { Flashlight } from "../HauntedRoom";
import { ARENA_MODEL, Arena, ArenaDressing, PlainArena } from "./Arena";
import Boarding from "./Boarding";
import Driving from "./Driving";
import Finale from "./Finale";
import { GHOSTS_MODEL, useGhostPieces } from "./models";
import { useRoom2 } from "./Room2Hud";

function VictoryGlow({ status }: { status: string }) {
  const camera = useThree((s) => s.camera);
  const light = useRef<THREE.PointLight>(null);
  const since = useRef<number | null>(null);
  useFrame(({ clock }) => {
    const l = light.current;
    if (!l) return;
    if (status !== "victory") {
      since.current = null;
      l.intensity = Math.max(0, l.intensity - 0.8);
      return;
    }
    since.current ??= clock.elapsedTime;
    const t = clock.elapsedTime - since.current;
    const swell =
      Math.min(1, t / 0.6) * Math.max(0, 1 - Math.max(0, t - 2.4) / 2.2);
    l.intensity = swell * (55 + Math.sin(t * 9) * 12);
    l.position.set(
      camera.position.x,
      camera.position.y + 2.6,
      camera.position.z,
    );
  });
  return (
    <pointLight
      ref={light}
      color="#efe4d2"
      intensity={0}
      distance={30}
      decay={1.6}
    />
  );
}

export function preloadRoom2() {
  [
    ARENA_MODEL,
    CAR_MODEL,
    OBSTACLES_MODEL,
    GHOSTS_MODEL,
    HALL_DOOR_MODEL,
  ].forEach((url) => useGLTF.preload(url));
}

function FirstFrames({ onDrawn }: { onDrawn: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    if (frames.current < 0) return;
    if (++frames.current >= 5) {
      frames.current = -1;
      onDrawn();
    }
  });
  return null;
}

function Prepared({ onDrawn }: { onDrawn: () => void }) {
  useGLTF(ARENA_MODEL);
  const car = useGLTF(CAR_MODEL).scene;
  const obstacles = useGLTF(OBSTACLES_MODEL).scene;
  useGhostPieces();
  const door = useGLTF(HALL_DOOR_MODEL).scene;
  useMemo(() => {
    carProp(car);
    obstacleProps(obstacles);
    hallDoor(door);
  }, [car, obstacles, door]);
  return <FirstFrames onDrawn={onDrawn} />;
}

function Chase({
  active,
  headlights,
  onEnterRoom3,
}: {
  active: boolean;
  headlights: boolean;
  onEnterRoom3: () => void;
}) {
  const { status } = useRoom2();
  const sim = useMemo(newSim, []);

  return (
    <>
      <VictoryGlow status={status} />
      <Driving
        sim={sim}
        active={active}
        status={status}
        headlights={headlights}
      />
      <Boarding sim={sim} active={active} status={status} />
      <Finale
        sim={sim}
        active={active}
        status={status}
        onEnterRoom3={onEnterRoom3}
      />
    </>
  );
}

export default function Room2({
  active,
  flashlight,
  onReady,
  onEnterRoom3,
}: {
  active: boolean;
  flashlight: boolean;
  onReady: () => void;
  onEnterRoom3: () => void;
}) {
  const { run, status } = useSyncExternalStore(room2.subscribe, room2.get);

  useEffect(
    () => () => {
      sound.engine(null);
      room2.reset();
    },
    [],
  );
  useEffect(() => {
    if (status === "gameover") document.exitPointerLock?.();
  }, [status]);

  const drawn = () => {
    room2.ready();
    onReady();
  };

  return (
    <>
      <ArenaDressing />
      <AssetBoundary label="arena" fallback={<PlainArena />}>
        <Suspense fallback={null}>
          <Arena />
        </Suspense>
      </AssetBoundary>
      <AssetBoundary
        label="room 2 models"
        fallback={<FirstFrames onDrawn={drawn} />}
      >
        <Suspense fallback={null}>
          <Prepared onDrawn={drawn} />
        </Suspense>
      </AssetBoundary>
      <Flashlight
        enabled={flashlight && (status === "onfoot" || status === "approach")}
      />
      <group key={run}>
        <Chase
          active={active && status !== "loading"}
          headlights={flashlight}
          onEnterRoom3={onEnterRoom3}
        />
      </group>
    </>
  );
}
