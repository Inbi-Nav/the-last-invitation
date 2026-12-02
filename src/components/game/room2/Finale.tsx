import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { sound } from "../../../audio/SoundEngine";
import { progress } from "../../../game/progress/store";
import { canUse } from "../../../game/room1/loot";
import type { Sim } from "../../../game/room2/sim";
import { room2, type Room2Status } from "../../../game/room2/store";
import { DOOR_SPOT, DOOR_YAW, spot } from "../../../game/room2/track";
import { fitScale, useItemPieces } from "../../inventory/itemPieces";
import AssetBoundary from "../../shared/AssetBoundary";
import { PUZZLE_MODEL, puzzlePiece, standUp } from "../../shared/props";
import { useProgress } from "../../shared/useProgress";
import DoorWalk from "../DoorWalk";
import ExitDoor from "../room1/ExitDoor";
import { VICTORY_SECONDS } from "./Driving";

export const ROOM2_POTIONS = 2;
type At = { x: number; z: number };
const DOOR: [number, number, number] = [DOOR_SPOT.x, 0, DOOR_SPOT.z];
const PATH = [14.6, 16.2, 17.8, 19.4];

function Gateway({ shown }: { shown: boolean }) {
  if (!shown) return null;
  return (
    <>
      <group position={DOOR} rotation={[0, DOOR_YAW, 0]}>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 1.35, 0, -0.1]}>
            <mesh position={[0, 1.6, 0]}>
              <boxGeometry args={[0.55, 3.2, 0.7]} />
              <meshStandardMaterial color="#2c2230" roughness={0.9} />
            </mesh>
            <mesh position={[0, 3.35, 0]}>
              <sphereGeometry args={[0.16, 14, 10]} />
              <meshBasicMaterial color="#d95cff" toneMapped={false} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 3.3, -0.1]}>
          <boxGeometry args={[3.25, 0.28, 0.7]} />
          <meshStandardMaterial color="#2c2230" roughness={0.9} />
        </mesh>
        <pointLight
          position={[0, 2.8, 1.6]}
          color="#c46bff"
          intensity={30}
          distance={10}
        />
      </group>
      {PATH.map((r) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[-r, 0.06, 0]}>
          <circleGeometry args={[0.22, 20]} />
          <meshBasicMaterial
            color="#d95cff"
            transparent
            opacity={0.8}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
}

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
  const prop = useMemo(
    () => standUp(puzzlePiece(scene, "specialKey")),
    [scene],
  );
  const scale = 0.8 / Math.max(prop.size.x, prop.size.y);
  return (
    <mesh
      geometry={prop.geometry}
      material={prop.material}
      scale={scale}
      position={[0, -(prop.size.y * scale) / 2, 0]}
    />
  );
}

function Pickup({
  at,
  color,
  label,
  children,
}: {
  at: At;
  color: string;
  label: string;
  children: ReactNode;
}) {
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
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.65}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>
      <pointLight
        position={[0, 1.6, 0]}
        color={color}
        intensity={7}
        distance={4}
      />
    </group>
  );
}

export default function Finale({
  sim,
  active,
  status,
  onEnterRoom3,
}: {
  sim: Sim;
  active: boolean;
  status: Room2Status;
  onEnterRoom3: () => void;
}) {
  const camera = useThree((s) => s.camera);
  const { claimed } = useProgress();
  const [settled, setSettled] = useState(false);
  const [doorShown, setDoorShown] = useState(false);
  const waited = useRef(0);
  const facing = useRef(new THREE.Vector3());
  const onFoot = status === "onfoot";
  const won =
    status === "victory" ||
    status === "exiting" ||
    onFoot ||
    status === "leaving";

  const places = useRef<{ potions: At; key: At } | null>(null);
  if (settled && !places.current) {
    const { angle } = sim.car;
    const along = (metres: number) => spot(angle + metres / 10.9, 10.9);
    places.current = { potions: along(4.2), key: along(7) };
  }
  const here = places.current;

  useEffect(() => {
    if (won) progress.mark("room2Cleared");
  }, [won]);

  const potionsLeft = !claimed.room2Potions;
  const keyLeft = !claimed.specialKey;

  useEffect(() => {
    if (!onFoot || potionsLeft || keyLeft || doorShown) return;
    setDoorShown(true);
    sound.doorReveal();
    room2.note(
      "A door has opened in the outer wall. Follow the violet lights.",
    );
  }, [onFoot, potionsLeft, keyLeft, doorShown]);

  useFrame((_, delta) => {
    if (!won || !active) return;
    if (!settled) {
      waited.current += Math.min(delta, 0.05);
      if (waited.current >= VICTORY_SECONDS && Math.abs(sim.car.speed) < 0.2)
        setSettled(true);
      return;
    }
    if (status === "victory") return room2.look("leave");
    if (!onFoot || !here) return;
    camera.getWorldDirection(facing.current);
    const { x, z } = camera.position;
    const f = facing.current;
    const near = (p: At, reach = 2.2) =>
      canUse(x, z, f.x, f.z, p.x, p.z, reach);
    room2.look(
      potionsLeft && near(here.potions)
        ? "potions"
        : keyLeft && near(here.key)
          ? "specialKey"
          : doorShown && near(DOOR_SPOT, 2.8)
            ? "door"
            : null,
    );
  });

  useEffect(() => {
    if (!active || !onFoot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyE" || e.repeat) return;
      const { focus } = room2.get();
      if (focus === "potions" && progress.takeRoom2Potions(ROOM2_POTIONS)) {
        sound.pickup();
        room2.note(`${ROOM2_POTIONS} health potions added to your bag`);
      } else if (focus === "specialKey" && progress.takeSpecialKey()) {
        sound.solved();
        room2.note(
          "The Mysterious Key is in your bag. Its door lies further in.",
        );
      } else if (focus === "door") {
        sound.doorCreak();
        room2.leaveRoom();
        return;
      } else return;
      room2.look(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, onFoot]);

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
        <Pickup at={here.key} color="#ffd25a" label="mysterious key">
          <SpecialKey />
        </Pickup>
      )}
      <Gateway shown={doorShown} />
      <AssetBoundary
        label="arena door"
        fallback={<FallbackDoor shown={doorShown} />}
      >
        <Suspense fallback={null}>
          <ExitDoor
            shown={doorShown}
            opening={status === "leaving"}
            position={DOOR}
            yaw={DOOR_YAW}
          />
        </Suspense>
      </AssetBoundary>
      {status === "leaving" && (
        <DoorWalk door={DOOR} yaw={DOOR_YAW} onDone={onEnterRoom3} />
      )}
    </>
  );
}

function FallbackDoor({ shown }: { shown: boolean }) {
  if (!shown) return null;
  return (
    <mesh
      position={[DOOR_SPOT.x, 1.4, DOOR_SPOT.z]}
      rotation={[0, DOOR_YAW, 0]}
    >
      <boxGeometry args={[1.3, 2.8, 0.15]} />
      <meshStandardMaterial color="#3a2018" emissive="#1a0b2a" />
    </mesh>
  );
}
