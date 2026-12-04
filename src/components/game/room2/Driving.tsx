import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { sound } from "../../../audio/SoundEngine";
import { GAME_FOV } from "../../../game/prepareAsset";
import { AHEAD, SEAT, toWorld } from "../../../game/room2/boarding";
import type { Input } from "../../../game/room2/drive";
import {
  stepSim,
  waveProgress,
  type Hazard,
  type Sim,
} from "../../../game/room2/sim";
import { room2, type Room2Status } from "../../../game/room2/store";
import { heading, spot } from "../../../game/room2/track";
import { DAMAGE, WAVES } from "../../../game/room2/waves";
import HazardView from "./HazardView";
import { CarModel } from "./models";

const CAMERA_BACK = 6.4;
const CAMERA_HEIGHT = 3.5;
export const VICTORY_SECONDS = 2.5;
export const COCKPIT_FOV = 70;

const held = (keys: Set<string>, ...codes: string[]) =>
  codes.some((c) => keys.has(c));

const readInput = (keys: Set<string>): Input => ({
  throttle:
    (held(keys, "KeyW", "ArrowUp") ? 1 : 0) -
    (held(keys, "KeyS", "ArrowDown") ? 1 : 0),
  steer:
    (held(keys, "KeyA", "ArrowRight") ? 1 : 0) -
    (held(keys, "KeyD", "ArrowLeft") ? 1 : 0),
  brake: keys.has("Space"),
});

function useKeys(active: boolean) {
  const keys = useRef(new Set<string>());
  useEffect(() => {
    if (!active) return;
    const set = keys.current;
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
      set.add(e.code);
    };
    const up = (e: KeyboardEvent) => set.delete(e.code);
    const clear = () => set.clear();
    (document.activeElement as HTMLElement | null)?.blur?.();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      set.clear();
    };
  }, [active]);
  return keys;
}

export default function Driving({
  sim,
  active,
  status,
  headlights,
}: {
  sim: Sim;
  active: boolean;
  status: Room2Status;
  headlights: boolean;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const [hazards, setHazards] = useState<Hazard[]>([]);
  const car = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.SpotLight>(null);
  const aim = useRef(new THREE.Object3D());
  const keys = useKeys(active);
  const seen = useRef("");
  const clock = useRef(0);
  const banner = useRef(0);
  const shake = useRef(0);
  const view = useRef(0);
  const swayEye = useRef(new THREE.Vector3());
  const swayLook = useRef(new THREE.Vector3());
  const cameraR = useRef(sim.car.r);
  const braking = useRef(false);
  const driving = status === "ready" || status === "driving";
  const seated = driving || status === "victory" || status === "gameover";
  const walking =
    status === "onfoot" || status === "leaving" || status === "approach";

  useEffect(() => () => sound.engine(null), []);
  useEffect(() => {
    if (!active || status === "gameover" || !seated) sound.engine(null);
  }, [active, status, seated]);

  useEffect(() => {
    if (!active || !seated) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "KeyC" && !e.repeat) room2.toggleView();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, seated]);
  useEffect(
    () => () => {
      camera.fov = GAME_FOV;
      camera.updateProjectionMatrix();
    },
    [camera],
  );

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const running = active && (driving || status === "victory");

    if (running) {
      const input = driving
        ? readInput(keys.current)
        : { throttle: 0, steer: 0, brake: true };
      clock.current += dt;
      for (const event of stepSim(sim, input, dt)) {
        if (event.type === "wave") {
          room2.start();
          room2.banner(
            event.wave === WAVES.length - 1
              ? "Final wave"
              : `Wave ${event.wave + 1}`,
          );
          banner.current = clock.current + 2.2;
          sound.waveSting();
        } else if (event.type === "hit") {
          sound.crash();
          if (event.kind === "ghost") sound.ghostAttack();
          if (room2.hit(clock.current, DAMAGE[event.kind])) {
            shake.current = 0.45;
            sound.playerHurt();
            if (room2.get().status === "gameover") sound.gameOver();
          }
        } else if (event.type === "falling") sound.fallWhistle();
        else if (event.type === "landed") sound.thud();
        else if (event.type === "ghost") sound.ghostNear();
        else if (event.type === "victory") {
          room2.win();
          sound.engine(null);
          sound.victory();
        }
      }
      if (banner.current && clock.current >= banner.current) {
        banner.current = 0;
        room2.banner("");
      }
      room2.dash(sim.wave, waveProgress(sim), sim.car.speed);
      if (driving) {
        sound.engine(Math.abs(sim.car.speed) / 15.5, input.throttle !== 0);
        const hard = input.brake && Math.abs(sim.car.speed) > 6;
        if (hard && !braking.current) sound.skid();
        braking.current = hard;
      }
      const ids = sim.hazards.map((h) => h.id).join();
      if (ids !== seen.current) {
        seen.current = ids;
        setHazards([...sim.hazards]);
      }
    }

    const { angle, r, offset, speed } = sim.car;
    const at = spot(angle, r);
    const forward = heading(angle, offset);
    car.current?.position.set(at.x, 0, at.z);
    if (car.current) car.current.rotation.y = Math.atan2(forward.x, forward.z);
    if (body.current) {
      body.current.rotation.z = THREE.MathUtils.damp(
        body.current.rotation.z,
        offset * speed * 0.012,
        8,
        dt,
      );
      body.current.position.y =
        running && Math.abs(speed) > 1
          ? Math.sin(clock.current * 31) * 0.012
          : 0;
      body.current.visible = !(
        driving &&
        view.current > 0.5 &&
        clock.current < room2.get().protectedUntil &&
        Math.sin(clock.current * 30) > 0.4
      );
    }
    if (lamp.current) {
      aim.current.position.set(at.x + forward.x * 12, 0, at.z + forward.z * 12);
      aim.current.updateMatrixWorld();
      lamp.current.position.set(
        at.x + forward.x * 1.3,
        1.1,
        at.z + forward.z * 1.3,
      );
      lamp.current.intensity = walking ? 0 : headlights ? 150 : 70;
    }

    cameraR.current = THREE.MathUtils.damp(cameraR.current, r, 5, dt);
    if (!seated || !active) return;

    view.current = THREE.MathUtils.damp(
      view.current,
      room2.get().chaseView ? 1 : 0,
      6,
      dt,
    );
    const pose = { x: at.x, z: at.z, yaw: Math.atan2(forward.x, forward.z) };
    const seat = toWorld(pose, SEAT);
    const ahead = toWorld(pose, [AHEAD[0] - offset * 4, AHEAD[1], AHEAD[2]]);
    const behind = spot(angle - CAMERA_BACK / r, cameraR.current);
    const target = spot(angle + 4.5 / r, r);
    const eye = swayEye.current
      .set(...seat)
      .lerp(new THREE.Vector3(behind.x, CAMERA_HEIGHT, behind.z), view.current);
    const look = swayLook.current
      .set(...ahead)
      .lerp(new THREE.Vector3(target.x, 0.8, target.z), view.current);
    shake.current = Math.max(0, shake.current - dt);
    const jolt = shake.current * (0.12 + view.current * 0.38);
    const rumble =
      running && Math.abs(speed) > 1 ? Math.sin(clock.current * 23) * 0.006 : 0;
    camera.position.set(
      eye.x + (Math.random() - 0.5) * jolt,
      eye.y + rumble + (Math.random() - 0.5) * jolt,
      eye.z + (Math.random() - 0.5) * jolt,
    );
    camera.lookAt(look);
    const fov =
      THREE.MathUtils.lerp(COCKPIT_FOV, 62, view.current) +
      Math.max(0, speed) * 0.45;
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = THREE.MathUtils.damp(camera.fov, fov, 8, dt);
      camera.updateProjectionMatrix();
    }
  });

  return (
    <>
      <primitive object={aim.current} />
      <spotLight
        ref={lamp}
        target={aim.current}
        color="#ffe2b0"
        distance={30}
        angle={0.6}
        penumbra={0.6}
        decay={1.3}
        intensity={0}
      />
      <group ref={car}>
        <group ref={body}>
          <CarModel />
        </group>
        <pointLight
          position={[0, 2, -1.8]}
          color="#ffb27a"
          intensity={7}
          distance={5}
        />
      </group>
      {hazards.map((h) => (
        <HazardView key={h.id} hazard={h} />
      ))}
    </>
  );
}
