import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { EYES, SPIKES, ghostColor, type Spike } from "../../../game/room3/ghostPaint";

const URL =
  `${import.meta.env.BASE_URL}characters/ghost-clown.fbx`;export const GHOST_HEIGHT = 2.7;

export interface GhostPose {
  left: { value: number };
  right: { value: number };
}

export interface GhostAsset {
  geometry: THREE.BufferGeometry | null;
  material: THREE.MeshStandardMaterial;
  pose: GhostPose;
}

let cache: Promise<GhostAsset> | null = null;

export function loadGhost(): Promise<GhostAsset> {
  cache ??= new FBXLoader()
    .loadAsync(URL)
    .then(prepare)
    .catch((error: unknown) => {
      console.error("ghost-clown.fbx could not be used; showing a stand-in", error);
      return ghostAsset(null);
    });
  return cache;
}

export const eyeSpots = [-1, 1].map(
  (side) => [side * EYES.x * GHOST_HEIGHT, EYES.y * GHOST_HEIGHT, EYES.z * GHOST_HEIGHT] as const,
);

function spikeGeometry({ from, to, radius, color }: Spike) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const along = b.clone().sub(a);
  const cone = new THREE.ConeGeometry(radius, along.length(), 6);
  cone.deleteAttribute("uv");
  cone.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize()),
  );
  cone.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  const count = cone.getAttribute("position").count;
  const tint = new THREE.Color().setRGB(...color, THREE.SRGBColorSpace);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([tint.r, tint.g, tint.b], i * 3);
  cone.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return cone;
}

function withSpikes(body: THREE.BufferGeometry) {
  const spikes = SPIKES.map(spikeGeometry).map((cone) => (body.index ? cone : cone.toNonIndexed()));
  return mergeGeometries([body, ...spikes]) ?? body;
}

function prepare(model: THREE.Group): GhostAsset {
  model.updateMatrixWorld(true);
  let body: THREE.Mesh | null = null;
  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && (!body || mesh.geometry.getAttribute("position").count > body.geometry.getAttribute("position").count))
      body = mesh;
  });
  if (!body) throw new Error("no mesh in the model");
  const mesh = body as THREE.Mesh;

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", mesh.geometry.getAttribute("position").clone());
  const normal = mesh.geometry.getAttribute("normal");
  if (normal) geometry.setAttribute("normal", normal.clone());
  geometry.setIndex(mesh.geometry.getIndex());
  geometry.applyMatrix4(mesh.matrixWorld);
  if (!normal) geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const height = box.max.y - box.min.y;
  if (!(height > 0)) throw new Error("the model has no height");
  const centre = box.getCenter(new THREE.Vector3());
  geometry.translate(-centre.x, -box.min.y, -centre.z);
  geometry.scale(1 / height, 1 / height, 1 / height);

  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const [r, g, b] = ghostColor(position.getX(i), position.getY(i), position.getZ(i));
    color.setRGB(r, g, b, THREE.SRGBColorSpace);
    colors.set([color.r, color.g, color.b], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const armed = withSpikes(geometry);
  armed.scale(GHOST_HEIGHT, GHOST_HEIGHT, GHOST_HEIGHT);
  armed.computeBoundingSphere();
  return ghostAsset(armed);
}

function ghostAsset(geometry: THREE.BufferGeometry | null): GhostAsset {
  const pose: GhostPose = { left: { value: 0 }, right: { value: 0 } };
  const material = new THREE.MeshStandardMaterial({
    vertexColors: Boolean(geometry),
    color: geometry ? "#ffffff" : "#3a3030",
    roughness: 0.85,
  });
  const H = GHOST_HEIGHT.toFixed(3);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.armLeft = pose.left;
    shader.uniforms.armRight = pose.right;
    const swing = `
      float side = step(0.0, position.x);
      float reach = smoothstep(0.127, 0.17, abs(position.x) / ${H})
        * step(0.4, position.y / ${H}) * step(position.y / ${H}, 0.87);
      float angle = mix(armRight, armLeft, side) * reach;
      mat3 turn = mat3(1.0, 0.0, 0.0, 0.0, cos(angle), sin(angle), 0.0, -sin(angle), cos(angle));
    `;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float armLeft;\nuniform float armRight;")
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>\n{ ${swing} objectNormal = turn * objectNormal; }`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        {
          ${swing}
          vec3 pivot = vec3(position.x, 0.75 * ${H}, 0.0);
          transformed = pivot + turn * (position - pivot);
        }`,
      );
  };
  return { geometry, material, pose };
}
