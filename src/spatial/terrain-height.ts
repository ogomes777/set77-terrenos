// Relevo CONCEITUAL (sem levantamento topográfico). Função pura em coordenadas
// de planta (x leste, y norte, metros). Dentro do condomínio o declive é suave
// para que vias e lotes assentem sem distorção; fora, serras ao norte/oeste/leste.

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PERM = new Uint8Array(512);
const GX = new Float32Array(256);
const GY = new Float32Array(256);
{
  const r = mulberry(1977);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
  for (let i = 0; i < 256; i++) {
    const a = r() * Math.PI * 2;
    GX[i] = Math.cos(a);
    GY[i] = Math.sin(a);
  }
}

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/** Ruído gradiente 2D em [-1, 1] aproximadamente. */
export function noise2(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const X = xi & 255;
  const Y = yi & 255;
  const g = (ix: number, iy: number, dx: number, dy: number) => {
    const h = PERM[ix + PERM[iy]];
    return GX[h] * dx + GY[h] * dy;
  };
  const n00 = g(X, Y, xf, yf);
  const n10 = g(X + 1, Y, xf - 1, yf);
  const n01 = g(X, Y + 1, xf, yf - 1);
  const n11 = g(X + 1, Y + 1, xf - 1, yf - 1);
  const u = fade(xf);
  const v = fade(yf);
  return (n00 + u * (n10 - n00) + v * (n01 - n00) + u * v * (n00 - n10 - n01 + n11)) * 1.41;
}

export function fbm(x: number, y: number, oct = 5): number {
  let s = 0;
  let a = 0.5;
  let f = 1;
  let n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise2(x * f, y * f);
    n += a;
    a *= 0.5;
    f *= 2.03;
  }
  return s / n;
}

export function ridged(x: number, y: number, oct = 5): number {
  let s = 0;
  let a = 0.55;
  let f = 1;
  let w = 1;
  let n = 0;
  for (let i = 0; i < oct; i++) {
    let v = 1 - Math.abs(noise2(x * f + 13.1 * i, y * f - 7.7 * i));
    v *= v;
    v *= w;
    w = Math.min(1, Math.max(0, v * 1.6));
    s += v * a;
    n += a;
    a *= 0.5;
    f *= 2.1;
  }
  return s / n;
}

export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export const LAKE = { cx: -266, cy: -40, rx: 24, ry: 50 };

/** Altura suave do sítio (sem serras). */
export function siteHeight(x: number, y: number): number {
  return 0.028 * y + 2.2 * Math.sin(x / 170) * Math.cos(y / 230);
}

/** Nível da água do lago (plano). */
export function lakeLevel(): number {
  return siteHeight(LAKE.cx, LAKE.cy) - 0.4;
}

// Platôs de terraplenagem CONCEITUAL sob quadras, piscinas e pavilhões: plano
// nivelado + talude suave. Sem eles, um volume reto em terreno inclinado enterra metade.
interface PadInternal { cx: number; cy: number; hw: number; hd: number; c: number; s: number; h: number; m: number }
let PADS: PadInternal[] = [];
export interface PadSpec { cx: number; cy: number; w: number; d: number; rot?: number; margin?: number; h?: number }
export function configurePads(pads: PadSpec[]) {
  PADS = pads.map((p) => ({ cx: p.cx, cy: p.cy, hw: p.w / 2, hd: p.d / 2, c: Math.cos(p.rot ?? 0), s: Math.sin(p.rot ?? 0), h: p.h ?? siteHeight(p.cx, p.cy), m: p.margin ?? 7 }));
}
function applyPads(x: number, y: number, h: number) {
  for (const p of PADS) {
    const dx = x - p.cx, dy = y - p.cy;
    const lx = Math.abs(dx * p.c + dy * p.s) - p.hw;
    const ly = Math.abs(-dx * p.s + dy * p.c) - p.hd;
    if (lx > p.m || ly > p.m) continue;
    const d = Math.hypot(Math.max(lx, 0), Math.max(ly, 0));
    if (d >= p.m) continue;
    const t = smoothstep(0, p.m, d);
    h = p.h + (h - p.h) * t;
  }
  return h;
}

/** Distância normalizada ao centro do sítio (elipse). */
function siteRadius(x: number, y: number) {
  return Math.hypot(x * 0.92, (y - 35) * 1.05);
}

export function heightAt(x: number, y: number): number {
  let h = siteHeight(x, y);
  // lago: bacia abaixo do nível d'água e margem sempre acima dele (aterro no lado mais baixo)
  const ex = (x - LAKE.cx) / LAKE.rx;
  const ey = (y - LAKE.cy) / LAKE.ry;
  const e = Math.sqrt(ex * ex + ey * ey);
  if (e < 1.8) {
    const wl = lakeLevel();
    if (e < 1) h = wl - 0.35 - 1.6 * (1 - e * e);
    else {
      const t = smoothstep(1, 1.8, e);
      const bank = Math.max(h, wl + 0.25);
      h = bank + (h - bank) * t;
    }
  }

  if (PADS.length) h = applyPads(x, y, h);
  const r = siteRadius(x, y);
  if (r < 330) return h;
  // colinas próximas
  const hills = smoothstep(330, 760, r) * (fbm(x / 520 + 3.1, y / 520 - 1.7, 4) * 26 + 10);
  // serras: mais fortes ao norte, oeste e leste; vale aberto ao sul (chegada)
  const north = smoothstep(-700, 500, y);
  const sideWeight = smoothstep(500, 1400, Math.abs(x)) * 0.8;
  const w = Math.min(1, north + sideWeight) * smoothstep(520, 1300, r);
  const rid = ridged(x / 1100 + 0.37, y / 1100 + 4.2, 5);
  const mountains = w * (rid * 420 + fbm(x / 700, y / 700, 4) * 90 + 40);
  return h + hills + mountains;
}
