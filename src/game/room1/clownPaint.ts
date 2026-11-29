export type RGB = [number, number, number];

const rgb = (hex: number): RGB => [
  ((hex >> 16) & 255) / 255,
  ((hex >> 8) & 255) / 255,
  (hex & 255) / 255,
];

const FACE = rgb(0xd9d2c8);
const HAIR = rgb(0x6e1710);
const BLACK = rgb(0x120a0c);
const RED = rgb(0x8a0f14);
const EYE = rgb(0xd8a21a);
const BURGUNDY = rgb(0x5c1a22);
const CREAM = rgb(0xb7a684);
const COAT = rgb(0x42141d);
const BOOT = rgb(0x24140f);
const GLOVE = rgb(0xc9c0b2);

const MODEL_CM = 188.7;
const FACE_X = 1.3;

function headColor(u: number, v: number, w: number): RGB {
  const dx = u - FACE_X;
  if (v > 177.6 - 0.32 * u) {
    return v < 179.6 - 0.32 * u ? BLACK : rgb(0x3a1218);
  }
  const inFace = w > 4 && v < 173.5 && Math.hypot(dx / 7.6, (v - 165) / 11) < 1;
  if (!inFace) {
    return v < 160 && Math.abs(dx) < 8 ? FACE : HAIR;
  }
  const eye = Math.abs(dx - 0.1) - 4.15;
  if (Math.hypot(dx / 1.8, (v - 161.8) / 1.5) < 1) return RED;
  if (Math.abs(v - 166.3) < 0.7 && Math.abs(eye) < 1.2) return EYE;
  if (Math.abs(eye) / 2.3 + Math.abs(v - 166.3) / 3.6 < 1) return BLACK;
  if (Math.abs(eye) < 0.45 && v > 160.5 && v < 171.5) return BLACK;
  const smile = 159 + (dx * dx) / 12;
  if (Math.abs(dx) < 5.8 && Math.abs(v - smile) < 0.8) return RED;
  return FACE;
}

const stripe = (v: number, width: number) => Math.floor(v / width) & 1;

export function clownColor(
  bone: string,
  x: number,
  y: number,
  z: number,
): RGB {
  const name = bone.toLowerCase();
  const ax = Math.abs(x);

  if (/^head|facial|jaw|teeth|tongue|eye/.test(name)) {
    if (/teeth/.test(name)) return rgb(0xc8b878);
    if (/tongue/.test(name)) return rgb(0x5a1416);
    return headColor(x * MODEL_CM, y * MODEL_CM, z * MODEL_CM);
  }
  if (/neck/.test(name)) return y > 0.85 ? FACE : CREAM;
  if (/hand|thumb|index|middle|ring|pinky/.test(name) && !/ik_/.test(name)) return GLOVE;
  if (/foot|ball|toe/.test(name)) return z > 0.06 ? RED : BOOT;

  if (/thigh|calf|knee/.test(name)) {
    if (y < 0.1) return BOOT;
    if (y < 0.145) return CREAM; 
    if (x > 0) return stripe(x + 10, 0.024) ? BURGUNDY : CREAM;
    const d = stripe(y + x + 10, 0.05) ^ stripe(y - x + 10, 0.05);
    return d ? BURGUNDY : CREAM; 
  }
  if (/forearm|lowerarm|elbow/.test(name)) {
    if (ax > 0.255) return CREAM; 
    return stripe(y, 0.022) ? BURGUNDY : CREAM;
  }
  if (/upperarm/.test(name)) return stripe(x + 10, 0.02) ? BURGUNDY : CREAM;

  if (y > 0.785) return stripe(Math.atan2(x, z) + 10, 0.2) ? CREAM : GLOVE; 
  if (z > 0 && ax < 0.045 && y > 0.58) {
    for (const py of [0.745, 0.695, 0.645]) {
      if (Math.hypot(x, y - py) < 0.019) return RED; 
    }
    return CREAM; 
  }
  if (y < 0.555) return stripe(x + 10, 0.024) ? BURGUNDY : CREAM;
  if (y < 0.575) return BLACK; 
  return COAT;
}
