import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scenePalette } from "./palette";
import { loadClown, type ClownAsset } from "../room1/loadClown";
import { loadGhost, type GhostAsset } from "../room3/loadGhost";

function CelebratingClown({ celebrating }: { celebrating: boolean }) {
  const [asset, setAsset] = useState<ClownAsset | null>(null);
  const root = useRef<THREE.Group>(null);
  const mixer = useRef<THREE.AnimationMixer | null>(null);
  useEffect(() => {
    let alive = true;
    void loadClown().then((a) => alive && setAsset(a));
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!asset) return;
    const m = new THREE.AnimationMixer(asset.model);
    mixer.current = m;
    const clip =
      asset.clips.find((c) => c.name === (celebrating ? "laugh" : "idle")) ??
      asset.clips[0];
    if (clip) m.clipAction(clip).setLoop(THREE.LoopRepeat, Infinity).play();
    return () => {
      m.stopAllAction();
      mixer.current = null;
    };
  }, [asset, celebrating]);
  useFrame(({ clock, camera }, dt) => {
    mixer.current?.update(Math.min(dt, 0.05));
    const g = root.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.position.y = celebrating ? Math.abs(Math.sin(t * 4)) * 0.25 : 0;
    g.rotation.y =
      Math.atan2(camera.position.x - 2.2, camera.position.z + 9) +
      (celebrating ? Math.sin(t * 2) * 0.3 : 0);
    if (celebrating)
      for (const face of asset?.faces ?? []) {
        const d = face.morphTargetDictionary,
          inf = face.morphTargetInfluences;
        if (!d || !inf) continue;
        for (const k of ["Mouth_Smile_L", "Mouth_Smile_R"])
          if (d[k] !== undefined) inf[d[k]] = 1;
        if (d["Jaw_Open"] !== undefined)
          inf[d["Jaw_Open"]] = 0.4 + Math.abs(Math.sin(t * 5)) * 0.4;
      }
  });
  if (!asset) return null;
  return (
    <group position={[2.2, 0, -9]} name="Celebrating clown">
      <group ref={root}>
        <primitive
          object={asset.model}
          scale={asset.scale}
          position-y={asset.offsetY}
        />
      </group>
    </group>
  );
}

function CelebratingGhostClown({ celebrating }: { celebrating: boolean }) {
  const [asset, setAsset] = useState<GhostAsset | null>(null);
  const root = useRef<THREE.Group>(null);
  useEffect(() => {
    let alive = true;
    void loadGhost().then((a) => alive && setAsset(a));
    return () => {
      alive = false;
    };
  }, []);
  useFrame(({ clock, camera }) => {
    const g = root.current;
    if (!g || !asset) return;
    const t = clock.elapsedTime;
    g.position.y = 0.2 + Math.sin(t * (celebrating ? 3 : 1)) * 0.15;
    g.rotation.y = Math.atan2(camera.position.x + 2.4, camera.position.z + 13);
    const lift = celebrating ? 2.2 + Math.sin(t * 6) * 0.4 : 0;
    asset.pose.left.value = lift;
    asset.pose.right.value = celebrating ? 2.2 - Math.sin(t * 6) * 0.4 : 0;
  });
  if (!asset?.geometry) return null;
  return (
    <group position={[-2.4, 0, -13]} name="Celebrating ghost clown">
      <group ref={root} scale={0.75}>
        <mesh geometry={asset.geometry} material={asset.material} castShadow />
      </group>
    </group>
  );
}

type V3 = [number, number, number];
type Hat = "cone" | "top" | "crown" | "bow";
interface GhostSpec {
  position: V3;
  hat: Hat;
  tint: "ivory" | "teal" | "rose" | "violet" | "gold";
  move: "wave" | "clap" | "dance" | "cheer";
  scale: number;
}
const GHOSTS: GhostSpec[] = [
  {
    position: [0, 0, -11],
    hat: "top",
    tint: "ivory",
    move: "wave",
    scale: 1.25,
  },
  {
    position: [-3.8, 0, -4.5],
    hat: "cone",
    tint: "teal",
    move: "cheer",
    scale: 1,
  },
  {
    position: [4, 0, -6.3],
    hat: "cone",
    tint: "rose",
    move: "clap",
    scale: 0.95,
  },
  {
    position: [-5.1, 0, -12],
    hat: "crown",
    tint: "gold",
    move: "dance",
    scale: 1.05,
  },
  {
    position: [5.3, 0, -11.5],
    hat: "bow",
    tint: "violet",
    move: "wave",
    scale: 0.9,
  },
  {
    position: [-3.9, 0, -9.2],
    hat: "cone",
    tint: "ivory",
    move: "clap",
    scale: 0.85,
  },
  {
    position: [3.2, 0, -15.5],
    hat: "top",
    tint: "teal",
    move: "dance",
    scale: 1,
  },
  {
    position: [-3, 0, -16],
    hat: "bow",
    tint: "rose",
    move: "cheer",
    scale: 0.95,
  },
  {
    position: [6.6, 0, -4],
    hat: "crown",
    tint: "ivory",
    move: "clap",
    scale: 0.8,
  },
  {
    position: [-6.6, 0, -6.5],
    hat: "cone",
    tint: "violet",
    move: "dance",
    scale: 0.9,
  },
];

function ghostBody() {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const y = 0.15 + t * 1.25;
    const r =
      t > 0.78
        ? Math.sqrt(Math.max(0, 1 - ((t - 0.78) / 0.22) ** 2)) * 0.45
        : 0.45 + (0.78 - t) * 0.12;
    pts.push(new THREE.Vector2(Math.max(r, 0.001), y));
  }
  const geo = new THREE.LatheGeometry(pts, 28);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < 0.2) {
      const a = Math.atan2(pos.getZ(i), pos.getX(i));
      pos.setY(i, pos.getY(i) - 0.1 * (0.5 + 0.5 * Math.sin(a * 7)));
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function PartyGhost({
  spec,
  index,
  celebrating,
  body,
}: {
  spec: GhostSpec;
  index: number;
  celebrating: boolean;
  body: THREE.BufferGeometry;
}) {
  const p = scenePalette();
  const root = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const color = p[spec.tint];
  useFrame(({ clock, camera }) => {
    const g = root.current;
    if (!g) return;
    const t = clock.elapsedTime + index * 1.3;
    const energy = celebrating ? 1 : 0.3;
    g.position.y =
      0.25 +
      Math.sin(t * (celebrating ? 3 : 1.2)) * 0.12 * (celebrating ? 1.5 : 1);
    const face = Math.atan2(
      camera.position.x - spec.position[0],
      camera.position.z - spec.position[2],
    );
    g.rotation.y =
      spec.move === "dance" && celebrating
        ? face + Math.sin(t * 2.5) * 0.8
        : face;
    g.rotation.z = Math.sin(t * 2) * 0.08 * energy;
    const l = left.current,
      r = right.current;
    if (l && r) {
      if (!celebrating) {
        l.rotation.z = 0.5 + Math.sin(t) * 0.05;
        r.rotation.z = -0.5 - Math.sin(t) * 0.05;
        l.rotation.y = r.rotation.y = 0;
      } else if (spec.move === "wave") {
        l.rotation.z = 0.6;
        r.rotation.z = -2.4 + Math.sin(t * 8) * 0.4;
      } else if (spec.move === "clap") {
        const c = (1 + Math.sin(t * 10)) * 0.35;
        l.rotation.z = 1.2;
        r.rotation.z = -1.2;
        l.rotation.y = -0.9 - c;
        r.rotation.y = 0.9 + c;
      } else if (spec.move === "cheer") {
        l.rotation.z = 2.5 + Math.sin(t * 6) * 0.25;
        r.rotation.z = -2.5 - Math.sin(t * 6) * 0.25;
      } else {
        l.rotation.z = 1.4 + Math.sin(t * 4) * 0.9;
        r.rotation.z = -1.4 + Math.sin(t * 4) * 0.9;
      }
    }
    if (mouth.current)
      mouth.current.scale.y = celebrating
        ? 1 + Math.abs(Math.sin(t * 5)) * 0.8
        : 0.6;
  });
  const hatColor =
    spec.hat === "top"
      ? p.dark
      : spec.hat === "crown"
        ? p.gold
        : spec.tint === "rose"
          ? p.teal
          : p.rose;
  return (
    <group position={spec.position} scale={spec.scale} name="Party ghost">
      <group ref={root}>
        <mesh geometry={body}>
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={0.35}
            transparent
            opacity={0.88}
            roughness={0.5}
            side={THREE.DoubleSide}
          />
        </mesh>
        {[-0.14, 0.14].map((x) => (
          <mesh key={x} position={[x, 1.13, 0.39]} scale={[1, 1.4, 0.5]}>
            <sphereGeometry args={[0.065, 10, 8]} />
            <meshBasicMaterial color={p.dark} />
          </mesh>
        ))}
        {[-0.26, 0.26].map((x) => (
          <mesh key={`c${x}`} position={[x, 1.0, 0.36]} scale={[1, 0.6, 0.3]}>
            <sphereGeometry args={[0.06, 8, 6]} />
            <meshBasicMaterial color={p.rose} transparent opacity={0.7} />
          </mesh>
        ))}
        <mesh ref={mouth} position={[0, 0.95, 0.41]} rotation={[0, 0, Math.PI]}>
          <circleGeometry args={[0.08, 12, 0, Math.PI]} />
          <meshBasicMaterial color={p.dark} side={THREE.DoubleSide} />
        </mesh>
        {(
          [
            [-1, left],
            [1, right],
          ] as const
        ).map(([side, ref]) => (
          <group key={side} ref={ref} position={[side * 0.42, 0.85, 0]}>
            <mesh position={[0, -0.22, 0]}>
              <capsuleGeometry args={[0.07, 0.3, 4, 8]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.35}
                transparent
                opacity={0.88}
              />
            </mesh>
          </group>
        ))}
        <group
          position={[0, 1.58, 0]}
          rotation={[0, 0, spec.hat === "cone" ? 0.15 : 0]}
        >
          {spec.hat === "cone" && (
            <>
              <mesh position={[0, 0.18, 0]}>
                <coneGeometry args={[0.17, 0.42, 14]} />
                <meshStandardMaterial color={hatColor} roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.41, 0]}>
                <sphereGeometry args={[0.05, 8, 6]} />
                <meshStandardMaterial color={p.gold} />
              </mesh>
            </>
          )}
          {spec.hat === "top" && (
            <>
              <mesh position={[0, -0.02, 0]}>
                <cylinderGeometry args={[0.3, 0.3, 0.03, 18]} />
                <meshStandardMaterial color={hatColor} />
              </mesh>
              <mesh position={[0, 0.17, 0]}>
                <cylinderGeometry args={[0.19, 0.19, 0.36, 18]} />
                <meshStandardMaterial color={hatColor} />
              </mesh>
              <mesh position={[0, 0.05, 0]}>
                <cylinderGeometry args={[0.195, 0.195, 0.06, 18]} />
                <meshStandardMaterial color={p.gold} metalness={0.5} />
              </mesh>
            </>
          )}
          {spec.hat === "crown" && (
            <>
              <mesh position={[0, 0.05, 0]}>
                <cylinderGeometry args={[0.19, 0.19, 0.12, 14, 1, true]} />
                <meshStandardMaterial
                  color={hatColor}
                  metalness={0.7}
                  roughness={0.3}
                  side={THREE.DoubleSide}
                />
              </mesh>
              {Array.from({ length: 6 }, (_, i) => (
                <mesh
                  key={i}
                  position={[
                    Math.sin((i / 6) * Math.PI * 2) * 0.18,
                    0.16,
                    Math.cos((i / 6) * Math.PI * 2) * 0.18,
                  ]}
                >
                  <coneGeometry args={[0.04, 0.1, 4]} />
                  <meshStandardMaterial
                    color={hatColor}
                    metalness={0.7}
                    roughness={0.3}
                  />
                </mesh>
              ))}
            </>
          )}
          {spec.hat === "bow" &&
            [-1, 1].map((s) => (
              <mesh
                key={s}
                position={[s * 0.1, -0.02, 0.1]}
                rotation={[0, 0, s * 0.5]}
                scale={[1.4, 0.8, 0.5]}
              >
                <sphereGeometry args={[0.08, 8, 6]} />
                <meshStandardMaterial color={hatColor} />
              </mesh>
            ))}
        </group>
      </group>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.4, 16]} />
        <meshBasicMaterial color={p.dark} transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

export default function Guests({
  celebrating,
  onLoaded,
}: {
  celebrating: boolean;
  onLoaded?: () => void;
}) {
  const body = useMemo(ghostBody, []);
  useEffect(() => {
    onLoaded?.();
  }, [onLoaded]);
  return (
    <>
      <CelebratingClown celebrating={celebrating} />
      <CelebratingGhostClown celebrating={celebrating} />
      {GHOSTS.map((spec, i) => (
        <PartyGhost
          key={i}
          spec={spec}
          index={i}
          celebrating={celebrating}
          body={body}
        />
      ))}
    </>
  );
}
export function preloadGuests() {
  void loadClown();
  void loadGhost();
}
