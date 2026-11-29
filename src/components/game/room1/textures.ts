import * as THREE from "three";

export function seeded(seed: number) {
  let s = seed % 233280;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

function make(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, rnd: () => number) => void,
  seed: number,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, seeded(seed));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function blot(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const grd = g.createRadialGradient(x, y, 0, x, y, r);
  grd.addColorStop(0, color);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function crack(g: CanvasRenderingContext2D, rnd: () => number, x: number, y: number, len: number) {
  let angle = rnd() * Math.PI * 2;
  g.beginPath();
  g.moveTo(x, y);
  for (let i = 0; i < len; i++) {
    angle += (rnd() - 0.5) * 1.1;
    x += Math.cos(angle) * 14;
    y += Math.sin(angle) * 14;
    g.lineTo(x, y);
  }
  g.stroke();
}

export const wallTexture = (seed: number) =>
  make(1024, 384, (g, rnd) => {
    g.fillStyle = "#6a5552";
    g.fillRect(0, 0, 1024, 384);
    for (let x = 0; x < 1024; x += 64) {
      g.fillStyle = "#543a3d";
      g.fillRect(x, 0, 26, 384);
      g.fillStyle = "#7d6a55";
      g.fillRect(x + 42, 0, 3, 384);
    }
    for (let i = 0; i < 70; i++) {
      blot(g, rnd() * 1024, rnd() * 384, 20 + rnd() * 90, "rgba(20,12,6,0.45)");
    }
    for (let p = 0; p < 4; p++) {
      const cx = 80 + rnd() * 860;
      const cy = 60 + rnd() * 250;
      const r = 30 + rnd() * 55;
      g.save();
      g.beginPath();
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const rr = r * (0.55 + rnd() * 0.7);
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fillStyle = "#8c8274";
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = "#b3a58c";
      g.stroke();
      g.clip();
      if (p % 2 === 0) {
        for (let y = cy - r; y < cy + r; y += 14) {
          g.fillStyle = "#24160e";
          g.fillRect(cx - r, y, r * 2, 6);
        }
      }
      g.restore();
    }
    g.strokeStyle = "rgba(15,8,6,0.8)";
    g.lineWidth = 1.6;
    for (let i = 0; i < 14; i++) crack(g, rnd, rnd() * 1024, rnd() * 384, 6 + rnd() * 14);
    for (let i = 0; i < 45; i++) {
      g.fillStyle = "rgba(25,14,4,0.3)";
      g.fillRect(rnd() * 1024, 0, 2 + rnd() * 6, 30 + rnd() * 220);
    }
    const grime = g.createLinearGradient(0, 270, 0, 384);
    grime.addColorStop(0, "rgba(0,0,0,0)");
    grime.addColorStop(1, "rgba(10,5,2,0.8)");
    g.fillStyle = grime;
    g.fillRect(0, 270, 1024, 114);
  }, seed);

export const floorTexture = () =>
  make(1024, 1024, (g, rnd) => {
    for (let x = 0; x < 1024; x += 80) {
      const v = 38 + rnd() * 26;
      g.fillStyle = `rgb(${v + 22},${v},${v - 14})`;
      g.fillRect(x, 0, 80, 1024);
      g.strokeStyle = "rgba(12,6,2,0.35)";
      for (let i = 0; i < 40; i++) {
        const px = x + rnd() * 80;
        const py = rnd() * 1024;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + rnd() * 4 - 2, py + 30 + rnd() * 90);
        g.stroke();
      }
      g.fillStyle = "#0d0705";
      g.fillRect(x, 0, 4, 1024);
      g.fillRect(x, rnd() * 1024, 80, 4);
    }
    for (let i = 0; i < 60; i++) {
      blot(g, rnd() * 1024, rnd() * 1024, 20 + rnd() * 80, "rgba(0,0,0,0.5)");
    }
  }, 31);

export const ceilingTexture = () =>
  make(512, 512, (g, rnd) => {
    g.fillStyle = "#3b3335";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 50; i++) {
      blot(g, rnd() * 512, rnd() * 512, 20 + rnd() * 80, "rgba(30,18,4,0.55)");
    }
    g.strokeStyle = "rgba(0,0,0,0.75)";
    g.lineWidth = 2;
    for (let i = 0; i < 16; i++) crack(g, rnd, rnd() * 512, rnd() * 512, 5 + rnd() * 12);
  }, 47);

export const bloodTexture = (seed: number, drips = false) =>
  make(256, 256, (g, rnd) => {
    g.fillStyle = "rgba(92,4,6,0.92)";
    const dot = (x: number, y: number, r: number) => {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    };
    for (let i = 0; i < 22; i++) {
      dot(128 + (rnd() - 0.5) * 70, 100 + (rnd() - 0.5) * 60, 6 + rnd() * 24);
    }
    for (let i = 0; i < 110; i++) {
      const a = rnd() * Math.PI * 2;
      const d = 40 + rnd() * 80;
      dot(128 + Math.cos(a) * d, 100 + Math.sin(a) * d, rnd() * 4.5);
    }
    if (drips) {
      for (let i = 0; i < 9; i++) {
        const x = 90 + rnd() * 76;
        const len = 40 + rnd() * 110;
        g.fillRect(x, 105, 3 + rnd() * 3, len);
        dot(x + 2.5, 105 + len, 4);
      }
    }
  }, seed);

export const messageTexture = () =>
  make(1024, 256, (g, rnd) => {
    g.font = "bold 118px Georgia, serif";
    g.textAlign = "center";
    g.fillStyle = "#8e0b10";
    const text = "STAY AND PLAY";
    let x = 512 - g.measureText(text).width / 2;
    for (const ch of text) {
      const w = g.measureText(ch).width;
      g.save();
      g.translate(x + w / 2, 130 + rnd() * 18);
      g.rotate((rnd() - 0.5) * 0.22);
      g.fillText(ch, 0, 0);
      g.restore();
      if (ch !== " " && rnd() > 0.35) g.fillRect(x + w / 2, 140, 4, 20 + rnd() * 80);
      x += w;
    }
  }, 5);

export const tornAlpha = (seed: number) => {
  const t = make(256, 512, (g, rnd) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 256, 512);
    g.fillStyle = "#000";
    g.beginPath();
    g.moveTo(0, 512);
    for (let x = 0; x <= 256; x += 16) g.lineTo(x, 512 - 20 - rnd() * 130);
    g.lineTo(256, 512);
    g.fill();
    for (let i = 0; i < 5; i++) {
      const x = rnd() * 256;
      const y = 120 + rnd() * 320;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 6 + rnd() * 18, y + 40 + rnd() * 90);
      g.lineTo(x - 4 - rnd() * 10, y + 30 + rnd() * 40);
      g.fill();
    }
    for (let i = 0; i < 12; i++) {
      g.beginPath();
      g.ellipse(rnd() * 256, rnd() * 460, 3 + rnd() * 10, 3 + rnd() * 16, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
  }, seed);
  t.colorSpace = THREE.NoColorSpace;
  return t;
};

export const clothTexture = (seed: number) =>
  make(256, 512, (g, rnd) => {
    g.fillStyle = "#5a1a22";
    g.fillRect(0, 0, 256, 512);
    for (let x = 0; x < 256; x += 3) {
      g.fillStyle = `rgba(0,0,0,${rnd() * 0.3})`;
      g.fillRect(x, 0, 2, 512);
    }
    for (let i = 0; i < 40; i++) {
      blot(g, rnd() * 256, 200 + rnd() * 320, 15 + rnd() * 60, "rgba(25,18,8,0.7)");
    }
  }, seed);

export const webTexture = () =>
  make(256, 256, (g, rnd) => {
    g.strokeStyle = "rgba(220,220,225,0.55)";
    g.lineWidth = 1;
    const spokes = 8;
    const ends = Array.from({ length: spokes }, (_, i) => {
      const a = (i / (spokes - 1)) * (Math.PI / 2);
      return [Math.cos(a), Math.sin(a)];
    });
    for (const [x, y] of ends) {
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(x * 256, y * 256);
      g.stroke();
    }
    for (let r = 30; r < 240; r += 18 + rnd() * 10) {
      g.beginPath();
      g.moveTo(ends[0][0] * r, ends[0][1] * r);
      for (let i = 1; i < spokes; i++) {
        const [x, y] = ends[i];
        const [px, py] = ends[i - 1];
        g.quadraticCurveTo(((x + px) / 2) * r * 0.9, ((y + py) / 2) * r * 0.9, x * r, y * r);
      }
      g.stroke();
    }
  }, 11);

export const mistTexture = () =>
  make(256, 256, (g, rnd) => {
    for (let i = 0; i < 26; i++) {
      blot(g, 70 + rnd() * 116, 90 + rnd() * 76, 30 + rnd() * 40, "rgba(190,195,210,0.16)");
    }
  }, 19);
