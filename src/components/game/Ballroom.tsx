import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { MutableRefObject } from "react";
import { GAME_FOV } from "../../game/prepareAsset";
import { useRelock } from "./shared3d";
import { Flashlight } from "./HauntedRoom";
import FpsControls from "./fpsControls";
import { BALLROOM_MODEL, ballroomScene } from "../shared/ballroomModel";
import type { StormState } from "../../utils/storm";
import BallroomAssembly from "./BallroomAssembly";
import styles from "./Ballroom.module.css";

const BALLROOM_BOUNDS = {
  minX: -10,
  maxX: 10,
  minZ: -14,
  maxZ: 14,
};

const BALLROOM_SPAWN = {
  x: 0,
  z: 12,
  lookAt: [0, 1.6, 0] as [number, number, number],
};

const floor = () => 0;

type CinematicState = "playing" | "welcome" | "fading" | "title";

interface BallroomProps {
  active: boolean;
  flashlight: boolean;
  onReady: () => void;
  onExit: () => void;
  storm: MutableRefObject<StormState>;
}

export default function Ballroom({
  active,
  flashlight,
  onReady,
  onExit,
  storm,
}: BallroomProps) {

  const camera = useThree((s) => s.camera);
  useRelock(active);

  const [cinematic, setCinematic] = useState<CinematicState>("playing");
  const cinematicRef = useRef<CinematicState>("playing");
  const triggered = useRef(false);
  const timers = useRef<number[]>([]);
  const centerPos = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    if ("fov" in camera) {
      (camera as THREE.PerspectiveCamera).fov = GAME_FOV;
      (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
    }
    onReady();
  }, [camera, onReady]);

  useEffect(() => {
    return () => timers.current.forEach((id) => window.clearTimeout(id));
  }, []);

  useFrame(() => {
    if (triggered.current || cinematicRef.current !== "playing") return;
    const dist = camera.position.distanceTo(centerPos.current);
    if (dist > 4) return;
    triggered.current = true;
    document.exitPointerLock?.();
    setCinematic("welcome");
    cinematicRef.current = "welcome";
    timers.current.push(
      window.setTimeout(() => {
        setCinematic("fading");
        cinematicRef.current = "fading";
      }, 3000),
      window.setTimeout(() => {
        setCinematic("title");
        cinematicRef.current = "title";
      }, 3800),
    );
  });

  const { scene } = useGLTF(BALLROOM_MODEL);

  const preparedScene = useMemo(() => {
    ballroomScene(scene);
    const box = new THREE.Box3().setFromObject(scene);
    scene.position.y = -box.min.y;
    return scene;
  }, [scene]);

  return (
    <>
      <color attach="background" args={["#0a0608"]} />
      <fog attach="fog" args={["#0a0608", 6, 40]} />
      <hemisphereLight args={["#3a2050", "#1a0810", 0.4]} />

      <pointLight position={[0, 4, 0]} color="#c8842a" intensity={3} distance={20} />

      <pointLight position={[-8, 3, -4]} color="#6a3080" intensity={2} distance={15} />
      <pointLight position={[8, 3, -4]} color="#6a3080" intensity={2} distance={15} />

      <Flashlight enabled={flashlight} />

      <primitive object={preparedScene} />

      <BallroomAssembly storm={storm} />

      <FpsControls
        active={active && cinematic === "playing"}
        bounds={BALLROOM_BOUNDS}
        floorAt={floor}
        spawn={BALLROOM_SPAWN}
      />

      {cinematic !== "playing" && createPortal(
        <>
          <div
            className={[
              styles.veil,
              cinematic === "fading" ? styles.veilFading : "",
              cinematic === "title" ? styles.veilTitle : "",
            ].join(" ").trim()}
          />

          {cinematic === "welcome" && (
            <div className={styles.welcomeMsg}>
              <p>Welcome. We&apos;ve been waiting for you.</p>
            </div>
          )}

          {cinematic === "title" && (
            <div className={styles.titleCard}>
              <h2>THE LAST INVITATION</h2>
              <button onClick={onExit}>Return to Lobby</button>
            </div>
          )}
        </>,
        document.body,
      )}
    </>
  );
}
