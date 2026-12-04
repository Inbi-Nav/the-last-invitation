import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useCallback, useState } from "react";
import * as THREE from "three";
import MansionScene from "./MansionScene";
import MansionEnvironment, { MoonLayer } from "./MansionEnvironment";
import RainField from "../game/RainField";
import { TitleLogo } from "../ui/Gothic";
import styles from "./StartScreen.module.css";
import { sound } from "../../audio/SoundEngine";
import { uiSound, useAmbience } from "../../audio/useSound";
import SoundToggle from "../ui/SoundToggle";

const LOOK_AT = new THREE.Vector3(1.4, 5.2, 0);
const CAM_BASE = new THREE.Vector3(-2.4, 2.4, 17);

function CameraRig() {
  useFrame(({ camera }) => {
    camera.position.copy(CAM_BASE);
    camera.lookAt(LOOK_AT);
  });

  return null;
}

export default function StartScreen({ onStart }: { onStart: () => void }) {
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const handleReady = useCallback(() => setReady(true), []);
  useAmbience("exterior");

  const handleStart = () => {
    if (leaving) return;
    sound.unlock();
    sound.startSting();
    sound.flutter();
    setLeaving(true);
    window.setTimeout(onStart, 1400);
  };

  return (
    <div
      className={`${styles.screen} ${leaving ? styles.leaving : ""}`}
      data-scene-ready={ready || undefined}
    >
      <Canvas
        className={styles.canvas}
        shadows
        dpr={[1, 1.75]}
        camera={{
          position: CAM_BASE.toArray(),
          fov: 42,
          near: 0.1,
          far: 200,
        }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.25,
        }}
      >
        <MansionEnvironment />
        <RainField />
        <CameraRig />
        <Suspense fallback={null}>
          <MoonLayer />
          <MansionScene onReady={handleReady} />
        </Suspense>
      </Canvas>

      <div className={styles.vignette} />

      <div className={styles.soundToggle}>
        <SoundToggle />
      </div>

      <div className={styles.ui}>
        <TitleLogo skulls="both" className={styles.logoStart} />
        <button
          type="button"
          className={styles.start}
          {...uiSound}
          onClick={handleStart}
        >
          <span>Start</span>
        </button>
      </div>

      {!ready && <div className={styles.loading}>Loading…</div>}
    </div>
  );
}
