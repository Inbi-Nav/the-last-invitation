type V3 = [number, number, number];

const BONE = "#b9ac8c";
const DARK = "#0d0806";

function Bone({
  position,
  length,
  rotation = [0, 0, 0],
  radius = 0.028,
}: {
  position: V3;
  length: number;
  rotation?: V3;
  radius?: number;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <cylinderGeometry args={[radius * 0.75, radius * 0.75, length, 6]} />
        <meshStandardMaterial color={BONE} roughness={0.8} />
      </mesh>
      {[-1, 1].map((end) => (
        <mesh key={end} position={[0, (end * length) / 2, 0]}>
          <sphereGeometry args={[radius * 1.25, 8, 6]} />
          <meshStandardMaterial color={BONE} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

export function Skull({
  position,
  rotation = [0, 0, 0],
}: {
  position: V3;
  rotation?: V3;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow scale={[1, 1.05, 1.1]}>
        <sphereGeometry args={[0.12, 16, 12]} />
        <meshStandardMaterial color={BONE} roughness={0.75} />
      </mesh>
      <mesh position={[0, -0.1, 0.05]}>
        <boxGeometry args={[0.12, 0.07, 0.11]} />
        <meshStandardMaterial color={BONE} roughness={0.8} />
      </mesh>
      {[-0.045, 0.045].map((x) => (
        <mesh key={x} position={[x, -0.005, 0.112]}>
          <sphereGeometry args={[0.032, 8, 8]} />
          <meshBasicMaterial color={DARK} />
        </mesh>
      ))}
      <mesh position={[0, -0.05, 0.127]} rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[0.016, 0.034, 3]} />
        <meshBasicMaterial color={DARK} />
      </mesh>
      <mesh position={[0, -0.105, 0.107]}>
        <boxGeometry args={[0.09, 0.006, 0.004]} />
        <meshBasicMaterial color={DARK} />
      </mesh>
    </group>
  );
}

export default function Skeleton({
  position,
  rotation = [0, 0, 0],
  headTilt = 0.35,
}: {
  position: V3;
  rotation?: V3;
  headTilt?: number;
}) {
  return (
    <group position={position} rotation={rotation}>
      <Bone position={[0, 0.42, 0]} length={0.56} />
      {[0.46, 0.53, 0.6, 0.67].map((y, i) => (
        <mesh
          key={y}
          position={[0, y, 0.07]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[1, 0.75, 1]}
          castShadow
        >
          <torusGeometry args={[0.12 + (i % 3) * 0.012, 0.012, 5, 18]} />
          <meshStandardMaterial color={BONE} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.14, 0.02]} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[0.11, 0.035, 6, 14]} />
        <meshStandardMaterial color={BONE} roughness={0.85} />
      </mesh>
      <Skull position={[0.02, 0.86, 0.06]} rotation={[0.3, 0.1, headTilt]} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Bone
            position={[s * 0.1, 0.72, 0]}
            length={0.16}
            rotation={[0, 0, Math.PI / 2]}
          />
          <Bone
            position={[s * 0.22, 0.56, 0.02]}
            length={0.32}
            rotation={[0, 0, s * 0.25]}
          />
          <Bone
            position={[s * 0.28, 0.27, 0.12]}
            length={0.32}
            rotation={[-0.7, 0, s * 0.1]}
          />
          <Bone
            position={[s * 0.14, 0.1, 0.27]}
            length={0.46}
            rotation={[Math.PI / 2, 0, -s * 0.28]}
            radius={0.034}
          />
          <Bone
            position={[s * 0.22, 0.07, 0.72]}
            length={0.42}
            rotation={[Math.PI / 2, 0, -s * 0.12]}
          />
          <mesh position={[s * 0.25, 0.06, 0.97]}>
            <boxGeometry args={[0.07, 0.035, 0.14]} />
            <meshStandardMaterial color={BONE} roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
