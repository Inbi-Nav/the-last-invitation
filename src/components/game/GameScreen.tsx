import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { GAME_FOV } from "../../game/prepareAsset";
import { sound } from "../../audio/SoundEngine";
import { useAmbience } from "../../audio/useSound";
import ExteriorSet from "./ExteriorSet";
import IntroCinematic from "./IntroCinematic";
import EntranceTransition from "./EntranceTransition";
import MansionInterior from "./MansionInterior";
import HauntedRoom from "./HauntedRoom";
import Room1Hud from "./room1/Room1Hud";
import Room2, { preloadRoom2 } from "./room2/Room2";
import Room2Hud, { useRoom2 } from "./room2/Room2Hud";
import BagHud from "../shared/BagHud";
import { PUZZLE_MODEL } from "../shared/props";
import { HALL_DOOR_MODEL } from "../shared/hallDoor";
import { progress } from "../../game/progress/store";
import { room1 } from "../../game/room1/store";
import { loot } from "../../game/room1/loot";
import { room2 } from "../../game/room2/store";
import { ITEMS_MODEL } from "../../data/items";
import { useGLTF } from "@react-three/drei";
import { loadClown } from "./room1/loadClown";
import { ROOM1_SAMPLES } from "../../game/room1/lines";
import { ROOM2_SAMPLES } from "../../game/room2/samples";
import GameStorm from "./GameStorm";
import GhostFigures from "./GhostFigures";
import InstructionsPanel from "./InstructionsPanel";
import GameSettingsMenu from "./GameSettingsMenu";
import { createStorm } from "../../utils/storm";
import { IconButton } from "../ui/Gothic";
import { IconGear } from "../ui/icons";
import styles from "./GameScreen.module.css";

type Phase =
  | "loading"
  | "cinematic"
  | "arrived"
  | "interior"
  | "exploring"
  | "room"
  | "room2";

const startAtRoom2 = () =>
  import.meta.env.DEV &&
  new URLSearchParams(window.location.search).get("room") === "2";

export default function GameScreen({ onExit }: { onExit: () => void }) {
  const [phase, setPhase] = useState<Phase>(() =>
    startAtRoom2() ? "room2" : "loading",
  );
  const [whiteIn, setWhiteIn] = useState(false);
  const [revealed, setRevealed] = useState(startAtRoom2);
  const [showInstructions, setShowInstructions] = useState(false);
  const [instructionsMode, setInstructionsMode] = useState<"start" | "back">(
    "start",
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [flashlight, setFlashlight] = useState(false);
  const [roomFade, setRoomFade] = useState(false);
  const storm = useRef(createStorm());

  const inside =
    phase === "interior" ||
    phase === "exploring" ||
    phase === "room" ||
    phase === "room2";
  const { status: chase } = useRoom2();
  const won = chase === "victory" || chase === "onfoot";
  useAmbience(
    phase === "room2"
      ? won
        ? "victory"
        : "room2"
      : phase === "room"
        ? "room1"
        : inside
          ? "interior"
          : "exterior",
  );

  useEffect(() => {
    progress.wipe();
    room1.reset();
    room2.reset();
    loot.reset();
  }, []);

  const exitToLobby = useCallback(() => {
    progress.wipe();
    room1.reset();
    room2.reset();
    loot.reset();
    onExit();
  }, [onExit]);

  useEffect(() => {
    if (phase === "room2") void sound.preload(ROOM2_SAMPLES);
  }, [phase]);

  useEffect(() => {
    if (!inside) return;
    void loadClown();
    void sound.preload(ROOM1_SAMPLES);
    useGLTF.preload(PUZZLE_MODEL);
    useGLTF.preload(ITEMS_MODEL);
  }, [inside]);

  useEffect(() => {
    if (phase === "arrived") useGLTF.preload(HALL_DOOR_MODEL);
  }, [phase]);

  const roomTimers = useRef<number[]>([]);
  useEffect(
    () => () => roomTimers.current.forEach((id) => window.clearTimeout(id)),
    [],
  );

  const begin = useCallback(() => {
    setPhase("cinematic");
    sound.unlock();
    sound.startSting();
    sound.thunder(0.9);
  }, []);

  const arrive = useCallback(() => setPhase("arrived"), []);
  const onWhite = useCallback(() => setWhiteIn(true), []);

  useEffect(() => {
    if (phase !== "arrived") return;
    const id = window.setTimeout(() => setPhase("interior"), 2600);
    return () => window.clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== "interior") return;
    const a = window.setTimeout(() => setRevealed(true), 650);
    const b = window.setTimeout(() => {
      setInstructionsMode("start");
      setShowInstructions(true);
    }, 2100);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [phase]);

  useEffect(() => {
    if (!inside || menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "KeyF" && !(e.target instanceof HTMLInputElement))
        setFlashlight((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inside, menuOpen]);

  const fpsActive =
    (phase === "exploring" || phase === "room" || phase === "room2") &&
    !menuOpen &&
    !showInstructions &&
    !roomFade;

  const dismissInstructions = useCallback(() => {
    setShowInstructions(false);
    if (instructionsMode === "start") setPhase("exploring");
  }, [instructionsMode]);

  const onRoomReady = useCallback(() => setRoomFade(false), []);

  const enterRoom = useCallback(() => {
    setRoomFade(true);
    roomTimers.current = [
      window.setTimeout(() => {
        setPhase("room");
        setRevealed(true);
      }, 600),
      window.setTimeout(() => setRoomFade(false), 5000),
    ];
  }, []);

  const enterRoom2 = useCallback(() => {
    setRoomFade(true);
    roomTimers.current.forEach((id) => window.clearTimeout(id));
    roomTimers.current = [
      window.setTimeout(() => setPhase("room2"), 600),
      window.setTimeout(() => setRoomFade(false), 9000),
    ];
  }, []);

  const onRoom2Ready = useCallback(() => {
    roomTimers.current.forEach((id) => window.clearTimeout(id));
    setRoomFade(false);
  }, []);

  return (
    <div className={styles.screen}>
      <Canvas
        dpr={[1, 1.75]}
        shadows
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ fov: GAME_FOV, near: 0.06, far: 260, position: [0, 12, 0] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.02;
        }}
      >
        <Suspense fallback={null}>
          {!inside && (
            <>
              <ExteriorSet />
              {(phase === "loading" || phase === "cinematic") && (
                <IntroCinematic onStart={begin} onArrive={arrive} />
              )}
              <GameStorm storm={storm} />
              <GhostFigures storm={storm} />
              {phase === "arrived" && <EntranceTransition onWhite={onWhite} />}
            </>
          )}
          {phase === "interior" || phase === "exploring" ? (
            <MansionInterior
              active={fpsActive}
              flashlight={flashlight}
              onEnterRoom={enterRoom}
            />
          ) : null}
          {phase === "room" && (
            <HauntedRoom
              active={fpsActive}
              flashlight={flashlight}
              onReady={onRoomReady}
              onEnterRoom2={enterRoom2}
              onDoorShown={preloadRoom2}
            />
          )}
          {phase === "room2" && (
            <Room2
              active={fpsActive}
              flashlight={flashlight}
              onReady={onRoom2Ready}
            />
          )}
        </Suspense>
      </Canvas>

      {phase === "loading" && (
        <div className={styles.loader}>Preparing the mansion…</div>
      )}

      <div
        className={styles.whiteFade}
        style={{ opacity: whiteIn && phase === "arrived" ? 1 : 0 }}
      />

      {inside && (
        <div
          className={styles.darkFade}
          style={{
            opacity: revealed ? 0 : 1,
            transition: revealed ? "opacity 1.6s ease" : "none",
          }}
        />
      )}

      <div
        className={styles.zoneFade}
        style={{
          opacity: roomFade ? 1 : 0,
          transition: roomFade
            ? "opacity 0.55s ease-in"
            : "opacity 0.6s ease-out",
        }}
      />

      {phase === "room" && <Room1Hud active={fpsActive} onExit={exitToLobby} />}
      {phase === "room2" && (
        <Room2Hud active={fpsActive} onExit={exitToLobby} />
      )}
      {(phase === "room" || phase === "room2") && (
        <BagHud canDrink={fpsActive} />
      )}

      {showInstructions && !menuOpen && (
        <InstructionsPanel onStart={dismissInstructions} />
      )}

      {inside && (
        <div className={styles.equipment}>
          <span>{phase === "room2" && !won ? "Headlights" : "Flashlight"}</span>
          <b>{flashlight ? "ON" : "OFF"}</b>
          <em>[F]</em>
        </div>
      )}

      <div className={styles.topRight}>
        <IconButton
          label="Settings"
          onClick={() => {
            document.exitPointerLock?.();
            setMenuOpen(true);
          }}
        >
          <IconGear />
        </IconButton>
      </div>

      {menuOpen && (
        <GameSettingsMenu
          onClose={() => setMenuOpen(false)}
          onShowControls={() => {
            setMenuOpen(false);
            setInstructionsMode("back");
            setShowInstructions(true);
          }}
          onExit={exitToLobby}
        />
      )}
    </div>
  );
}
