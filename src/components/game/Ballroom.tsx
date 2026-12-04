import { useCallback, useEffect, useRef, useState } from "react";
import { SceneOverlay } from "./final-scene/Overlay";
import "./final-scene/debug";
import { useFrame, useThree } from "@react-three/fiber";
import FpsControls from "./fpsControls";
import { BallroomArchitecture } from "./final-scene/Architecture";
import Guests from "./final-scene/Guests";
import { BallroomDecorations } from "./final-scene/Decorations";
import { CelebrationEffects } from "./final-scene/Effects";
import { SceneButton } from "./final-scene/Button";
import LightGate from "./final-scene/LightGate";
import {
  ballroomBounds,
  ballroomFloor,
  ballroomSpawn,
  createEnding,
  stepEnding,
  type EndingPhase,
} from "./final-scene/rules";
import {
  startBallroomAudio,
  celebrateAudio,
  fadeFinalAudio,
  stopFinalAudio,
} from "./final-scene/audio";
export default function Ballroom({
  active,
  onReady,
  onExit,
  flashlight: _flashlight = false,
  storm: _storm,
}: {
  active: boolean;
  onReady: () => void;
  onExit: () => void;
  flashlight?: boolean;
  storm?: unknown;
}) {
  const camera = useThree((s) => s.camera);
  const ending = useRef(createEnding());
  const [phase, setPhase] = useState<EndingPhase>("waiting");
  const [showWelcome, setShowWelcome] = useState(false);
  const fade = useRef<HTMLDivElement>(null);
  useEffect(() => {
    startBallroomAudio();
    return stopFinalAudio;
  }, []);
  const loaded = useCallback(() => onReady(), [onReady]);
  const advance = useCallback(
    (dt: number) => {
      const previous = ending.current.phase;
      stepEnding(
        ending.current,
        camera.position,
        dt,
        active || ending.current.phase === "fading",
      );
      if (ending.current.phase !== previous) {
        setPhase(ending.current.phase);
        if (ending.current.phase === "celebrating") {
          celebrateAudio();
          setShowWelcome(true);
        }
        if (ending.current.phase === "fading") {
          fadeFinalAudio();
          document.exitPointerLock?.();
        }
        if (ending.current.phase === "title") document.exitPointerLock?.();
      }
      if (
        ending.current.phase === "celebrating" &&
        ending.current.elapsed > 7 &&
        showWelcome
      )
        setShowWelcome(false);
      if (fade.current)
        fade.current.style.opacity =
          ending.current.phase === "fading"
            ? String(Math.min(1, ending.current.elapsed / 3.5))
            : "0";
    },
    [active, camera, showWelcome],
  );
  useFrame((_, dt) => advance(Math.min(dt, 0.05)));
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const api = window.__game;
    if (!api) return;
    api.ending = () => ({ ...ending.current });
    api.sim = (seconds) => {
      for (let t = 0; t < seconds; t += 0.05) advance(0.05);
    };
  }, [advance]);
  const celebrate = phase !== "waiting";
  return (
    <>
      <pointLight
        position={[0, 7, 3.5]}
        color="#ffd9a0"
        intensity={38}
        distance={16}
        decay={1.6}
      />
      <LightGate on={celebrate} meshes={false}>
        <BallroomArchitecture celebrating={celebrate} />
      </LightGate>
      <LightGate on={celebrate}>
        <BallroomDecorations />
        <Guests celebrating={celebrate} onLoaded={loaded} />
      </LightGate>
      <LightGate on={celebrate}>
        <CelebrationEffects celebrating={celebrate} />
      </LightGate>
      <FpsControls
        active={active && (phase === "waiting" || phase === "celebrating")}
        bounds={ballroomBounds}
        floorAt={ballroomFloor}
        spawn={ballroomSpawn}
      />
      <SceneOverlay>
        {showWelcome && phase === "celebrating" && (
          <div className="scene-toast">
            <h2>CONGRATULATIONS!</h2>
            <p>YOU MADE IT!</p>
          </div>
        )}
        <div
          ref={fade}
          className="scene-transition"
          style={{ opacity: 0, transition: "none" }}
        />
        {phase === "title" && (
          <div className="scene-ending" style={{ pointerEvents: "auto" }}>
            <div className="scene-frame" aria-hidden />
            <div className="ornament" aria-hidden>
              ✦
            </div>
            <small className="scene-kicker">The invitation was accepted</small>
            <h2 className="scene-title">The Last Invitation</h2>
            <div className="scene-divider">◇</div>
            <p>
              Thank you for accepting our invitation to play in this escape
              room.
            </p>
            <SceneButton
              onClick={() => {
                stopFinalAudio();
                onExit();
              }}
            >
              RETURN TO LOBBY <span aria-hidden>→</span>
            </SceneButton>
          </div>
        )}
      </SceneOverlay>
    </>
  );
}
