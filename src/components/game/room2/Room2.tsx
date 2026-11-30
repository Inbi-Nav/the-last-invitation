import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { sound } from "../../../audio/SoundEngine";
import { newSim } from "../../../game/room2/sim";
import { room2 } from "../../../game/room2/store";
import { heading, spot } from "../../../game/room2/track";
import AssetBoundary from "../../shared/AssetBoundary";
import {
  CAR_MODEL,
  OBSTACLES_MODEL,
  carProp,
  obstacleProps,
} from "../../shared/props";
import { Flashlight } from "../HauntedRoom";
import { ARENA_MODEL, Arena, ArenaDressing, PlainArena } from "./Arena";
import Driving from "./Driving";
import Finale from "./Finale";
import { GHOSTS_MODEL, useGhostPieces } from "./models";
import { useRoom2 } from "./Room2Hud";

export function preloadRoom2() {
  [ARENA_MODEL, CAR_MODEL, OBSTACLES_MODEL, GHOSTS_MODEL].forEach((url) =>
    useGLTF.preload(url),
  );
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
  useMemo(() => {
    carProp(car);
    obstacleProps(obstacles);
  }, [car, obstacles]);
  return <FirstFrames onDrawn={onDrawn} />;
}

function Chase({
  active,
  headlights,
}: {
  active: boolean;
  headlights: boolean;
}) {
  const { status } = useRoom2();
  const sim = useMemo(newSim, []);
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    const eye = spot(sim.car.angle - 0.6, sim.car.r);
    const at = spot(sim.car.angle, sim.car.r);
    const ahead = heading(sim.car.angle, 0);
    camera.position.set(eye.x, 3.5, eye.z);
    camera.lookAt(at.x + ahead.x * 4, 0.8, at.z + ahead.z * 4);
  }, [camera, sim]);

  return (
    <>
      <Driving
        sim={sim}
        active={active}
        status={status}
        headlights={headlights}
      />
      <Finale sim={sim} active={active} status={status} />
    </>
  );
}

export default function Room2({
  active,
  flashlight,
  onReady,
}: {
  active: boolean;
  flashlight: boolean;
  onReady: () => void;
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
      <Flashlight enabled={flashlight && status === "onfoot"} />
      <group key={run}>
        <Chase
          active={active && status !== "loading"}
          headlights={flashlight}
        />
      </group>
    </>
  );
}
