import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { sound } from "../../../audio/SoundEngine";
import { GAME_FOV } from "../../../game/prepareAsset";
import { pushOut } from "../../../game/room1/combat";
import {
  boardingSide,
  duration,
  enterPath,
  exitPath,
  exitSide,
  samplePath,
  toWorld,
  type CarPose,
  type Keyframe,
} from "../../../game/room2/boarding";
import type { Sim } from "../../../game/room2/sim";
import { room2, type Room2Status } from "../../../game/room2/store";
import {
  BARRIERS,
  ESCAPE_R,
  MAX_R,
  MIN_R,
  clamp,
  heading,
  spot,
} from "../../../game/room2/track";
import FpsControls from "../fpsControls";
import { useRelock } from "../shared3d";
import { COCKPIT_FOV } from "./Driving";

const BOUNDS = { minX: -22, maxX: 22, minZ: -22, maxZ: 22 };
const floorAt = () => 0;

export function carPose(sim: Sim): CarPose {
  const { angle, r, offset } = sim.car;
  const at = spot(angle, r);
  const forward = heading(angle, offset);
  return { x: at.x, z: at.z, yaw: Math.atan2(forward.x, forward.z) };
}

export default function Boarding({
  sim,
  active,
  status,
}: {
  sim: Sim;
  active: boolean;
  status: Room2Status;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const move = useRef<{ path: Keyframe[]; time: number; shut: boolean } | null>(
    null,
  );
  const spawn = useRef<{
    x: number;
    z: number;
    lookAt: [number, number, number];
  } | null>(null);
  const facing = useRef(new THREE.Vector3());

  if (!spawn.current) {
    const car = carPose(sim);
    const [x, , z] = toWorld(car, [2.5, 1.6, -2.6]);
    spawn.current = { x, z, lookAt: toWorld(car, [0, 1, 0]) };
  }

  const onFoot = status === "approach" || status === "onfoot";
  useRelock(onFoot && active);

  const currentView = () => {
    camera.getWorldDirection(facing.current);
    const eye = camera.position.toArray() as [number, number, number];
    const look = camera.position
      .clone()
      .addScaledVector(facing.current, 3)
      .toArray() as [number, number, number];
    return { eye, look };
  };

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyE" || e.repeat) return;
      const { focus } = room2.get();
      const car = carPose(sim);
      if (focus === "enter") {
        const from = currentView();
        const side = boardingSide(car, from.eye, 1.9);
        if (side === null) return;
        move.current = {
          path: enterPath(car, from, side),
          time: 0,
          shut: false,
        };
        sound.carDoor();
        room2.board();
      } else if (focus === "leave") {
        move.current = {
          path: exitPath(car, currentView(), exitSide(car)),
          time: 0,
          shut: false,
        };
        sound.carDoor();
        room2.leaveCar();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, sim]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (status === "approach" && active) {
      const car = carPose(sim);
      camera.getWorldDirection(facing.current);
      const near = boardingSide(
        car,
        camera.position.toArray() as [number, number, number],
        1.4,
      );
      const toCar =
        (car.x - camera.position.x) * facing.current.x +
        (car.z - camera.position.z) * facing.current.z;
      room2.look(near !== null && toCar > 0 ? "enter" : null);
      return;
    }
    const anim = move.current;
    if (!active || !anim || (status !== "entering" && status !== "exiting"))
      return;
    anim.time += dt;
    const total = duration(anim.path);
    const view = samplePath(anim.path, anim.time);
    camera.position.set(...view.eye);
    camera.lookAt(...view.look);
    camera.fov = THREE.MathUtils.damp(
      camera.fov,
      status === "entering" ? COCKPIT_FOV : GAME_FOV,
      4,
      dt,
    );
    camera.updateProjectionMatrix();
    if (!anim.shut && anim.time > total * 0.75) {
      anim.shut = true;
      sound.carDoor();
    }
    if (anim.time < total) return;
    move.current = null;
    if (status === "entering") room2.seated();
    else {
      spawn.current = { x: view.eye[0], z: view.eye[2], lookAt: view.look };
      camera.fov = GAME_FOV;
      camera.updateProjectionMatrix();
      room2.stoodUp();
    }
  });

  const keepClear = (position: THREE.Vector3) => {
    const car = carPose(sim);
    const out = pushOut(position.x, position.z, car.x, car.z, 1.6);
    position.x = out.x;
    position.z = out.z;
    const free = status === "onfoot";
    if (free)
      for (const barrier of BARRIERS) {
        const moved = pushOut(
          position.x,
          position.z,
          barrier.x,
          barrier.z,
          1.4,
        );
        position.x = moved.x;
        position.z = moved.z;
      }
    const r = Math.hypot(position.x, position.z);
    const kept = clamp(r, MIN_R - 0.3, free ? ESCAPE_R : MAX_R + 0.4);
    if (r > 0 && kept !== r) {
      position.x *= kept / r;
      position.z *= kept / r;
    }
  };

  if (!onFoot) return null;
  return (
    <FpsControls
      key={status}
      active={active}
      bounds={BOUNDS}
      floorAt={floorAt}
      spawn={spawn.current}
      onFrame={keepClear}
    />
  );
}
