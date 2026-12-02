export type Rgb = readonly [number, number, number];

const RAGS: Rgb = [0.13, 0.11, 0.11];
const SKIN: Rgb = [0.8, 0.78, 0.72];
const HAIR: Rgb = [0.3, 0.05, 0.04];
const BLOOD: Rgb = [0.45, 0.01, 0.02];
const PIT: Rgb = [0.015, 0.0, 0.0];
const TOOTH: Rgb = [0.88, 0.82, 0.6];
const CLAW: Rgb = [0.1, 0.06, 0.04];

export const EYES = { x: 0.021, y: 0.853, z: 0.082 } as const;

const grin = (x: number) => 0.817 + 11 * x * x;

function grime(x: number, y: number, z: number) {
  const wave = (a: number, b: number, c: number) =>
    Math.sin(x * a + Math.sin(y * b) * 2) * Math.sin(y * c + Math.sin(z * a) * 2);
  return Math.min(1, Math.max(0, 0.5 + 0.5 * wave(97, 61, 83) + 0.3 * wave(231, 173, 197)));
}

const shade = (color: Rgb, k: number): Rgb => [color[0] * k, color[1] * k, color[2] * k];

export function ghostColor(x: number, y: number, z: number): Rgb {
  const side = Math.abs(x);
  const dirt = grime(x, y, z);
  const face = y > 0.795 && y < 0.895 && side < 0.047 && z > 0.025;
  if (face) {
    const eye = Math.hypot((side - EYES.x) / 1.15, y - EYES.y);
    if (eye < 0.015 || (Math.abs(side - EYES.x) < 0.0035 && y > 0.828 && y < 0.886)) return PIT;
    const mouth = Math.abs(y - grin(x));
    if (side < 0.038 && mouth < 0.0095) return PIT;
    if (side < 0.043 && mouth < 0.0145) return BLOOD;
    const drip = [-0.019, 0.003, 0.015].some((at) => Math.abs(x - at) < 0.0028 && y < grin(x));
    if (drip) return BLOOD;
    return shade(SKIN, 0.7 + 0.35 * dirt - (eye < 0.023 ? 0.3 : 0));
  }
  const hand = side > 0.215 && y > 0.43 && y <= 0.575;
  if (hand) return y < 0.505 && dirt > 0.35 ? BLOOD : shade(SKIN, 0.55 + 0.35 * dirt);
  if (y > 0.8 && y <= 0.925) return shade(HAIR, 0.5 + dirt);
  if (z > 0.02 && y > 0.5 && y < 0.8 && side < 0.09 && dirt > 0.72 + (0.8 - y)) return BLOOD;
  return shade(RAGS, 0.6 + 0.8 * dirt);
}

export interface Spike {
  from: readonly [number, number, number];
  to: readonly [number, number, number];
  radius: number;
  color: Rgb;
}

export const SPIKES: Spike[] = [
  ...[-0.027, -0.018, -0.009, 0, 0.009, 0.018, 0.027].flatMap((x, i): Spike[] => {
    const z = 0.0705 - Math.abs(x) * 0.12;
    const long = i % 2 ? 0.007 : 0.01;
    return [
      { from: [x, grin(x) + 0.0075, z], to: [x, grin(x) + 0.0075 - long, z + 0.006], radius: 0.0036, color: TOOTH },
      { from: [x + 0.0045, grin(x) - 0.0075, z - 0.001], to: [x + 0.0045, grin(x) - 0.0075 + long * 0.8, z + 0.005], radius: 0.0032, color: TOOTH },
    ];
  }),
  ...[-1, 1].flatMap((hand) =>
    (
      [
        [0.249, 0.49, 0.08],
        [0.26, 0.483, 0.086],
        [0.279, 0.469, 0.07],
        [0.293, 0.485, 0.064],
      ] as const
    ).map(([x, y, z]): Spike => ({
      from: [hand * x, y + 0.006, z],
      to: [hand * (x + 0.006), y - 0.04, z + 0.022],
      radius: 0.0048,
      color: CLAW,
    })),
  ),
];
