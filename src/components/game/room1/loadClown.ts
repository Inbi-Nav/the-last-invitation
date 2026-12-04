import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import {
  ANIMATED_BONES,
  CLOWN_CLIPS,
  samplePose,
  type ClipDef,
} from "../../../game/room1/clownMotion";
import { clownColor } from "../../../game/room1/clownPaint";

const URL = `${import.meta.env.BASE_URL}characters/clown.fbx`;
const TEXTURE_URL =
  `${import.meta.env.BASE_URL}characters/model_Diffuse.png`;const BLANK_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpDLQAAAABJRU5ErkJggg==";
  
export const CLOWN_HEIGHT = 2.15;
const KEPT_MORPHS = ["Jaw_Open", "Mouth_Smile_L", "Mouth_Smile_R"];

export interface ClownAsset {
  model: THREE.Object3D;
  clips: THREE.AnimationClip[];
  scale: number;
  offsetY: number;
  hand: THREE.Object3D | null;
  faces: THREE.Mesh[];
  ownDeath: boolean;
  materials: THREE.MeshStandardMaterial[];
}

let cache: Promise<ClownAsset> | null = null;

export function loadClown(): Promise<ClownAsset> {
  if (!cache) {
    const manager = new THREE.LoadingManager();
    manager.setURLModifier((url) => (/model_Diffuse/i.test(url) ? BLANK_PNG : url));
    cache = new FBXLoader(manager)
      .loadAsync(URL)
      .then(prepare)
      .catch((error: unknown) => {
        console.error("clown.fbx could not be used; showing a stand-in", error);
        return standIn();
      });
  }
  return cache;
}

function trimMorphs(mesh: THREE.Mesh) {
  const dict = mesh.morphTargetDictionary;
  const targets = mesh.geometry.morphAttributes.position;
  if (!dict || !targets) return false;
  const kept: THREE.BufferAttribute[] = [];
  const nextDict: Record<string, number> = {};
  for (const wanted of KEPT_MORPHS) {
    const key = Object.keys(dict).find((k) => k === wanted || k.endsWith(`.${wanted}`));
    if (key === undefined) continue;
    nextDict[wanted] = kept.length;
    kept.push(targets[dict[key]] as THREE.BufferAttribute);
  }
  mesh.geometry.morphAttributes = kept.length ? { position: kept } : {};
  mesh.updateMorphTargets();
  mesh.morphTargetDictionary = nextDict;
  mesh.morphTargetInfluences = kept.map(() => 0);
  return kept.length > 0;
}

function paint(mesh: THREE.SkinnedMesh) {
  const geo = mesh.geometry;
  const pos = geo.getAttribute("position");
  const skinIndex = geo.getAttribute("skinIndex");
  const skinWeight = geo.getAttribute("skinWeight");
  const count = pos.count;
  const points = new Float32Array(count * 3);
  const names: string[] = new Array(count);
  const v = new THREE.Vector3();
  const box = new THREE.Box3();

  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix);
    points.set([v.x, v.y, v.z], i * 3);
    box.expandByPoint(v);
    let best = 0;
    let weight = -1;
    for (let k = 0; k < 4; k++) {
      const w = skinWeight.getComponent(i, k);
      if (w > weight) {
        weight = w;
        best = skinIndex.getComponent(i, k);
      }
    }
    names[i] = mesh.skeleton.bones[best]?.name ?? "";
  }

  const height = box.max.y - box.min.y || 1;

  const colors = new Float32Array(count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const [r, g, b] = clownColor(
      names[i],
      points[i * 3] / height,
      (points[i * 3 + 1] - box.min.y) / height,
      points[i * 3 + 2] / height,
    );
    color.setRGB(r, g, b, THREE.SRGBColorSpace);
    colors.set([color.r, color.g, color.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

function buildClips(model: THREE.Object3D): THREE.AnimationClip[] {
  model.updateMatrixWorld(true);
  const rootInverse = model.getWorldQuaternion(new THREE.Quaternion()).invert();
  const rig = ANIMATED_BONES.flatMap((name) => {
    const bone = model.getObjectByName(name);
    if (!bone?.parent) return [];
    const parent = bone.parent
      .getWorldQuaternion(new THREE.Quaternion())
      .premultiply(rootInverse);
    return [{ name, parent, rest: bone.quaternion.clone() }];
  });

  const euler = new THREE.Euler();
  const delta = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  const rad = THREE.MathUtils.degToRad;

  return (Object.entries(CLOWN_CLIPS) as Array<[string, ClipDef]>).map(
    ([clipName, def]) => {
      const steps = Math.ceil(def.duration * 30);
      const times = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * def.duration);
      const tracks = rig.map(({ name, parent, rest }) => {
        const values: number[] = [];
        for (const t of times) {
          const [x, y, z] = samplePose(def, name, t);
          delta.setFromEuler(euler.set(rad(x), rad(y), rad(z)));
          q.copy(parent).invert().multiply(delta).multiply(parent).multiply(rest);
          values.push(q.x, q.y, q.z, q.w);
        }
        return new THREE.QuaternionKeyframeTrack(`${name}.quaternion`, times, values);
      });
      return new THREE.AnimationClip(clipName, def.duration, tracks);
    },
  );
}

function prepare(model: THREE.Group): ClownAsset {
  const junk: THREE.Object3D[] = [];
  model.traverse((o) => {
    if ((o as THREE.Light).isLight || (o as THREE.Camera).isCamera) junk.push(o);
  });
  junk.forEach((o) => o.removeFromParent());
  model.updateMatrixWorld(true);

  const faces: THREE.Mesh[] = [];
  const materials: THREE.MeshStandardMaterial[] = [];
  model.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    if (trimMorphs(mesh)) faces.push(mesh);
    if (mesh.isSkinnedMesh) paint(mesh);
    const material = new THREE.MeshStandardMaterial({
      vertexColors: mesh.isSkinnedMesh,
      roughness: 0.75,
      metalness: 0.02,
      emissive: new THREE.Color("#1c0c0c"),
    });
    materials.push(material);
    mesh.material = material;
  });

  new THREE.TextureLoader().load(
    TEXTURE_URL,
    (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      materials.forEach((m) => {
        m.map = texture;
        m.vertexColors = false;
        m.needsUpdate = true;
      });
    },
    undefined,
    () => {}, 
  );

  const box = new THREE.Box3().setFromObject(model);
  const height = box.max.y - box.min.y;
  if (!materials.length || !(height > 0)) throw new Error("no visible mesh in the model");
  const scale = CLOWN_HEIGHT / height;

  const generated = buildClips(model);
  let ownDeath = false;
  const clips = generated.map((clip) => {
    const wanted = clip.name === "death" ? /death|die|dying/i : new RegExp(clip.name, "i");
    const own = model.animations.find((a) => wanted.test(a.name) && hasMotion(a));
    if (!own) return clip;
    if (clip.name === "death") ownDeath = true;
    const copy = own.clone();
    copy.name = clip.name;
    return copy;
  });

  return {
    model,
    clips,
    scale,
    offsetY: -box.min.y * scale,
    hand: model.getObjectByName("hand_r") ?? null,
    faces,
    ownDeath,
    materials,
  };
}

function standIn(): ClownAsset {
  const model = new THREE.Group();
  const materials: THREE.MeshStandardMaterial[] = [];
  const add = (geometry: THREE.BufferGeometry, color: string, x: number, y: number, z = 0) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
    materials.push(material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    model.add(mesh);
  };
  add(new THREE.CapsuleGeometry(0.3, 0.6, 6, 14), "#5c1a22", 0, 1.1);
  add(new THREE.SphereGeometry(0.22, 20, 16), "#d9d2c8", 0, 1.8);
  add(new THREE.SphereGeometry(0.06, 10, 10), "#8a0f14", 0, 1.78, 0.22);
  add(new THREE.ConeGeometry(0.17, 0.35, 14), "#3a1218", 0, 2.1);
  for (const side of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.1, 0.6, 4, 8), "#b7a684", side * 0.16, 0.4);
    add(new THREE.CapsuleGeometry(0.08, 0.55, 4, 8), "#b7a684", side * 0.43, 1.15);
  }
  return { model, clips: [], scale: 1, offsetY: 0, hand: null, faces: [], ownDeath: false, materials };
}

function hasMotion(clip: THREE.AnimationClip) {
  return clip.tracks.some((track) => {
    const size = track.getValueSize();
    for (let i = size; i < track.values.length; i++) {
      if (Math.abs(track.values[i] - track.values[i % size]) > 0.02) return true;
    }
    return false;
  });
}
