import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { deathFall } from "../../../game/room1/clownMotion";
import type { ClownAsset } from "./loadClown";

export interface ClownHandle {
  attack(): void;
  react(hurt: boolean): void;
  talk(seconds: number): void;
  retreat(): void;
  handPosition(out: THREE.Vector3): THREE.Vector3;
  position(): THREE.Vector3;
}

type Action = "idle" | "walk" | "attack" | "hit" | "laugh" | "death";
const ONCE: Action[] = ["attack", "hit", "death"];

const HOME_Z = -2.9;
const HOME: [number, number, number] = [0, 0, HOME_Z];
const PACE_X = 2.1;
const WALK_SPEED = 0.8;
const FLEE_SPEED = 1.7;
const RISE_SECONDS = 0.7;

export default function Clown({
  asset,
  revealed,
  warm,
  paused,
  laughing,
  dead,
  ref,
}: {
  asset: ClownAsset;
  revealed: boolean;
  /** Draw him once behind the entry fade so revealing him does not stutter. */
  warm: boolean;
  paused: boolean;
  laughing: boolean;
  dead: boolean;
  ref: Ref<ClownHandle>;
}) {
  const camera = useThree((s) => s.camera);
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const tipper = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const { actions, mixer } = useAnimations(asset.clips, asset.model);
  const current = useRef<Action | null>(null);
  const busy = useRef(0);
  const talking = useRef(0);
  const targetX = useRef(0);
  const pace = useRef(WALK_SPEED);
  const rest = useRef(4);
  const shown = useRef(0);
  const dying = useRef(0);
  const flash = useRef(0);

  const play = (name: Action) => {
    const once = ONCE.includes(name);
    if (current.current === name && (!once || name === "death")) return;
    const next = actions[name];
    if (!next) return;
    const prev = current.current ? actions[current.current] : null;
    next.reset();
    next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    if (prev) next.fadeIn(0.15);
    next.play();
    if (prev && prev !== next) prev.fadeOut(0.15);
    current.current = name;
    busy.current = once ? next.getClip().duration - 0.15 : 0;
  };

  useEffect(() => {
    current.current = null;
    play("idle");
    return () => {
      mixer.stopAllAction();
      asset.materials.forEach((m) => m.emissive.set("#1c0c0c"));
    };
  }, [actions, mixer]);

  useImperativeHandle(ref, () => ({
    attack: () => play("attack"),
    react: (hurt: boolean) => {
      if (hurt) flash.current = 0.18;
      if (current.current !== "attack") play("hit");
    },
    talk: (seconds: number) => {
      talking.current = seconds;
    },
    retreat: () => {
      const x = group.current?.position.x ?? 0;
      targetX.current =
        (x > 0 ? -1 : 1) * (0.9 + Math.random() * (PACE_X - 0.9));
      pace.current = FLEE_SPEED;
      rest.current = 4;
    },
    handPosition: (out: THREE.Vector3) => {
      if (asset.hand) return asset.hand.getWorldPosition(out);
      return out.set(group.current?.position.x ?? 0, 1.5, HOME_Z + 0.5);
    },
    position: () => group.current!.position,
  }));

  useFrame(({ clock }, delta) => {
    const g = group.current;
    const b = body.current;
    const tip = tipper.current;
    if (!g || !b || !tip) return;
    mixer.timeScale = paused ? 0 : 1;
    const dt = paused ? 0 : Math.min(delta, 0.05);

    b.visible = revealed || warm;
    if (revealed) shown.current = Math.min(RISE_SECONDS, shown.current + dt);
    const rise = revealed ? shown.current / RISE_SECONDS : 1;
    b.position.y = -0.55 * (1 - rise) * (1 - rise);
    if (light.current) {
      light.current.intensity = revealed && !dead ? 4 + (1 - rise) * 26 : 0;
    }

    flash.current = Math.max(0, flash.current - dt);
    asset.materials.forEach((m) =>
      m.emissive.set(flash.current > 0 ? "#8a1010" : "#1c0c0c"),
    );

    busy.current = Math.max(0, busy.current - dt);
    let walking = false;
    if (dead) {
      play("death");
      dying.current += dt;
      if (!asset.ownDeath) {
        const fall = deathFall(dying.current);
        const radians = THREE.MathUtils.degToRad(fall.tilt);
        tip.rotation.x = -radians;
        tip.position.set(0, 0.2 * Math.sin(radians), -fall.back);
      }
    } else if (laughing) {
      play("laugh");
    } else if (revealed && busy.current === 0) {
      rest.current -= dt;
      const dx = targetX.current - g.position.x;
      if (Math.abs(dx) > 0.06) {
        walking = true;
        g.position.x +=
          Math.sign(dx) * Math.min(Math.abs(dx), pace.current * dt);
        play("walk");
      } else {
        pace.current = WALK_SPEED;
        play("idle");
        if (rest.current <= 0) {
          targetX.current = (Math.random() * 2 - 1) * PACE_X;
          rest.current = 3 + Math.random() * 4;
        }
      }
    }

    if (!dead) {
      const yaw = walking
        ? Math.sign(targetX.current - g.position.x) * (Math.PI / 2) * 0.8
        : Math.atan2(
            camera.position.x - g.position.x,
            camera.position.z - g.position.z,
          );
      const diff = Math.atan2(
        Math.sin(yaw - g.rotation.y),
        Math.cos(yaw - g.rotation.y),
      );
      g.rotation.y += diff * Math.min(1, dt * 7);
    }

    talking.current = Math.max(0, talking.current - dt);
    const open =
      !dead && (talking.current > 0 || laughing)
        ? 0.15 + Math.abs(Math.sin(clock.elapsedTime * 11)) * 0.55
        : dead
          ? 0.5
          : 0.04;
    for (const mesh of asset.faces) {
      const dict = mesh.morphTargetDictionary;
      const inf = mesh.morphTargetInfluences;
      if (!dict || !inf) continue;
      if (dict.Jaw_Open !== undefined) inf[dict.Jaw_Open] = open;
      const smile = dead ? 0.2 : 0.8;
      if (dict.Mouth_Smile_L !== undefined) inf[dict.Mouth_Smile_L] = smile;
      if (dict.Mouth_Smile_R !== undefined) inf[dict.Mouth_Smile_R] = smile;
    }
  });

  return (
    <group ref={group} position={HOME}>
      <group ref={tipper}>
        <group ref={body}>
          <group position={[0, asset.offsetY, 0]} scale={asset.scale}>
            <primitive object={asset.model} />
          </group>
        </group>
      </group>
      <pointLight
        ref={light}
        position={[0.7, 2.3, 1.2]}
        color="#ff6a50"
        intensity={0}
        distance={4.5}
      />
    </group>
  );
}
