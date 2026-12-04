import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { scenePalette } from "./palette";
export function surfaceTexture(kind: "stone" | "wood" | "marble") {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Texture canvas unavailable");
  const palette = scenePalette();
  ctx.fillStyle = (
    kind === "wood" ? palette.wood : kind === "marble" ? palette.ivory : palette.stone
  ).getStyle();
  ctx.fillRect(0, 0, 256, 256);
  let seed = 731;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 6500; i++) {
    ctx.globalAlpha = random() * 0.15;
    ctx.fillStyle = random() > 0.5 ? palette.ivory.getStyle() : palette.dark.getStyle();
    ctx.fillRect(random() * 256, random() * 256, kind === "wood" ? 70 : 2, 1);
  }
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = palette.dark.getStyle();
  ctx.lineWidth = 1;
  if (kind === "stone")
    for (let y = 0; y < 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      for (let x = y % 128 === 0 ? 0 : 64; x < 256; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 64);
        ctx.stroke();
      }
    }
  if (kind === "wood")
    for (let y = 0; y < 256; y += 42) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  if (kind === "marble")
    for (let i = 0; i < 8; i++) {
      ctx.globalAlpha = 0.1;
      ctx.beginPath();
      ctx.moveTo(random() * 256, 0);
      ctx.bezierCurveTo(random() * 256, 70, random() * 256, 180, random() * 256, 256);
      ctx.stroke();
    }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(kind === "stone" ? 3 : 5, kind === "stone" ? 3 : 5);
  return texture;
}
export const canvasFont = (variable: "--font-title" | "--font-display", size: number) =>
  `700 ${size}px ${getComputedStyle(document.documentElement).getPropertyValue(variable)}`;
const INSCRIPTION_FONT = (size: number) => canvasFont("--font-display", size);

export function inscriptionTexture(text: string, faded = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Inscription canvas unavailable");
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const draw = () => {
    ctx.clearRect(0, 0, 1024, 256);
    ctx.globalCompositeOperation = "source-over";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = INSCRIPTION_FONT(faded ? 66 : 72);
    ctx.globalAlpha = faded ? 0.85 : 1;
    ctx.shadowColor = "rgba(200, 24, 44, 0.9)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#efe4d2";
    ctx.fillText(text, 512, 128, 960);
    ctx.shadowBlur = 0;
    ctx.fillText(text, 512, 128, 960);
    if (faded) {
      ctx.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 90; i++) ctx.clearRect((i * 137) % 1024, (i * 29) % 256, 14, 1);
    }
    texture.needsUpdate = true;
  };
  draw();
  void document.fonts?.load(INSCRIPTION_FONT(60), text).then(draw).catch(() => {});
  return texture;
}

export function gothicTitleTexture() {
  const W = 2048, H = 820;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Title canvas unavailable");
  const p = scenePalette();
  const gold = p.gold.getStyle(), dark = p.dark.getStyle(), wine = p.wine.getStyle();
  const cx = W / 2;
  const plaque = () => {
    ctx.beginPath();
    ctx.moveTo(140, H - 90);
    ctx.lineTo(140, 300);
    ctx.quadraticCurveTo(140, 200, 420, 190);
    ctx.quadraticCurveTo(cx - 120, 180, cx, 40);
    ctx.quadraticCurveTo(cx + 120, 180, W - 420, 190);
    ctx.quadraticCurveTo(W - 140, 200, W - 140, 300);
    ctx.lineTo(W - 140, H - 90);
    ctx.closePath();
  };
  ctx.save();
  plaque();
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, wine);
  bg.addColorStop(1, dark);
  ctx.fillStyle = bg;
  ctx.globalAlpha = 0.88;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 14;
  ctx.strokeStyle = gold;
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(cx, H / 2 + 20);
  ctx.scale(0.94, 0.9);
  ctx.translate(-cx, -(H / 2 + 20));
  plaque();
  ctx.lineWidth = 4;
  ctx.strokeStyle = gold;
  ctx.setLineDash([2, 14]);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = gold;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "90px Georgia, serif";
  for (const x of [230, W - 230]) ctx.fillText("❦", x, H - 170);
  ctx.font = "80px Georgia, serif";
  ctx.fillText("✠", cx, 175);
  const text = (t: string, y: number, size: number) => {
    ctx.font = canvasFont("--font-title", size);
    const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.55, "#e6d9c6");
    g.addColorStop(1, "#9c8f80");
    ctx.shadowColor = "#d41f35";
    ctx.shadowBlur = 28;
    ctx.fillStyle = g;
    ctx.fillText(t, cx, y, W - 420);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#3a0710";
    ctx.strokeText(t, cx, y, W - 420);
  };
  text("The Last", 330, 130);
  text("Invitation", 500, 200);
  ctx.strokeStyle = gold;
  ctx.lineWidth = 5;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * 50, 640);
    ctx.bezierCurveTo(cx + s * 250, 600, cx + s * 420, 690, cx + s * 640, 640);
    ctx.stroke();
  }
  ctx.font = "60px Georgia, serif";
  ctx.fillText("◆", cx, 640);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
