import * as THREE from 'three';
import type { LandStudy, SectorUse, Vec2 } from '@/domain/types';
import { bbox, pointInPolygon } from '@/domain/geometry';
import { fbm, heightNoPad, implantPadAmount, noise2, smoothstep } from '../terrain-height';

// Campo de cobertura do solo por perfil (serra, planície, colinas): a MESMA função
// pinta o relevo e decide onde nascem as árvores. Cobertura ilustrativa, não mapeamento.

export interface LandField {
  /** 0..1 densidade de mata. */
  forest(x: number, y: number): number;
  /** Cor do solo para o vértice (h = altura, slope 0..1). */
  colorAt(x: number, y: number, h: number, slope: number, out: THREE.Color): THREE.Color;
  /** Setor (grandes áreas) que contém o ponto. */
  sectorAt(x: number, y: number): SectorUse | null;
  /** Ponto dentro de algum terreno do estudo. */
  inLot(x: number, y: number): string | null;
  /** Platô de implantação em foco (cor de solo exposto). */
  setPad(p: { cx: number; cy: number; w: number; d: number; c: number; s: number } | null): void;
}

const col = (h: string) => new THREE.Color(h);
const C = {
  meadow: col('#8F9C63'),
  meadow2: col('#A3A673'),
  pasture: col('#A4A26E'),
  dry: col('#B6A77A'),
  forest: col('#3B4A36'),
  forest2: col('#4A5A40'),
  rock: col('#8F877A'),
  rockLight: col('#ABA392'),
  shore: col('#6E7656'),
  soil: col('#A68B67'),
  soilDark: col('#8D7556'),
  field: col('#B8AE80'),
  fieldGreen: col('#8E9A5E'),
  crop: col('#9AA463'),
  urban: col('#B9B2A4'),
  valley: col('#7E8E58'),
  road: col('#9A8C70'),
  gravel: col('#B2A283'),
  asphalt: col('#77786F'),
};

/** Grade de segmentos de estrada: distância à estrada mais próxima sem varrer tudo por vértice. */
function roadIndex(roads: LandStudy['land']['roads']) {
  const cell = 48;
  const segs: { ax: number; ay: number; bx: number; by: number; hw: number; kind: string }[] = [];
  const grid = new Map<string, number[]>();
  for (const r of roads) {
    const hw = r.width / 2;
    for (let i = 0; i < r.points.length - 1; i++) {
      const [ax, ay] = r.points[i];
      const [bx, by] = r.points[i + 1];
      const id = segs.push({ ax, ay, bx, by, hw, kind: r.kind }) - 1;
      const m = hw + 14;
      const i0 = Math.floor((Math.min(ax, bx) - m) / cell), i1 = Math.floor((Math.max(ax, bx) + m) / cell);
      const j0 = Math.floor((Math.min(ay, by) - m) / cell), j1 = Math.floor((Math.max(ay, by) + m) / cell);
      for (let ii = i0; ii <= i1; ii++)
        for (let jj = j0; jj <= j1; jj++) {
          const k = `${ii},${jj}`;
          const l = grid.get(k);
          if (l) l.push(id);
          else grid.set(k, [id]);
        }
    }
  }
  /** Retorna 0..1 de cobertura de estrada e o tipo. */
  return (x: number, y: number): { t: number; kind: string } | null => {
    const l = grid.get(`${Math.floor(x / cell)},${Math.floor(y / cell)}`);
    if (!l) return null;
    let best = 0;
    let kind = '';
    for (const id of l) {
      const g = segs[id];
      const dx = g.bx - g.ax, dy = g.by - g.ay;
      const L2 = dx * dx + dy * dy || 1;
      const u = Math.min(1, Math.max(0, ((x - g.ax) * dx + (y - g.ay) * dy) / L2));
      const d = Math.hypot(x - g.ax - dx * u, y - g.ay - dy * u);
      const soft = g.kind === 'highway' ? 8 : g.kind === 'paved' ? 5 : 3.5;
      const t = 1 - smoothstep(g.hw - 0.6, g.hw + soft, d);
      if (t > best) {
        best = t;
        kind = g.kind;
      }
    }
    return best > 0 ? { t: best, kind } : null;
  };
}

interface Poly { ring: Vec2[]; bb: { x0: number; y0: number; x1: number; y1: number } }
const poly = (ring: Vec2[]): Poly => ({ ring, bb: bbox(ring) });
const inPoly = (p: Poly, x: number, y: number) => x >= p.bb.x0 && x <= p.bb.x1 && y >= p.bb.y0 && y <= p.bb.y1 && pointInPolygon([x, y], p.ring);

export function createLandField(study: LandStudy): LandField {
  const land = study.land;
  const lots = study.lots.filter((l) => l.boundary).map((l) => ({ id: l.id, p: poly(l.boundary!) }));
  const sectors = study.sectors.map((s) => ({ use: s.use, p: poly(s.ring) }));
  const R = land.relief;
  let pad: { cx: number; cy: number; w: number; d: number; c: number; s: number } | null = null;

  const inLot = (x: number, y: number) => {
    for (const l of lots) if (inPoly(l.p, x, y)) return l.id;
    return null;
  };
  const sectorAt = (x: number, y: number): SectorUse | null => {
    // ordem: setores pequenos (sede, lago, pomar, apoio) vencem os grandes
    let hit: SectorUse | null = null;
    for (const s of sectors) {
      if (!inPoly(s.p, x, y)) continue;
      if (s.use === 'sede' || s.use === 'lago' || s.use === 'pomar' || s.use === 'apoio') return s.use;
      hit = s.use;
    }
    return hit;
  };
  const padTint = (x: number, y: number) => {
    if (!pad) return 0;
    const dx = x - pad.cx, dy = y - pad.cy;
    const lx = Math.abs(dx * pad.c + dy * pad.s) - pad.w / 2;
    const ly = Math.abs(-dx * pad.s + dy * pad.c) - pad.d / 2;
    const d = Math.hypot(Math.max(lx, 0), Math.max(ly, 0));
    const inside = lx <= 0 && ly <= 0 ? 1 : 0;
    return Math.max(inside * 0.85, 1 - smoothstep(0, 9, d)) * implantPadAmount();
  };

  let forest: (x: number, y: number) => number;
  let colorAt: LandField['colorAt'];

  if (land.profile === 'serra') {
    const yv = (x: number) => R.valleyBase + R.valleyAmp * Math.sin(x / R.valleyWave);
    forest = (x, y) => {
      const d = y - yv(x);
      const n = fbm(x / 210 + 11.3, y / 210 - 5.1, 4) * 0.5 + 0.5;
      // mata nas ravinas e na serra alta; campos de altitude na meia-encosta; mata ciliar no vale
      let f = (n - 0.4) * 2.3;
      f += smoothstep(480, 700, d) * 0.6;
      f += (1 - smoothstep(0, 60, Math.abs(d + 10))) * 0.5;
      if (d < -120) f += smoothstep(-120, -500, d) * 0.45;
      if (inLot(x, y)) f -= 0.9; // terrenos: campo aberto com árvores esparsas
      return Math.min(1, Math.max(0, f));
    };
    colorAt = (x, y, h, slope, out) => {
      const d = y - yv(x);
      const n = noise2(x / 120, y / 120) * 0.5 + 0.5;
      out.copy(C.meadow).lerp(C.meadow2, smoothstep(0.3, 0.8, n) * 0.8);
      out.lerp(C.valley, (1 - smoothstep(0, 90, Math.abs(d))) * 0.5);
      const f = forest(x, y);
      out.lerp(n > 0.5 ? C.forest : C.forest2, smoothstep(0.12, 0.5, f));
      out.lerp(C.rock, smoothstep(0.55, 0.9, slope) * 0.8);
      out.lerp(C.rockLight, smoothstep(0.75, 1, slope) * smoothstep(300, 600, h) * 0.6);
      const t = padTint(x, y);
      if (t > 0) out.lerp(C.soil, t);
      return out;
    };
  } else if (land.profile === 'plain') {
    const town = land.town ?? null;
    forest = (x, y) => {
      const n = fbm(x / 300 + 2.1, y / 300 + 7.7, 4) * 0.5 + 0.5;
      let f = (n - 0.62) * 2.2;
      if (town) f -= 1 - smoothstep(town.r * 0.6, town.r * 1.1, Math.hypot(x - town.cx, y - town.cy));
      if (inLot(x, y)) f = 0;
      return Math.min(1, Math.max(0, f));
    };
    colorAt = (x, y, h, slope, out) => {
      // talhões retangulares ao redor (lavoura/pasto), áreas do estudo em campo roçado
      const cx = Math.floor((x + 3000) / 260), cy = Math.floor((y + 3000) / 210);
      const k = (Math.sin(cx * 12.9898 + cy * 78.233) * 43758.5453) % 1;
      const kk = Math.abs(k);
      out.copy(kk < 0.33 ? C.field : kk < 0.66 ? C.fieldGreen : C.crop);
      const n = noise2(x / 60, y / 60) * 0.5 + 0.5;
      out.lerp(C.dry, n * 0.25);
      if (inLot(x, y)) out.copy(C.pasture).lerp(C.dry, n * 0.4);
      const f = forest(x, y);
      out.lerp(C.forest2, smoothstep(0.1, 0.5, f));
      if (town) out.lerp(C.urban, (1 - smoothstep(town.r * 0.7, town.r * 1.05, Math.hypot(x - town.cx, y - town.cy))) * 0.7);
      out.lerp(C.rock, smoothstep(0.6, 0.95, slope) * 0.5);
      const t = padTint(x, y);
      if (t > 0) out.lerp(C.soilDark, t * 0.8);
      return out;
    };
  } else {
    forest = (x, y) => {
      const n = fbm(x / 340 + 4.2, y / 340 - 9.1, 4) * 0.5 + 0.5;
      let f = (n - 0.58) * 2.4; // capões
      // borda irregular: o setor é ilustrativo, a mata não precisa ser um retângulo
      const jx = noise2(x / 70 + 1.7, y / 70) * 34, jy = noise2(x / 70, y / 70 - 4.2) * 34;
      const s = sectorAt(x + jx, y + jy);
      if (s === 'mata' || s === 'reserva') f = 0.75 + n * 0.3;
      else if (s === 'pasto' || s === 'sede' || s === 'apoio' || s === 'lago' || s === 'pomar') f = Math.min(f, 0.05);
      // mata ciliar perto da água
      for (const w of land.water) {
        const e = Math.hypot((x - w.cx) / (w.rx * 1.8), (y - w.cy) / (w.ry * 1.8));
        if (e < 1.25 && e > 0.75) f = Math.max(f, 0.55 * (1 - Math.abs(e - 1) * 4));
      }
      return Math.min(1, Math.max(0, f));
    };
    colorAt = (x, y, h, slope, out) => {
      const n = noise2(x / 160, y / 160) * 0.5 + 0.5;
      const m = noise2(x / 45 + 3, y / 45 - 1) * 0.5 + 0.5;
      // pasto mais verde e com variação: menos bege lavado na vista territorial
      out.copy(C.meadow).lerp(C.pasture, smoothstep(0.3, 0.8, n) * 0.75);
      out.lerp(C.dry, smoothstep(0.72, 0.95, n) * 0.35);
      out.lerp(C.fieldGreen, m * 0.22);
      const s = sectorAt(x, y);
      if (s === 'pasto') out.lerp(C.fieldGreen, 0.25);
      if (s === 'pomar') out.lerp(C.crop, 0.35);
      const f = forest(x, y);
      out.lerp(n > 0.5 ? C.forest : C.forest2, smoothstep(0.15, 0.55, f));
      out.lerp(C.rock, smoothstep(0.6, 0.95, slope) * 0.6);
      const t = padTint(x, y);
      if (t > 0) out.lerp(C.soil, t);
      return out;
    };
  }

  // margens de água: lama/capim úmido; leito das estradas tingido no próprio relevo
  // (legível de longe e sem frestas onde a faixa assentada cruza dobras do terreno)
  const roadAt = roadIndex(land.roads);
  const baseColor = colorAt;
  colorAt = (x, y, h, slope, out) => {
    baseColor(x, y, h, slope, out);
    const r = roadAt(x, y);
    if (r) out.lerp(r.kind === 'highway' || r.kind === 'paved' ? C.asphalt : r.kind === 'internal' ? C.gravel : C.road, r.t * 0.85);
    for (const w of land.water) {
      const dx = x - w.cx, dy = y - w.cy;
      const c = Math.cos(w.rot), s = Math.sin(w.rot);
      const e = Math.hypot((dx * c + dy * s) / w.rx, (-dx * s + dy * c) / w.ry);
      if (e < 1.6) out.lerp(C.shore, 1 - smoothstep(1.0, 1.6, e));
    }
    return out;
  };

  return {
    forest,
    colorAt,
    sectorAt,
    inLot,
    setPad(p) {
      pad = p;
    },
  };
}

/** Altura do terreno sem platô — útil para quem assenta objetos permanentes. */
export const groundAt = heightNoPad;
