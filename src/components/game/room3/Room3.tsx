import {Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { sound } from "../../../audio/SoundEngine";
import { GAME_FOV } from "../../../game/prepareAsset";
import { progress } from "../../../game/progress/store";
import { canUse } from "../../../game/room1/loot";
import { AXE_SPOT, BARRICADES, BARRICADE_RADIUS, EXIT_DOOR, EXIT_FRONT, ORB_SPOTS, POTION_SPOTS,} from "../../../game/room3/layout";
import { HALF, slide, type Point } from "../../../game/room3/maze";
import { PLAYER_RADIUS, breakBarricade, ghostsDown, mazeCleared, newSim, respawn, stepSim, takeOrbs, throwOrb, type Sim, type SimEvent,} from "../../../game/room3/sim";
import { room3 } from "../../../game/room3/store";
import { Flashlight } from "../HauntedRoom";
import { useRelock } from "../shared3d";
import FpsControls from "../fpsControls";
import { HALL_DOOR_MODEL, hallDoor } from "../../shared/hallDoor";
import { MAZE_PROPS_MODEL, mazeProps } from "../../shared/mazeProps";
import {
  OBSTACLES_MODEL,
  PUZZLE_MODEL,
  obstacleProps,
  puzzlePiece,
} from "../../shared/props";
import AssetBoundary from "../../shared/AssetBoundary";
import { GHOSTS_MODEL, useGhostPieces } from "../room2/models";
import FinalDoor from "./FinalDoor";
import GhostClown from "./GhostClown";
import { loadGhost } from "./loadGhost";
import Maze, { MAZE_MODEL } from "./Maze";
import World from "./World";

export const useRoom3 = () => useSyncExternalStore(room3.subscribe, room3.get);

export function preloadRoom3() {
  [ MAZE_MODEL, MAZE_PROPS_MODEL, HALL_DOOR_MODEL, OBSTACLES_MODEL, GHOSTS_MODEL, PUZZLE_MODEL,].forEach((url) => useGLTF.preload(url));
  void loadGhost();
}

const BOUNDS = {
  minX: -HALF + 0.5,
  maxX: HALF - 0.5,
  minZ: -HALF + 0.5,
  maxZ: HALF - 0.5,
};
const floor = () => 0;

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
  useGLTF(MAZE_MODEL);
  useGhostPieces();
  const props = useGLTF(MAZE_PROPS_MODEL).scene;
  const door = useGLTF(HALL_DOOR_MODEL).scene;
  const obstacles = useGLTF(OBSTACLES_MODEL).scene;
  const puzzle = useGLTF(PUZZLE_MODEL).scene;
  const [clown, setClown] = useState(false);
  useEffect(() => {
    void loadGhost().then(() => setClown(true));
  }, []);
  useMemo(() => {
    mazeProps(props);
    hallDoor(door);
    obstacleProps(obstacles);
    puzzlePiece(puzzle, "specialKey");
  }, [props, door, obstacles, puzzle]);
  return clown ? <FirstFrames onDrawn={onDrawn} /> : null;
}

function playEvent(sim: Sim, event: SimEvent) {
  const say = (name: string, rate = 0.95, gain = 1) =>
    sound.play(name, { rate, gain });
  switch (event.type) {
    case "hurt":
      room3.hurt(event.damage);
      sound.playerHurt();
      if (event.source === "claw") say("gotyou2");
      if (event.source === "wraith") say("attack4", 1.35, 0.9);
      if (progress.get().hp <= 0) sound.gameOver();
      break;
    case "wake":
      say("see_you", 1);
      room3.note(
        "“I can see you…” The Clown is awake. Strike him with soul orbs.",
      );
      break;
    case "windup":
      say(sim.ghost.state === "aim" ? "attack4" : "attack2", 0.95, 0.9);
      break;
    case "strike":
      say("whoosh", 0.8);
      break;
    case "throw":
      say("whoosh", 1.15);
      break;
    case "hit":
      say("clown_pain", 0.8);
      break;
    case "defeated":
      say("death", 0.85);
      sound.solved();
      room3.banner("You defeated the Clown");
      break;
    case "scream":
      sound.ghostAttack();
      room3.note("A ghost has seen you!");
      break;
    case "wraithDown":
      sound.ghostAttack();
      room3.note(
        `A ghost is destroyed (${ghostsDown(sim)}/${sim.wraiths.length}).`,
      );
      break;
    case "spikes":
      sound.spikes();
      break;
    case "smash":
      sound.thud();
      break;
  }
}

export default function Room3({
  active,
  flashlight,
  onReady,
  onThrough,
}: {
  active: boolean;
  flashlight: boolean;
  onReady: () => void;
  onThrough: () => void;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const { status, lockSolved, panel, retry, axe, chestOpen } = useRoom3();
  const sim = useMemo(newSim, []);
  const [potions, setPotions] = useState(() => POTION_SPOTS.map(() => true));
  const [broken, setBroken] = useState(() => BARRICADES.map(() => false));
  const previous = useRef<Point>({ ...sim.checkpoint });
  const facing = useRef(new THREE.Vector3());
  const barricade = useRef(0);
  const live = status === "playing" || status === "locked";
  const playing = active && live && !panel;
  useRelock(playing);

  useEffect(() => {
    camera.fov = GAME_FOV;
    camera.updateProjectionMatrix();
    return () => room3.reset();
  }, [camera]);

  useEffect(() => {
    if (status === "gameover") document.exitPointerLock?.();
  }, [status]);

  const retried = useRef(0);
  if (retried.current !== retry) {
    retried.current = retry;
    if (retry > 0) {
      respawn(sim);
      previous.current = { ...sim.checkpoint };
    }
  }

  useEffect(() => {
    if (!chestOpen || sim.axe) return;
    sim.axe = true;
    sim.checkpoint = { x: camera.position.x, z: camera.position.z };
    room3.tally({ ...room3.get(), axe: true });
    room3.note(
      "The box snaps open. You have the axe: break through a barricade.",
    );
  }, [chestOpen, sim, camera]);

  const collide = (position: THREE.Vector3) => {
    const moved = slide(
      previous.current,
      { x: position.x, z: position.z },
      PLAYER_RADIUS,
    );
    BARRICADES.forEach((p, i) => {
      if (sim.broken[i]) return;
      const dx = moved.x - p.x,
        dz = moved.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d >= BARRICADE_RADIUS || d < 1e-4) return;
      moved.x = p.x + (dx / d) * BARRICADE_RADIUS;
      moved.z = p.z + (dz / d) * BARRICADE_RADIUS;
    });
    if (
      Math.abs(moved.x - EXIT_DOOR.x) < 1.85 &&
      Math.abs(moved.z - EXIT_DOOR.z) < 0.75
    )
      moved.z =
        EXIT_DOOR.z + (previous.current.z >= EXIT_DOOR.z ? 0.75 : -0.75);
    position.x = moved.x;
    position.z = moved.z;
    previous.current = moved;
  };

  useFrame((_, delta) => {
    if (!playing) return;
    const player = { x: camera.position.x, z: camera.position.z };
    const events = stepSim(sim, player, Math.min(delta, 0.05));
    for (const event of events) playEvent(sim, event);
    if (room3.get().status === "gameover") return;
    if (events.some((e) => e.type === "wraithDown" || e.type === "defeated"))
      sim.checkpoint = player;

    const close = (p: Point, reach = 0.9) =>
      Math.hypot(p.x - player.x, p.z - player.z) < reach;
    ORB_SPOTS.forEach((p, i) => {
      if (close(p) && takeOrbs(sim, i)) {
        sound.pickup();
        room3.note("Soul orbs! Left click to throw them.");
      }
    });
    const potion = POTION_SPOTS.findIndex((p, i) => potions[i] && close(p));
    if (potion >= 0) {
      sound.pickup();
      progress.addPotion();
      setPotions((list) => list.map((there, i) => there && i !== potion));
      room3.note("A health potion for your bag. Press H to drink it.");
    }

    room3.tally({
      ammo: sim.ammo,
      axe: sim.axe,
      ghosts: ghostsDown(sim),
      clownHp: sim.ghost.hp,
      awake: room3.get().awake || sim.ghost.state !== "dormant",
    });

    camera.getWorldDirection(facing.current);
    const f = facing.current;
    const near = (p: Point, reach = 2) =>
      canUse(player.x, player.z, f.x, f.z, p.x, p.z, reach);
    barricade.current = BARRICADES.findIndex(
      (p, i) => !sim.broken[i] && near(p, 2.2),
    );
    const door =
      near(EXIT_FRONT, 2.4) ||
      near({ x: EXIT_DOOR.x, z: EXIT_DOOR.z + 0.6 }, 2.4);
    room3.look(
      !sim.axe && near(AXE_SPOT, 1.9)
        ? "axe"
        : barricade.current >= 0
          ? "barricade"
          : door
            ? status === "locked"
              ? "key"
              : "door"
            : null,
    );
  });

  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyE" || e.repeat) return;
      const { focus } = room3.get();
      const player = { x: camera.position.x, z: camera.position.z };
      if (focus === "axe") room3.openChest();
      else if (focus === "barricade") {
        const index = barricade.current;
        if (breakBarricade(sim, index)) {
          sim.checkpoint = player;
          sound.crash();
          setBroken([...sim.broken]);
          room3.note("The barricade splinters. The way is open.");
        } else {
          sound.doorLocked();
          room3.note("The planks hold fast. There must be an axe somewhere.");
        }
      } else if (focus === "door") {
        if (mazeCleared(sim)) room3.open();
        else {
          sound.doorLocked();
          room3.note(
            "The door will not listen while the Clown or any ghost still walks the maze.",
          );
        }
      } else if (focus === "key") {
        if (room3.insertKey()) sound.chestOpen();
        else {
          sound.doorLocked();
          room3.note("You need the Mysterious Key.");
        }
      }
    };
    const onMouse = (e: MouseEvent) => {
      if (e.button !== 0 || !document.pointerLockElement) return;
      camera.getWorldDirection(facing.current);
      if (throwOrb(sim, camera.position, facing.current)) sound.soulBolt();
      else if (sim.ammo < 1)
        room3.note("No soul orbs left. Look for the blue lights.");
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onMouse);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onMouse);
    };
  }, [playing, sim, camera]);

  const drawn = () => {
    room3.ready();
    onReady();
  };
  const spawn = sim.checkpoint;

  return (
    <>
      <Maze />
      <AssetBoundary
        label="room 3 models"
        fallback={<FirstFrames onDrawn={drawn} />}
      >
        <Suspense fallback={null}>
          <Prepared onDrawn={drawn} />
        </Suspense>
      </AssetBoundary>
      <Flashlight enabled={flashlight} />
      <World sim={sim} axe={axe} broken={broken} potions={potions} />
      <GhostClown sim={sim} />
      <FinalDoor
        status={status}
        lockSolved={lockSolved}
        onThrough={onThrough}
      />
      {status !== "opening" && status !== "inserting" && (
        <FpsControls
          key={retry}
          active={playing}
          bounds={BOUNDS}
          floorAt={floor}
          spawn={{
            x: spawn.x,
            z: spawn.z,
            lookAt: [spawn.x, 1.6, spawn.z - 5],
          }}
          onFrame={collide}
        />
      )}
    </>
  );
}
