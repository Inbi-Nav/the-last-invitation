import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export default function RainField({
  count = 700,
  radius = 22,
  height = 16,
  opacity = 0.26,
  speed = 13,
}: {
  count?: number;
  radius?: number;
  height?: number;
  opacity?: number;
  speed?: number;
}) {
  const camera = useThree((s) => s.camera);

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(count * 2 * 3);
    const ends = new Float32Array(count * 2);
    const seeds = new Float32Array(count * 2);
    let s = 1234567;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < count; i++) {
      const x = (rnd() - 0.5) * 2 * radius;
      const y = rnd() * height;
      const z = (rnd() - 0.5) * 2 * radius;
      const seed = 0.75 + rnd() * 0.5;
      for (let v = 0; v < 2; v++) {
        positions.set([x, y, z], (i * 2 + v) * 3);
        ends[i * 2 + v] = v; // 0 = head, 1 = tail of the streak
        seeds[i * 2 + v] = seed;
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aEnd", new THREE.BufferAttribute(ends, 1));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    // The shader moves the drops, so the static bounds must not cull them.
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radius * 3);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uHeight: { value: height },
        uSpeed: { value: speed },
        uOpacity: { value: opacity },
      },
      vertexShader: `
        attribute float aEnd;
        attribute float aSeed;
        uniform float uTime;
        uniform float uHeight;
        uniform float uSpeed;
        varying float vFade;
        void main() {
          vec3 p = position;
          p.y = mod(p.y - uTime * uSpeed * aSeed, uHeight);
          p.y -= aEnd * 0.55;
          p.x += aEnd * 0.06;
          vFade = (1.0 - aEnd * 0.8) * smoothstep(0.0, 1.5, p.y) * smoothstep(uHeight, uHeight - 2.0, p.y);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying float vFade;
        void main() {
          gl_FragColor = vec4(0.66, 0.74, 0.88, vFade * uOpacity);
        }
      `,
    });
    return { geometry, material };
  }, [count, radius, height, opacity, speed]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  const group = useMemo(() => new THREE.Group(), []);
  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
    group.position.set(camera.position.x, 0, camera.position.z);
  });

  return (
    <primitive object={group}>
      <lineSegments
        geometry={geometry}
        material={material}
        frustumCulled={false}
      />
    </primitive>
  );
}
