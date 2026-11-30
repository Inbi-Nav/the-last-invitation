import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { sound } from "../../../audio/SoundEngine";
import { progress } from "../../../game/progress/store";
import { pushOut } from "../../../game/room1/combat";
import { canUse } from "../../../game/room1/loot";
import type { Sim } from "../../../game/room2/sim";
import { room2, type Room2Status } from "../../../game/room2/store";
import { MAX_R, MIN_R, clamp, spot } from "../../../game/room2/track";
import { enterRoom3 } from "../../../game/room2/transitions";
import { fitScale, useItemPieces } from "../../inventory/itemPieces";
import AssetBoundary from "../../shared/AssetBoundary";
import { PUZZLE_MODEL, puzzlePiece, standUp } from "../../shared/props";
import { useProgress } from "../../shared/useProgress";
import FpsControls from "../fpsControls";
import { VICTORY_SECONDS } from "./Driving";

export const ROOM2_POTIONS = 2;
const GATE = spot(-0.75, MAX_R + 0.3);
const BOUNDS = { minX: -15, maxX: 15, minZ: -15, maxZ: 15 };
const floorAt = () => 0;

type At = { x: number; z: number };

function Potions() {
  const piece = useItemPieces()[9];
  return (
    <>
      {[-0.35, 0.35].map((x) => (
        <mesh
          key={x}
          position={[x, 0, 0]}
          geometry={piece.geometry}
          material={piece.material}
          rotation={[Math.PI / 2, 0, 0]}
          scale={fitScale(piece, 0.65)}
        />
      ))}
    </>
  );
}

function SpecialKey() {
  const { scene } = useGLTF(PUZZLE_MODEL);
  const prop = useMemo(() => standUp(puzzlePiece(scene, "specialKey")), [scene]);
  const scale = 0.8 / Math.max(prop.size.x, prop.size.y);
  return (
    <mesh geometry={prop.geometry} material={prop.material} scale={scale} position={[0, -(prop.size.y * scale) / 2, 0]} />
  );
}

function Pickup({ at, color, label, children }: { at: At; color: string; label: string; children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.rotation.y = clock.elapsedTime * 0.9;
    group.current.position.y = 1 + Math.sin(clock.elapsedTime * 2) * 0.08;
  });
  return (
    <group position={[at.x, 0, at.z]}>
      <group ref={group}>
        <AssetBoundary
          label={label}
          fallback={
            <mesh>
              <octahedronGeometry args={[0.25]} />
              <meshBasicMaterial color={color} />
            </mesh>
          }
        >
          <Suspense fallback={null}>{children}</Suspense>
        </AssetBoundary>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[0.55, 0.72, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.65} toneMapped={false} depthWrite={false} />
      </mesh>
      <pointLight position={[0, 1.6, 0]} color={color} intensity={7} distance={4} />
    </group>
  );
}

/** Victory sequence, leaving the car, the rewards and the way onward. */
export default function Finale({ sim, active, status }: { sim: Sim; active: boolean; status: Room2Status }) {
  const camera = useThree((s) => s.camera);
  const { claimed } = useProgress();
  const [settled, setSettled] = useState(false);
  const waited = useRef(0);
  const facing = useRef(new THREE.Vector3());
  const onFoot = status === "onfoot";
  const won = status === "victory" || onFoot;

  const places = useRef<{ car: At; potions: At; key: At; spawn: { x: number; z: number; lookAt: [number, number, number] } } | null>(null);
  if (settled && !places.current) {
    const { angle, r } = sim.car;
    const stand = r > 10.9 ? r - 1.9 : r + 1.9;
    const key = spot(angle + 7 / 10.9, 10.9);
    places.current = {
      car: spot(angle, r),
      potions: spot(angle + 4.2 / 10.9, 10.9),
      key,
      spawn: { ...spot(angle, stand), lookAt: [key.x, 1, key.z] },
    };
  }
  const here = places.current;

  useEffect(() => {
    if (won) progress.mark("room2Cleared");
  }, [won]);

  const potionsLeft = !claimed.room2Potions;
  const keyLeft = !claimed.specialKey;

  useFrame((_, delta) => {
    if (!won || !active) return;
    if (!settled) {
      waited.current += Math.min(delta, 0.05);
      if (waited.current >= VICTORY_SECONDS) setSettled(true);
      return;
    }
    if (!onFoot) return room2.look("leave");
    if (!here) return;
    camera.getWorldDirection(facing.current);
    const { x, z } = camera.position;
    const f = facing.current;
    const near = (p: At, reach = 2.2) => canUse(x, z, f.x, f.z, p.x, p.z, reach);
    room2.look(
      potionsLeft && near(here.potions) ? "potions"
        : keyLeft && near(here.key) ? "specialKey"
          : !potionsLeft && !keyLeft && near(GATE, 2.6) ? "gate"
            : null,
    );
  });

  useEffect(() => {
    if (!active || !won) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyE" || e.repeat) return;
      const { focus } = room2.get();
      if (focus === "leave") {
        sound.carDoor();
        room2.leaveCar();
      } else if (focus === "potions" && progress.takeRoom2Potions(ROOM2_POTIONS)) {
        sound.pickup();
        room2.note(`${ROOM2_POTIONS} health potions added to your bag`);
      } else if (focus === "specialKey" && progress.takeSpecialKey()) {
        sound.solved();
        room2.note("The Special Key is in your bag. Its door is not here.");
      } else if (focus === "gate" && !enterRoom3()) {
        sound.doorLocked();
        room2.note("The way to the third room is still sealed.");
      }
      room2.look(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, won]);

  useEffect(() => {
    if (!onFoot || !active) return;
    const id = window.setTimeout(() => {
      if (document.pointerLockElement) document.dispatchEvent(new Event("pointerlockchange"));
    }, 60);
    return () => window.clearTimeout(id);
  }, [onFoot, active]);

  const keepOnTrack = (position: THREE.Vector3) => {
    if (here) {
      const out = pushOut(position.x, position.z, here.car.x, here.car.z, 1.6);
      position.x = out.x;
      position.z = out.z;
    }
    const r = Math.hypot(position.x, position.z);
    const kept = clamp(r, MIN_R - 0.3, MAX_R + 0.4);
    if (r > 0 && kept !== r) {
      position.x *= kept / r;
      position.z *= kept / r;
    }
  };

  if (!won) return null;
  return (
    <>
      <hemisphereLight args={["#ffe9c2", "#4a3a5a", 0.7]} />
      {here && potionsLeft && (
        <Pickup at={here.potions} color="#ff5a74" label="potions">
          <Potions />
        </Pickup>
      )}
      {here && keyLeft && (
        <Pickup at={here.key} color="#ffd25a" label="special key">
          <SpecialKey />
        </Pickup>
      )}
      {here && !potionsLeft && !keyLeft && (
        <group position={[GATE.x, 0, GATE.z]}>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.8, 1.05, 40]} />
            <meshBasicMaterial color="#7fe0d0" toneMapped={false} />
          </mesh>
          <pointLight position={[0, 1.8, 0]} color="#7fe0d0" intensity={14} distance={7} />
        </group>
      )}
      {onFoot && here && (
        <FpsControls active={active} bounds={BOUNDS} floorAt={floorAt} spawn={here.spawn} onFrame={keepOnTrack} />
      )}
    </>
  );
}
