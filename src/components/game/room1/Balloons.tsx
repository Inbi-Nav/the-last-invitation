import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type Ref,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const POOL = 12;
const SHARDS = 160;
const RADIUS = 0.24;
const AIM_RADIUS = RADIUS * 1.35;
const REACH = 0.5;
const COLORS = ["#c3121f", "#b8420c", "#6d158f", "#0f7a4a", "#c99a12"];

export interface BalloonsHandle {
  spawn(from: THREE.Vector3, speed: number): void;
  shoot(): boolean;
  clear(): void;
}

interface Balloon {
  alive: boolean;
  age: number;
  speed: number;
  phase: number;
  velocity: THREE.Vector3;
}

interface Shard {
  life: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  spin: number;
}

function faceTexture(color: string) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = color;
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#12040a";
  for (const x of [108, 148]) {
    g.beginPath();
    g.ellipse(x, 100, 9, 15, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "#12040a";
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(90, 142);
  g.quadraticCurveTo(128, 200, 166, 142);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default function Balloons({
  paused,
  onReach,
  onPop,
  ref,
}: {
  paused: boolean;
  onReach: () => void;
  onPop: () => void;
  ref: Ref<BalloonsHandle>;
}) {
  const camera = useThree((s) => s.camera);
  const groups = useRef<Array<THREE.Group | null>>([]);
  const shardMesh = useRef<THREE.InstancedMesh>(null);
  const nextShard = useRef(0);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const textures = useMemo(() => COLORS.map(faceTexture), []);
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);

  const balloons = useMemo<Balloon[]>(
    () =>
      Array.from({ length: POOL }, () => ({
        alive: false,
        age: 0,
        speed: 0,
        phase: 0,
        velocity: new THREE.Vector3(),
      })),
    [],
  );
  const shards = useMemo<Shard[]>(
    () =>
      Array.from({ length: SHARDS }, () => ({
        life: 0,
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        spin: 0,
      })),
    [],
  );
  const tmp = useMemo(
    () => ({
      v: new THREE.Vector3(),
      centre: new THREE.Vector3(),
      dummy: new THREE.Object3D(),
      color: new THREE.Color(),
    }),
    [],
  );

  useEffect(() => {
    const mesh = shardMesh.current;
    if (!mesh) return;
    tmp.dummy.scale.setScalar(0);
    tmp.dummy.updateMatrix();
    for (let i = 0; i < SHARDS; i++) {
      mesh.setMatrixAt(i, tmp.dummy.matrix);
      mesh.setColorAt(i, tmp.color.set("#c3121f"));
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [tmp]);

  const remove = (i: number) => {
    balloons[i].alive = false;
    const g = groups.current[i];
    if (g) g.visible = false;
  };

  const burst = (at: THREE.Vector3, color: string) => {
    const mesh = shardMesh.current;
    if (!mesh) return;
    for (let n = 0; n < 26; n++) {
      const i = nextShard.current++ % SHARDS;
      const s = shards[i];
      s.life = 0.5 + Math.random() * 0.35;
      s.position.copy(at);
      s.velocity.randomDirection().multiplyScalar(1.2 + Math.random() * 2.2);
      s.spin = Math.random() * 12;
      mesh.setColorAt(i, tmp.color.set(color));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };

  useImperativeHandle(ref, () => ({
    spawn(from, speed) {
      const i = balloons.findIndex((b) => !b.alive);
      const g = groups.current[i];
      if (i < 0 || !g) return;
      const b = balloons[i];
      b.alive = true;
      b.age = 0;
      b.speed = speed;
      b.phase = Math.random() * Math.PI * 2;
      b.velocity
        .copy(camera.position)
        .sub(from)
        .normalize()
        .add(tmp.v.set((Math.random() - 0.5) * 1.2, 0.35, 0))
        .setLength(speed);
      g.position.copy(from);
      g.scale.setScalar(0.2);
      g.visible = true;
    },
    shoot() {
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      let best = -1;
      let distance = Infinity;
      for (let i = 0; i < POOL; i++) {
        const g = groups.current[i];
        if (!balloons[i].alive || !g) continue;
        const sphere = new THREE.Sphere(g.position, AIM_RADIUS * g.scale.x);
        const point = raycaster.ray.intersectSphere(sphere, tmp.v);
        if (!point) continue;
        const d = point.distanceTo(raycaster.ray.origin);
        if (d < distance) {
          distance = d;
          best = i;
        }
      }
      if (best < 0) return false;
      burst(groups.current[best]!.position, COLORS[best % COLORS.length]);
      remove(best);
      onPop();
      return true;
    },
    clear() {
      for (let i = 0; i < POOL; i++) remove(i);
    },
  }));

  useFrame((_, delta) => {
    const dt = paused ? 0 : Math.min(delta, 0.05);
    if (dt === 0) return;

    for (let i = 0; i < POOL; i++) {
      const b = balloons[i];
      const g = groups.current[i];
      if (!b.alive || !g) continue;
      b.age += dt;
      tmp.centre.copy(camera.position);
      tmp.centre.y -= 0.12;
      tmp.v.copy(tmp.centre).sub(g.position).setLength(b.speed);
      b.velocity.lerp(tmp.v, Math.min(1, dt * (1.4 + b.age)));
      g.position.addScaledVector(b.velocity, dt);
      g.position.y += Math.sin(b.age * 5 + b.phase) * 0.12 * dt;
      g.scale.setScalar(Math.min(1, 0.2 + b.age * 3));
      g.rotation.y = Math.atan2(
        camera.position.x - g.position.x,
        camera.position.z - g.position.z,
      );
      g.rotation.z = Math.sin(b.age * 3.5 + b.phase) * 0.18;

      if (g.position.distanceTo(tmp.centre) < REACH) {
        burst(tmp.v.copy(g.position), COLORS[i % COLORS.length]);
        remove(i);
        onReach();
      } else if (b.age > 14) {
        remove(i);
      }
    }

    const mesh = shardMesh.current;
    if (!mesh) return;
    for (let i = 0; i < SHARDS; i++) {
      const s = shards[i];
      if (s.life > 0) {
        s.life -= dt;
        s.velocity.y -= 5 * dt;
        s.position.addScaledVector(s.velocity, dt);
        tmp.dummy.position.copy(s.position);
        tmp.dummy.rotation.set(s.life * s.spin, s.life * s.spin * 0.7, 0);
        tmp.dummy.scale.setScalar(Math.max(0, Math.min(1, s.life * 2.5)));
      } else {
        tmp.dummy.scale.setScalar(0);
      }
      tmp.dummy.updateMatrix();
      mesh.setMatrixAt(i, tmp.dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      {Array.from({ length: POOL }, (_, i) => (
        <group
          key={i}
          visible={false}
          ref={(g) => {
            groups.current[i] = g;
          }}
        >
          <mesh scale={[1, 1.22, 1]}>
            <sphereGeometry args={[RADIUS, 24, 18]} />
            <meshStandardMaterial
              map={textures[i % COLORS.length]}
              emissiveMap={textures[i % COLORS.length]}
              emissive="#ffffff"
              emissiveIntensity={0.28}
              roughness={0.22}
              metalness={0.1}
            />
          </mesh>
          <mesh position={[0, -RADIUS * 1.28, 0]}>
            <coneGeometry args={[0.045, 0.07, 8]} />
            <meshStandardMaterial color={COLORS[i % COLORS.length]} />
          </mesh>
          <mesh position={[0, -RADIUS * 1.28 - 0.22, 0]}>
            <cylinderGeometry args={[0.004, 0.004, 0.4, 4]} />
            <meshBasicMaterial color="#8d8478" />
          </mesh>
        </group>
      ))}
      <instancedMesh
        ref={shardMesh}
        args={[undefined, undefined, SHARDS]}
        frustumCulled={false}
      >
        <planeGeometry args={[0.07, 0.05]} />
        <meshBasicMaterial side={THREE.DoubleSide} />
      </instancedMesh>
    </>
  );
}
