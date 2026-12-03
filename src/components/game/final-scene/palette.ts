import { Color, SRGBColorSpace } from "three";
const names = [
  "dark",
  "stone",
  "stoneLight",
  "wood",
  "gold",
  "ivory",
  "wine",
  "flame",
  "violet",
  "teal",
  "rose",
  "web",
] as const;
export type ScenePalette = Record<(typeof names)[number], Color>;
let cached: ScenePalette | undefined;
export function scenePalette(): ScenePalette {
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas colour conversion unavailable");
  const style = getComputedStyle(document.documentElement);
  cached = Object.fromEntries(
    names.map((name) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = style.getPropertyValue(`--scene-${name}`).trim();
      ctx.fillRect(0, 0, 1, 1);
      const pixel = ctx.getImageData(0, 0, 1, 1).data;
      return [
        name,
        new Color().setRGB(
          (pixel[0] ?? 0) / 255,
          (pixel[1] ?? 0) / 255,
          (pixel[2] ?? 0) / 255,
          SRGBColorSpace,
        ),
      ];
    }),
  ) as ScenePalette;
  return cached;
}
