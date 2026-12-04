import type { LandSite, Vec2 } from '@/domain/types';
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
  if (LAND) return landHeight(x, y, true);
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

// =====================================================================
// Perfis de TERRENO LIVRE (natureza, industrial, grandes áreas). Mesma função
// para relevo, estradas, água, vegetação e câmera. Tudo conceitual: não é
// levantamento topográfico. O condomínio usa a função acima (LAND = null).
// =====================================================================

interface RoadBench { pts: Vec2[]; half: number; blend: number; bb: { x0: number; y0: number; x1: number; y1: number }; lift: number }
interface WaterCarve { cx: number; cy: number; rx: number; ry: number; c: number; s: number; level: number }
interface LandProfile { base: (x: number, y: number) => number; roads: RoadBench[]; water: WaterCarve[] }
interface DynPad { cx: number; cy: number; hw: number; hd: number; c: number; s: number; h: number; m: number; amount: number }

let LAND: LandProfile | null = null;
let DYN: DynPad | null = null;

function nearestOnPolyline(x: number, y: number, pts: Vec2[]) {
  let best = Infinity, bx = 0, by = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [cx, cy] = pts[i + 1];
    const dx = cx - ax, dy = cy - ay;
    const L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2));
    const px = ax + dx * t, py = ay + dy * t;
    const d = (x - px) ** 2 + (y - py) ** 2;
    if (d < best) {
      best = d;
      bx = px;
      by = py;
    }
  }
  return { d: Math.sqrt(best), x: bx, y: by };
}

function serraBase(R: Record<string, number>) {
  const yv = (x: number) => R.valleyBase + R.valleyAmp * Math.sin(x / R.valleyWave);
  return (x: number, y: number) => {
    const d = y - yv(x);
    let h = 0;
    if (d >= 0) {
      // encosta norte: sobe do vale para a crista, com espigões e ravinas suaves
      h += R.hill * Math.pow(smoothstep(0, R.hillSpan, d), 1.15);
      h += 15 * fbm(x / 240 + 5.3, y / 240 - 2.1, 4) * smoothstep(60, 380, d);
      // serra alta atrás da crista
      h += smoothstep(520, 1500, d) * (ridged(x / 900 + 0.7, y / 900 + 2.2, 5) * 330 + 50);
    } else {
      // vertente sul e serras em camadas no horizonte (vistas da varanda)
      const s = -d;
      h += Math.pow(smoothstep(30, 900, s), 1.25) * (ridged(x / 1000 + 3.1, y / 1000 - 1.3, 5) * 260 + 70);
      h += smoothstep(1300, 2600, s) * (ridged(x / 1500 - 2.2, y / 1500 + 0.4, 4) * 520 + 120);
    }
    // fundo de vale levemente ondulado
    h += 2.2 * noise2(x / 90, y / 90);
    return h;
  };
}

function plainBase(R: Record<string, number>) {
  const und = R.undulation ?? 5;
  return (x: number, y: number) => {
    let h = und * fbm(x / 700 + 1.7, y / 700 - 4.4, 3) + 0.004 * y;
    const r = Math.hypot(x, y);
    // colinas baixas no horizonte (leitura de contexto, sem geografia real)
    h += smoothstep(1500, 3200, r) * (fbm(x / 900 - 3, y / 900 + 1, 4) * 70 + 40);
    return h;
  };
}

function rollingBase(R: Record<string, number>) {
  const amp = R.amp ?? 44;
  const wave = R.wave ?? 780;
  return (x: number, y: number) => {
    let h = amp * fbm(x / wave + 2.3, y / wave - 0.8, 5);
    h += amp * 0.32 * fbm(x / (wave * 0.38) - 6.1, y / (wave * 0.38) + 3.3, 3);
    h += 0.012 * y;
    const r = Math.hypot(x * 0.9, y);
    h += smoothstep(2300, 4200, r) * (ridged(x / 1400 + 1.1, y / 1400 - 2.4, 5) * 380 + 60);
    return h;
  };
}

/** Configura o perfil de terreno livre (null = condomínio). Chamar antes de gerar o relevo. */
export function configureLand(land: LandSite | null) {
  DYN = null;
  if (!land) {
    LAND = null;
    return;
  }
  const R = land.relief;
  const base = land.profile === 'serra' ? serraBase(R) : land.profile === 'plain' ? plainBase(R) : rollingBase(R);
  // estradas: bancada nivelada transversalmente (terraplenagem conceitual)
  const roads: RoadBench[] = land.roads.map((r) => {
    const xs = r.points.map((p) => p[0]);
    const ys = r.points.map((p) => p[1]);
    const half = r.width / 2 + (r.kind === 'highway' ? 4 : 1.5);
    const blend = r.kind === 'highway' ? 26 : r.kind === 'internal' ? 7 : 10;
    const pad = half + blend;
    return {
      pts: r.points,
      half,
      blend,
      lift: r.kind === 'highway' ? 0.9 : 0.15,
      bb: { x0: Math.min(...xs) - pad, y0: Math.min(...ys) - pad, x1: Math.max(...xs) + pad, y1: Math.max(...ys) + pad },
    };
  });
  const water: WaterCarve[] = land.water.map((w) => {
    let lo = Infinity;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const lx = Math.cos(a) * w.rx * 0.6, ly = Math.sin(a) * w.ry * 0.6;
      lo = Math.min(lo, base(w.cx + lx * Math.cos(w.rot) - ly * Math.sin(w.rot), w.cy + lx * Math.sin(w.rot) + ly * Math.cos(w.rot)));
    }
    return { cx: w.cx, cy: w.cy, rx: w.rx, ry: w.ry, c: Math.cos(w.rot), s: Math.sin(w.rot), level: Math.min(lo, base(w.cx, w.cy)) - 0.6 };
  });
  LAND = { base, roads, water };
}

export const landActive = () => LAND !== null;

/** Nível d'água (plano) de um corpo d'água do estudo, pela ordem em land.water. */
export function landWaterLevel(i: number): number {
  return LAND?.water[i]?.level ?? 0;
}

function landHeight(x: number, y: number, withPad: boolean): number {
  const L = LAND!;
  let h = L.base(x, y);
  for (const r of L.roads) {
    if (x < r.bb.x0 || x > r.bb.x1 || y < r.bb.y0 || y > r.bb.y1) continue;
    const n = nearestOnPolyline(x, y, r.pts);
    if (n.d > r.half + r.blend) continue;
    const hc = L.base(n.x, n.y) + r.lift;
    const t = smoothstep(r.half, r.half + r.blend, n.d);
    h = hc + (h - hc) * t;
  }
  for (const w of L.water) {
    const dx = x - w.cx, dy = y - w.cy;
    const ex = (dx * w.c + dy * w.s) / w.rx;
    const ey = (-dx * w.s + dy * w.c) / w.ry;
    const e = Math.sqrt(ex * ex + ey * ey);
    if (e >= 1.9) continue;
    if (e < 1) h = w.level - 0.4 - 2.2 * (1 - e * e);
    else {
      const t = smoothstep(1, 1.9, e);
      const bank = Math.max(Math.min(h, w.level + 1.2), w.level + 0.3);
      h = bank + (h - bank) * t;
    }
  }
  if (withPad && DYN && DYN.amount > 0) {
    const p = DYN;
    const dx = x - p.cx, dy = y - p.cy;
    const lx = Math.abs(dx * p.c + dy * p.s) - p.hw;
    const ly = Math.abs(-dx * p.s + dy * p.c) - p.hd;
    if (lx < p.m && ly < p.m) {
      const d = Math.hypot(Math.max(lx, 0), Math.max(ly, 0));
      if (d < p.m) {
        const t = smoothstep(0, p.m, d);
        const padded = p.h + (h - p.h) * t;
        h = h + (padded - h) * p.amount;
      }
    }
  }
  return h;
}

/** Altura sem o platô dinâmico (estradas, água e vegetação são assentadas nesta). */
export function heightNoPad(x: number, y: number): number {
  return LAND ? landHeight(x, y, false) : heightAt(x, y);
}

/**
 * Platô CONCEITUAL de implantação do terreno em foco: aparece na cena de implantação
 * (amount 0→1). Não representa projeto de terraplenagem.
 */
export function setImplantPad(p: { cx: number; cy: number; w: number; d: number; rot: number; margin: number; level: number } | null, amount = 1) {
  if (!p) {
    DYN = null;
    return;
  }
  DYN = { cx: p.cx, cy: p.cy, hw: p.w / 2, hd: p.d / 2, c: Math.cos(p.rot), s: Math.sin(p.rot), h: p.level, m: p.margin, amount };
}
export function setImplantPadAmount(a: number) {
  if (DYN) DYN.amount = a;
}
export const implantPadAmount = () => DYN?.amount ?? 0;
