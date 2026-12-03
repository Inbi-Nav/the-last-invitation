import { useMemo } from "react";
import * as THREE from "three";
import { scenePalette } from "./palette";
import { BUFFETS } from "./rules";

type V3 = [number, number, number];

function Cake({ position, tiers = 3 }: { position: V3; tiers?: number }) {
  const p = scenePalette();
  return (
    <group position={position}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.03, 20]} />
        <meshStandardMaterial color={p.gold} metalness={0.7} roughness={0.3} />
      </mesh>
      {Array.from({ length: tiers }, (_, i) => (
        <group key={i}>
          <mesh position={[0, 0.13 + i * 0.22, 0]}>
            <cylinderGeometry
              args={[0.34 - i * 0.09, 0.34 - i * 0.09, 0.2, 20]}
            />
            <meshStandardMaterial
              color={i % 2 ? p.rose : p.ivory}
              roughness={0.6}
            />
          </mesh>
          <mesh position={[0, 0.235 + i * 0.22, 0]}>
            <torusGeometry args={[0.34 - i * 0.09, 0.018, 6, 20]} />
            <meshStandardMaterial color={p.gold} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.17 + tiers * 0.22, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.12, 6]} />
        <meshStandardMaterial color={p.ivory} />
      </mesh>
      <mesh position={[0, 0.25 + tiers * 0.22, 0]}>
        <sphereGeometry args={[0.025, 6, 4]} />
        <meshBasicMaterial color={p.flame} />
      </mesh>
    </group>
  );
}

function Platter({ position, kind }: { position: V3; kind: number }) {
  const p = scenePalette();
  const fruit = [p.rose, p.gold, p.teal, p.violet, p.wine];
  return (
    <group position={position}>
      <mesh position={[0, 0.015, 0]}>
        <cylinderGeometry args={[0.28, 0.24, 0.03, 18]} />
        <meshStandardMaterial
          color={kind % 2 ? p.ivory : p.gold}
          metalness={kind % 2 ? 0.1 : 0.6}
          roughness={0.4}
        />
      </mesh>
      {kind % 3 === 0 &&
        Array.from({ length: 9 }, (_, i) => (
          <mesh
            key={i}
            position={[
              Math.sin(i * 2.4) * (0.06 + (i % 3) * 0.06),
              0.07 + (i < 3 ? 0.06 : 0),
              Math.cos(i * 2.4) * (0.06 + (i % 3) * 0.06),
            ]}
          >
            <sphereGeometry args={[0.05, 8, 6]} />
            <meshStandardMaterial
              color={fruit[i % fruit.length] ?? p.rose}
              roughness={0.4}
            />
          </mesh>
        ))}
      {kind % 3 === 1 &&
        Array.from({ length: 8 }, (_, i) => (
          <mesh
            key={i}
            position={[
              Math.sin((i / 8) * Math.PI * 2) * 0.16,
              0.05,
              Math.cos((i / 8) * Math.PI * 2) * 0.16,
            ]}
          >
            <cylinderGeometry args={[0.04, 0.045, 0.05, 10]} />
            <meshStandardMaterial
              color={i % 2 ? p.rose : p.wood}
              roughness={0.8}
            />
          </mesh>
        ))}
      {kind % 3 === 2 && (
        <>
          <mesh position={[0, 0.1, 0]} scale={[1.3, 0.7, 0.9]}>
            <sphereGeometry args={[0.13, 12, 8]} />
            <meshStandardMaterial color={p.wood} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.2, 0]} rotation={[0, 0, 0.3]}>
            <coneGeometry args={[0.04, 0.12, 5]} />
            <meshStandardMaterial color={p.teal} />
          </mesh>
        </>
      )}
    </group>
  );
}

function Goblet({ position, color }: { position: V3; color: THREE.Color }) {
  const p = scenePalette();
  return (
    <group position={position}>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.008, 0.035, 0.12, 6]} />
        <meshStandardMaterial color={p.gold} metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.045, 0.02, 0.09, 10]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.2}
          transparent
          opacity={0.85}
        />
      </mesh>
    </group>
  );
}

function Vase({ position }: { position: V3 }) {
  const p = scenePalette();
  const blooms = [p.rose, p.ivory, p.violet, p.gold, p.rose, p.ivory, p.wine];
  return (
    <group position={position}>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.1, 0.07, 0.3, 12]} />
        <meshStandardMaterial color={p.gold} metalness={0.7} roughness={0.3} />
      </mesh>
      {blooms.map((c, i) => (
        <mesh
          key={i}
          position={[
            Math.sin(i * 2.1) * 0.12,
            0.38 + (i % 3) * 0.06,
            Math.cos(i * 2.1) * 0.12,
          ]}
        >
          <sphereGeometry args={[0.065, 8, 6]} />
          <meshStandardMaterial color={c} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function BuffetTable({
  cx,
  cz,
  w,
  d,
  rotation,
}: {
  cx: number;
  cz: number;
  w: number;
  d: number;
  rotation: number;
}) {
  const p = scenePalette();
  const items = Math.max(2, Math.floor(w / 0.75));
  const drinks = [p.wine, p.rose, p.teal, p.gold];
  return (
    <group
      position={[cx, 0, cz]}
      rotation={[0, rotation, 0]}
      name="Buffet table"
    >
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[w, 0.9, d]} />
        <meshStandardMaterial color={p.ivory} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.6, d / 2 + 0.005]}>
        <planeGeometry args={[w, 0.25]} />
        <meshStandardMaterial color={p.wine} roughness={0.8} />
      </mesh>
      {Array.from({ length: Math.floor(w / 0.5) }, (_, i) => (
        <mesh
          key={i}
          position={[-w / 2 + 0.25 + i * 0.5, 0.5, d / 2 + 0.01]}
          rotation={[0, 0, 0]}
        >
          <circleGeometry args={[0.1, 3]} />
          <meshStandardMaterial color={p.gold} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, 0.905, 0]}>
        <boxGeometry args={[w * 0.92, 0.01, d * 0.35]} />
        <meshStandardMaterial color={p.wine} />
      </mesh>
      <group position={[0, 0.91, 0]}>
        {Array.from({ length: items }, (_, i) => {
          const x = -w / 2 + ((i + 0.5) / items) * w;
          if (i === Math.floor(items / 2))
            return <Cake key={i} position={[x, 0, 0]} />;
          if (i === 0 || i === items - 1)
            return <Vase key={i} position={[x, 0, -d * 0.2]} />;
          return (
            <Platter
              key={i}
              position={[x, 0, (i % 2 ? 1 : -1) * d * 0.15]}
              kind={i}
            />
          );
        })}
        {Array.from({ length: items * 2 }, (_, i) => (
          <Goblet
            key={`g${i}`}
            position={[
              -w / 2 + 0.2 + (i / (items * 2)) * (w - 0.4),
              0,
              d * 0.36,
            ]}
            color={drinks[i % drinks.length] ?? p.wine}
          />
        ))}
      </group>
    </group>
  );
}

function Garlands() {
  const p = scenePalette();
  const flags = useMemo(() => {
    const out: { pos: V3; rot: number; c: THREE.Color }[] = [];
    const colors = [p.gold, p.rose, p.teal, p.violet, p.ivory];
    for (const [ax, az, bx, bz] of [
      [-11.5, -3, 11.5, -3],
      [-11.5, -10, 11.5, -10],
      [-11.5, -17, 11.5, -17],
      [-11.5, -3, -11.5, -19],
      [11.5, -3, 11.5, -19],
    ] as const) {
      const n = 26;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        out.push({
          pos: [
            ax + (bx - ax) * t,
            7.2 - Math.sin(t * Math.PI) * 1.2,
            az + (bz - az) * t,
          ],
          rot: Math.atan2(bx - ax, bz - az) + Math.PI / 2,
          c: colors[out.length % colors.length] ?? p.gold,
        });
      }
    }
    return out;
  }, [p]);
  return (
    <>
      {flags.map((f, i) => (
        <mesh key={i} position={f.pos} rotation={[0, f.rot, Math.PI]}>
          <circleGeometry args={[0.28, 3]} />
          <meshStandardMaterial
            color={f.c}
            side={THREE.DoubleSide}
            roughness={0.7}
          />
        </mesh>
      ))}
    </>
  );
}

function BalloonArch({ position }: { position: V3 }) {
  const p = scenePalette();
  const colors = [p.gold, p.ivory, p.rose];
  return (
    <group position={position}>
      {Array.from({ length: 30 }, (_, i) => {
        const a = (i / 29) * Math.PI;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 3.2, Math.sin(a) * 3.2, (i % 2) * 0.15]}
          >
            <sphereGeometry args={[0.32, 10, 8]} />
            <meshStandardMaterial
              color={colors[i % 3] ?? p.gold}
              roughness={0.25}
              metalness={0.25}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export function BallroomDecorations() {
  const p = scenePalette();
  return (
    <>
      {BUFFETS.map((b, i) => (
        <BuffetTable
          key={i}
          cx={(b.x1 + b.x2) / 2}
          cz={(b.z1 + b.z2) / 2}
          w={b.alongX ? b.x2 - b.x1 : b.z2 - b.z1}
          d={b.alongX ? b.z2 - b.z1 : b.x2 - b.x1}
          rotation={b.alongX ? 0 : b.x1 < 0 ? Math.PI / 2 : -Math.PI / 2}
        />
      ))}
      <Garlands />
      <BalloonArch position={[0, 0, -18.6]} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Vase position={[s * 3.6, 0, -2.6]} />
          <mesh position={[s * 3.6, 0.0, -2.6]} scale={[2.4, 2.4, 2.4]}>
            <cylinderGeometry args={[0.1, 0.12, 0.04, 10]} />
            <meshStandardMaterial color={p.stone} />
          </mesh>
        </group>
      ))}
      <pointLight
        position={[-10, 2.5, -10]}
        color={p.flame}
        intensity={18}
        distance={9}
      />
      <pointLight
        position={[10, 2.5, -10]}
        color={p.flame}
        intensity={18}
        distance={9}
      />
      <pointLight
        position={[0, 2.5, -17.5]}
        color={p.flame}
        intensity={14}
        distance={8}
      />
    </>
  );
}
