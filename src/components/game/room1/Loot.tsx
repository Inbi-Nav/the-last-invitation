import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { sound } from "../../../audio/SoundEngine";
import { progress, room2Unlocked } from "../../../game/progress/store";
import {
  CHEST_DELAY,
  CHEST_REACH,
  DOOR_REACH,
  DOOR_SPOT,
  canUse,
  chestSpot,
  loot,
} from "../../../game/room1/loot";
import { useProgress } from "../../shared/useProgress";
import ExitDoor from "./ExitDoor";
import TreasureChest from "./TreasureChest";

const emptied = () => {
  const { claimed } = progress.get();
  return Boolean(claimed.potion && claimed.key && claimed.riddleSolved);
};

export default function Loot({
  won,
  active,
  panel,
  clownAt,
  chestAt,
  onEnterRoom2,
  onDoorShown,
}: {
  won: boolean;
  active: boolean;
  panel: boolean;
  clownAt: { current: THREE.Vector3 | null };
  chestAt: { current: [number, number] | null };
  onEnterRoom2: () => void;
  onDoorShown: () => void;
}) {
  const camera = useThree((s) => s.camera);
  const saved = useProgress();
  const [spot, setSpot] = useState<[number, number] | null>(null);
  const [yaw, setYaw] = useState(0);
  const [open, setOpen] = useState(() =>
    Boolean(progress.get().claimed.chestOpened),
  );
  const [opening, setOpening] = useState(false);
  const [door, setDoor] = useState(false);
  const waited = useRef(0);
  const facing = useRef(new THREE.Vector3());
  const timers = useRef<number[]>([]);
  const used = useRef({ chest: false, door: false });

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      chestAt.current = null;
      loot.reset();
    },
    [chestAt],
  );

  const unlocked = won && Boolean(spot) && !panel && room2Unlocked(saved);
  useEffect(() => {
    if (!unlocked || door) return;
    setDoor(true);
    sound.doorReveal();
    onDoorShown();
  }, [unlocked, door]);

  useFrame((_, delta) => {
    if (!won) return;
    if (active && !spot) {
      waited.current += Math.min(delta, 0.05);
      if (waited.current >= CHEST_DELAY) {
        const at = chestSpot(clownAt.current, camera.position);
        chestAt.current = at;
        setSpot(at);
        setYaw(
          Math.atan2(camera.position.x - at[0], camera.position.z - at[1]),
        );
        sound.chestAppear();
      }
      return;
    }
    if (!active || panel) return loot.look(null);
    camera.getWorldDirection(facing.current);
    const { x, z } = camera.position;
    const f = facing.current;
    if (
      door &&
      !opening &&
      canUse(x, z, f.x, f.z, DOOR_SPOT.x, DOOR_SPOT.z, DOOR_REACH)
    )
      loot.look("door");
    else if (
      spot &&
      !emptied() &&
      canUse(x, z, f.x, f.z, spot[0], spot[1], CHEST_REACH)
    )
      loot.look("chest");
    else loot.look(null);
  });

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyE" || e.repeat) return;
      const { focus } = loot.get();
      if (focus === "chest" && !used.current.chest) {
        used.current.chest = true;
        const first = !progress.get().claimed.chestOpened;
        setOpen(true);
        progress.mark("chestOpened");
        sound.chestOpen();
        timers.current.push(
          window.setTimeout(
            () => {
              used.current.chest = false;
              document.exitPointerLock?.();
              loot.open();
            },
            first ? 1300 : 120,
          ),
        );
      } else if (focus === "door" && !used.current.door) {
        used.current.door = true;
        setOpening(true);
        loot.look(null);
        sound.doorCreak();
        timers.current.push(window.setTimeout(onEnterRoom2, 550));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onEnterRoom2]);

  return (
    <>
      <TreasureChest position={won ? spot : null} yaw={yaw} open={open} />
      <ExitDoor shown={door} opening={opening} />
    </>
  );
}
