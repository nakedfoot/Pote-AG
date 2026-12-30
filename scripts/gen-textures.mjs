// Génère les textures de bruit (PNG tuilables) utilisées par les dessins SVG à la place des filtres feTurbulence.
import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const png = (w, h, rgba) => {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
};

let seed = 1;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
// Bruit de valeur périodique, 2 octaves, sortie ≈ [0,1] centrée sur 0.5 (comme feTurbulence fractalNoise)
const noise = (w, h, fx, fy, oct = 2) => {
  const out = new Float32Array(w * h);
  for (let o = 0; o < oct; o++) {
    const cx = Math.max(1, Math.round(w * fx * 2 ** o)), cy = Math.max(1, Math.round(h * fy * 2 ** o));
    const g = Array.from({ length: cx * cy }, () => rnd() * 2 - 1);
    const amp = 1 / 2 ** o;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = (x / w) * cx, v = (y / h) * cy, x0 = Math.floor(u), y0 = Math.floor(v);
      const fu = u - x0, fv = v - y0, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
      const a = g[(y0 % cy) * cx + (x0 % cx)], b = g[(y0 % cy) * cx + ((x0 + 1) % cx)];
      const c = g[((y0 + 1) % cy) * cx + (x0 % cx)], d = g[((y0 + 1) % cy) * cx + ((x0 + 1) % cx)];
      out[y * w + x] += amp * (a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv);
    }
  }
  return out.map((v) => Math.min(1, Math.max(0, v * 0.5 + 0.5)));
};
const clamp = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
const make = (name, w, h, fx, fy, px) => {
  const n = noise(w, h, fx, fy), buf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) { const [r, g, b, a] = px(n[i]); buf[i * 4] = clamp(r); buf[i * 4 + 1] = clamp(g); buf[i * 4 + 2] = clamp(b); buf[i * 4 + 3] = clamp(a); }
  writeFileSync(`public/tex/${name}.png`, png(w, h, buf));
};
const grain = (v) => [0.18, 0.09, 0.03, 1.5 * v - 0.4];
make("grain", 128, 128, 0.02, 0.55, grain);            // veinures horizontales
make("grainV", 128, 128, 0.55, 0.02, grain);           // veinures verticales
make("terre", 128, 128, 0.5, 0.5, (v) => [0.5 * v + 0.04, 0.34 * v + 0.025, 0.21 * v + 0.012, 1]);
make("herbe", 128, 128, 0.35, 0.5, (v) => [0.3 * v + 0.06, 0.55 * v + 0.2, 0.2 * v + 0.04, 1]);
make("dalle", 128, 128, 0.5, 0.5, (v) => [0.25 * v + 0.55, 0.25 * v + 0.52, 0.22 * v + 0.47, 1]);
