// Turns every brand logo from the admin panel into a one-colour mark on a transparent background,
// so the page can show it white on the dark theme and black on the light one.
// Runs before every build (npm run build), so logos uploaded later are handled too.
// Output: public/media/brands/mono/<name>.png (black ink, the shape kept in the alpha channel).
import sharp from 'sharp';
import { readFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const { brands } = JSON.parse(await readFile(path.join(root, 'src/content/brands.json'), 'utf8'));
const outDir = path.join(root, 'public/media/brands/mono');
await mkdir(outDir, { recursive: true });

// Logos that come as an app-icon tile: the colour of the mark inside the tile
const INK = {
  amboras: { rgb: [252, 248, 232], near: 22, far: 60 },
  dreem: { rgb: [200, 160, 90], near: 45, far: 110 },
  otake: { rgb: [35, 64, 232], near: 50, far: 120 },
};

export const monoPath =(logo) => `/media/brands/mono/${path.parse(logo).name}.png`;

for (const b of brands) {
  if (!b.logo) continue;
  const src = path.join(root, 'public', b.logo);
  try { await access(src); } catch { console.warn(`mono-logos: missing ${b.logo}`); continue; }
  const { data, info } = await sharp(src).ensureAlpha().resize({ height: 240, fit: 'inside', withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const px = (x, y) => { const i = (y * W + x) * 4; return [data[i], data[i + 1], data[i + 2], data[i + 3]]; };

  // The background: the most common colour along the outer edge
  const edge = [];
  for (let x = 0; x < W; x++) edge.push(px(x, 0), px(x, H - 1));
  for (let y = 0; y < H; y++) edge.push(px(0, y), px(W - 1, y));
  const clearEdge = edge.filter((p) => p[3] < 40).length / edge.length > 0.5;
  const bucket = new Map();
  for (const p of edge) { const k = p.slice(0, 3).map((v) => v >> 4).join(); bucket.set(k, (bucket.get(k) || []).concat([p])); }
  const common = [...bucket.values()].sort((a, b) => b.length - a.length)[0];
  const bg = [0, 1, 2].map((c) => common.reduce((s, p) => s + p[c], 0) / common.length);

  // Ink strength: how far each pixel is from the background (or its own opacity on a clear background)
  const strength = new Float32Array(W * H);
  let max = 0;
  for (let i = 0; i < W * H; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], bl = data[i * 4 + 2], a = data[i * 4 + 3] / 255;
    let s;
    if (clearEdge) s = a;
    else s = (Math.hypot(r - bg[0], g - bg[1], bl - bg[2]) / 441.7) * a;
    strength[i] = s; if (s > max) max = s;
  }
  const out = Buffer.alloc(W * H * 4);
  const ink = INK[path.parse(b.logo).name];
  for (let i = 0; i < W * H; i++) {
    let s;
    if (ink) {
      // App-icon tiles: keep only the mark, picked by its own colour
      const d = Math.hypot(data[i * 4] - ink.rgb[0], data[i * 4 + 1] - ink.rgb[1], data[i * 4 + 2] - ink.rgb[2]);
      s = Math.min(1, Math.max(0, 1 - (d - ink.near) / (ink.far - ink.near)));
    } else s = clearEdge ? strength[i] : Math.min(1, strength[i] / Math.max(0.12, max * 0.55));
    s = s < 0.06 ? 0 : s; // drop faint noise and jpeg halos
    out[i * 4 + 3] = Math.round(s * 255);
  }
  await sharp(out, { raw: { width: W, height: H, channels: 4 } })
    .trim({ threshold: 1 })
    .png({ compressionLevel: 9 })
    .toFile(path.join(root, 'public', monoPath(b.logo)));
  console.log(`mono-logos: ${b.name}${clearEdge ? ' (clear background)' : ` (background ${bg.map(Math.round).join(',')})`}`);
}
