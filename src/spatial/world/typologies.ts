import * as THREE from 'three';
import type { ConstructionScenario, Lot, Vec2 } from '@/domain/types';
import type { MaterialSet } from '../palette';
import { Buckets, box } from './builder';
import {
  addVolume,
  finishBuild,
  gableEnds,
  gableRoof,
  hipRoof,
  newParts,
  postsAlong,
  railing,
  type AnchorKey,
  type HouseBuild,
  type HouseFrame,
  type Part,
  type TourStop,
} from './building-kit';

// Tipologias CONCEITUAIS dos terrenos livres. Coordenadas locais: origem no centro do
// platô, y = 0 no piso, +z para a frente (vista, via ou pátio), x lateral. Volumetria
// ilustrativa — não é projeto, aprovação nem capacidade construtiva do terreno.

type Parts = Record<Part, Buckets>;
type V3 = [number, number, number];
interface TypologyOut {
  anchors: Record<AnchorKey, { eye: V3; target: V3 }>;
  box: { center: V3; size: V3 };
  stops?: TourStop[];
  cutLift?: number;
}

const rbox = (w: number, h: number, d: number, x: number, y: number, z: number, rotY = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rotY) g.rotateY(rotY);
  return g.translate(x, y, z);
};
const cyl = (r: number, h: number, x: number, y: number, z: number, seg = 10) => new THREE.CylinderGeometry(r, r, h, seg).translate(x, y + h / 2, z);
const furn = (b: Buckets, mat: string, x: number, z: number, w: number, d: number, h: number, y = 0.06) => b.add(mat, box(w, h, d, x, y + h / 2, z));

// ---------------------------------------------------------------- chalé de encosta (natureza)
function chale(P: Parts, g: number): TypologyOut {
  const x0 = -6.5, x1 = 6.5, z0 = -2, z1 = 9, H = 3.0, rise = 5.6;
  P.base.add('stone', box(14.2, 2.6, 11.8, 0, -1.3, (z0 + z1) / 2));
  addVolume(P, { x0, x1, z0, z1, y0: 0, h: H, front: 'glass', back: 'windows', left: 'window', right: 'door', part: 'base', floorMat: true, wall: 'timber', ceiling: false });
  // mezanino sob a cobertura
  P.upper.add('timber', box(12.6, 0.24, 5.6, 0, H + 0.12, z0 + 2.9));
  P.upper.add('interiorFloor', box(12.4, 0.05, 5.4, 0, H + 0.26, z0 + 2.9));
  furn(P.upper, 'furniture', 2.4, z0 + 2.4, 1.8, 2.1, 0.5, H + 0.28);
  furn(P.upper, 'fabric', 2.4, z0 + 1.2, 1.8, 0.3, 0.6, H + 0.28);
  railing(P.upper, [x0 + 0.4, z0 + 5.7], [x1 - 0.4, z0 + 5.7], H + 0.24, 'timber', 0.95);
  // oitões: frente toda em vidro (vista do vale), fundos em madeira
  gableEnds(P.upper, 'glass', { cx: 0, cz: (z0 + z1) / 2, w: 13, d: 11, y: H, rise: rise - 0.15, ridge: 'z', thick: 0.06, only: [1] });
  for (const t of [-4.2, -2.1, 0, 2.1, 4.2]) {
    const hgt = (rise - 0.2) * (1 - Math.abs(t) / 6.5);
    P.upper.add('frame', box(0.1, hgt, 0.12, t, H + hgt / 2, z1 - 0.04));
  }
  P.upper.add('frame', box(13, 0.1, 0.12, 0, H + 1.6, z1 - 0.04));
  gableEnds(P.upper, 'timber', { cx: 0, cz: (z0 + z1) / 2, w: 13, d: 11, y: H, rise: rise - 0.15, ridge: 'z', only: [-1] });
  gableRoof(P.roof, 'dock', { cx: 0, cz: (z0 + z1) / 2, w: 13, d: 11, y: H, rise, overhang: 1.0, thick: 0.32, ridge: 'z' });
  P.roof.add('interiorCeiling', box(12.2, 0.08, 10.4, 0, H + 0.02, (z0 + z1) / 2 - 2.6));
  // lareira de pedra (chaminé atravessa a cobertura)
  P.base.add('stone', box(1.5, H + rise + 1.4, 1.5, x0 - 0.55, (H + rise + 1.4) / 2, 2.6));
  furn(P.base, 'stone', x0 + 0.9, 2.6, 0.9, 1.9, 1.1);
  // varanda em balanço sobre o vale
  P.base.add('timber', box(13.6, 0.26, 3.6, 0, -0.13, z1 + 1.8));
  P.base.add('deck', box(13.4, 0.05, 3.4, 0, 0.02, z1 + 1.8));
  railing(P.base, [x0 - 0.2, z1 + 3.5], [x1 + 0.2, z1 + 3.5], 0);
  railing(P.base, [x0 - 0.2, z1 + 0.1], [x0 - 0.2, z1 + 3.5], 0);
  railing(P.base, [x1 + 0.2, z1 + 0.1], [x1 + 0.2, z1 + 3.5], 0);
  for (const sx of [-1, 1]) P.base.add('timber', rbox(0.22, 3.6, 0.22, sx * 5.8, -1.7, z1 + 2.4));
  // interior: estar voltado ao vidro, cozinha ao fundo
  furn(P.base, 'fabric', 0.6, z1 - 3.2, 3.4, 0.95, 0.8);
  furn(P.base, 'wood', 0.6, z1 - 1.8, 1.4, 0.8, 0.4);
  furn(P.base, 'wood', -2.6, z0 + 2.4, 2.2, 1.0, 0.76);
  furn(P.base, 'concrete', 3.6, z0 + 0.7, 3.4, 0.9, 0.95);
  // acesso: degraus de pedra e caminho
  P.site.add('stone', box(2.2, 0.3, 6, x1 + 2.6, -0.2, z0 + 3));
  P.site.add('soil', box(4, 0.06, 9, x1 + 4.5, -0.33, z0 - 2));
  return {
    anchors: {
      facade: { eye: [10.5, 1.2, 25], target: [-0.5, 3.6, 4] },
      plan: { eye: [3, 19, 16], target: [0, 0, 3.5] },
      living: { eye: [3.2, 1.6, z0 + 1.4], target: [-1.2, 1.3, 30] },
      terrace: { eye: [-5.2, 1.7, z1 + 3.0], target: [9, -1.5, 60] },
    },
    box: { center: [0, 4.2, 4.5], size: [16, 11, 15.5] },
    cutLift: 9,
  };
}

// ---------------------------------------------------------------- casa de fazenda (natureza e grandes áreas)
function casaFazenda(P: Parts, g: number, scale = 1): TypologyOut {
  const s = scale;
  const H = 3.1;
  const mz0 = -3 * s, mz1 = 7 * s, mx0 = -12 * s, mx1 = 12 * s;
  const wz0 = -13 * s, wx0 = 4 * s, wx1 = 12 * s;
  const vz = mz1 + 3; // varanda frontal
  // embasamento de pedra e piso da varanda
  P.base.add('stone', box(mx1 - mx0 + 3.6, 0.9, mz1 - mz0 + 3.6, (mx0 + mx1) / 2 + 1.5, -0.45, (mz0 + vz) / 2 - 1.2));
  P.base.add('stone', box(wx1 - wx0 + 0.8, 0.9, mz0 - wz0 + 0.8, (wx0 + wx1) / 2, -0.45, (wz0 + mz0) / 2));
  P.base.add('sidewalk', box(mx1 - mx0 + 3.4, 0.06, 3.2, (mx0 + mx1) / 2 + 1.5, 0.03, mz1 + 1.6));
  P.base.add('sidewalk', box(3.2, 0.06, mz1 - mz0, mx1 + 1.6, 0.03, (mz0 + mz1) / 2));
  P.base.add('stone', box(4, 0.3, 1.2, 0, -0.15, vz + 0.8));
  // ala principal (três ambientes) e ala lateral (quartos)
  const a = mx0 + (mx1 - mx0) / 3, b = mx0 + ((mx1 - mx0) * 2) / 3;
  addVolume(P, { x0: mx0, x1: a, z0: mz0, z1: mz1, y0: 0, h: H, front: 'windows', back: 'windows', left: 'windows', part: 'base', floorMat: true, wall: 'plaster' });
  addVolume(P, { x0: a, x1: b, z0: mz0, z1: mz1, y0: 0, h: H, front: 'portal', back: 'window', part: 'base', floorMat: true, wall: 'plaster' });
  addVolume(P, { x0: b, x1: mx1, z0: mz0, z1: mz1, y0: 0, h: H, front: 'windows', right: 'windows', part: 'base', floorMat: true, wall: 'plaster' });
  addVolume(P, { x0: wx0, x1: wx1, z0: wz0, z1: mz0, y0: 0, h: H, back: 'windows', left: 'windows', right: 'windows', part: 'base', floorMat: true, wall: 'plaster' });
  // divisórias internas baixas (leitura da planta)
  P.base.add('plaster', box(0.14, H - 0.2, mz1 - mz0 - 1.4, a, (H - 0.2) / 2, (mz0 + mz1) / 2 - 0.7));
  P.base.add('plaster', box(0.14, H - 0.2, mz1 - mz0 - 1.4, b, (H - 0.2) / 2, (mz0 + mz1) / 2 + 0.7));
  // pilares de madeira da varanda contínua (frente e lateral direita)
  postsAlong(P.base, 'timber', [mx0 - 0.3, vz - 0.2], [mx1 + 2.9, vz - 0.2], 0, H, 0.22, 2.7 * s);
  postsAlong(P.base, 'timber', [mx1 + 2.9, vz - 0.2], [mx1 + 2.9, mz0], 0, H, 0.22, 2.7 * s);
  P.upper.add('timber', box(mx1 - mx0 + 3.4, 0.26, 0.24, (mx0 + mx1) / 2 + 1.5, H - 0.13, vz - 0.2));
  P.upper.add('timber', box(0.24, 0.26, vz - mz0, mx1 + 2.9, H - 0.13, (vz + mz0) / 2));
  // coberturas de quatro águas, telha cerâmica
  hipRoof(P.roof, 'tile', { cx: (mx0 + mx1) / 2 + 1.5, cz: (mz0 + vz) / 2 - 0.1, w: mx1 - mx0 + 3, d: vz - mz0 + 0.2, y: H, rise: 2.9, overhang: 0.7 });
  hipRoof(P.roof, 'tile', { cx: (wx0 + wx1) / 2, cz: (wz0 + mz0) / 2, w: wx1 - wx0, d: mz0 - wz0 + 2, y: H, rise: 2.3, overhang: 0.7 });
  // interior: mesa longa, fogão a lenha, estar
  furn(P.base, 'wood', (a + b) / 2, (mz0 + mz1) / 2 + 0.6, 3.2, 1.0, 0.76);
  furn(P.base, 'stone', mx0 + 1.2, mz0 + 1.1, 2.0, 0.9, 0.9);
  furn(P.base, 'concrete', mx0 + 3.7, mz0 + 0.7, 2.8, 0.7, 0.92);
  furn(P.base, 'fabric', b + 3.8, (mz0 + mz1) / 2 + 1.4, 3.0, 0.9, 0.8);
  furn(P.base, 'wood', b + 3.8, (mz0 + mz1) / 2 - 0.2, 1.3, 0.8, 0.4);
  for (const zz of [wz0 + 2.6, wz0 + 6.8]) furn(P.base, 'furniture', (wx0 + wx1) / 2, zz, 1.8, 2.1, 0.55);
  // cadeiras na varanda
  for (let i = 0; i < 3; i++) furn(P.base, 'timber', mx0 + 3 + i * 1.6, mz1 + 1.9, 0.7, 0.7, 0.45);
  // terreiro de chão batido à frente
  P.site.add('soil', box(mx1 - mx0 + 10, 0.06, 10, 2, -0.33, vz + 6));
  return {
    anchors: {
      facade: { eye: [15 * s + 2, 1.7, vz + 17], target: [-1, 2.2, mz0 + 2] },
      plan: { eye: [4, 23 * s + 4, vz + 13], target: [0, 0, -2.5 * s] },
      living: { eye: [b + 1.2, 1.6, mz0 + 1.6], target: [mx0 + 1, 1.45, mz1 + 6] },
      terrace: { eye: [mx0 - 0.2, 1.65, vz - 1.4], target: [mx1 + 6, 1.4, vz - 1.2] },
    },
    box: { center: [1.5, 3.6, (wz0 + vz) / 2], size: [mx1 - mx0 + 6, 8.5, vz - wz0 + 3] },
    cutLift: 8,
  };
}

// ---------------------------------------------------------------- mansão contemporânea (grandes áreas)
function mansao(P: Parts, g: number): TypologyOut {
  const H = 3.4;
  P.base.add('concreteDark', box(32, 0.9, 18, 0, -0.45, 0));
  addVolume(P, { x0: -15, x1: -3, z0: -8, z1: 8, y0: 0, h: H, front: 'glass', back: 'half', left: 'solid', part: 'base', floorMat: true });
  addVolume(P, { x0: -3, x1: 15, z0: -8, z1: 8, y0: 0, h: H, front: 'glass', back: 'door', right: 'glass', part: 'base', floorMat: true });
  // pavimento superior em balanço (6 m à direita), brises de madeira na frente
  addVolume(P, { x0: -13, x1: 21, z0: -6, z1: 6, y0: H + 0.35, h: 3.2, front: 'slat', back: 'glass', left: 'solid', right: 'glass', part: 'upper', floorMat: true });
  P.upper.add('concrete', box(37, 0.4, 19, 3, H + 0.15, 0));
  P.roof.add('concrete', box(37.4, 0.45, 15.4, 4, H + 0.35 + 3.2 + 0.22, 0));
  // piscina de raia e deck
  P.site.add('deck', box(34, 0.3, 12, 0, -0.2, 15));
  P.site.add('water', box(24, 0.08, 4.6, -1, 0.0, 15.5));
  P.site.add('stone', box(24.8, 0.12, 0.4, -1, 0.0, 13));
  for (let i = 0; i < 4; i++) furn(P.site, 'furniture', -10 + i * 3, 19.5, 0.75, 1.9, 0.35, -0.05);
  // interior
  furn(P.base, 'fabric', 4, 2.5, 4.2, 1.0, 0.8);
  furn(P.base, 'wood', 4, 4.2, 1.6, 0.9, 0.4);
  furn(P.base, 'concrete', -9, 0, 4.0, 1.1, 0.95);
  furn(P.base, 'wood', -9, 3.6, 3.0, 1.1, 0.76);
  furn(P.base, 'concrete', 11, -5.5, 0.2, 4.6, 3.2);
  for (const x of [-8, 0, 10]) furn(P.upper, 'furniture', x, -2, 2.0, 2.2, 0.55, H + 0.4);
  return {
    anchors: {
      facade: { eye: [22, 1.7, 40], target: [2, 3.4, 0] },
      plan: { eye: [6, 30, 24], target: [2, 0, 1] },
      living: { eye: [-6, 1.6, -3.5], target: [9, 1.2, 32] },
      terrace: { eye: [-15, 1.6, 20], target: [4, 3.2, 1] },
    },
    box: { center: [3, 4.2, 4], size: [42, 9.5, 30] },
    cutLift: 9,
  };
}

// ---------------------------------------------------------------- sede organizada como fazenda (grandes áreas)
function sedeFazenda(P: Parts, g: number): TypologyOut {
  // casa-sede compacta à esquerda da frente
  const cx = -12, cz = 12, H = 3.0;
  P.base.add('stone', box(21, 0.8, 13, cx + 1, -0.4, cz + 0.6));
  addVolume(P, { x0: cx - 9, x1: cx + 9, z0: cz - 4.5, z1: cz + 4.5, y0: 0, h: H, front: 'portal', back: 'windows', left: 'windows', right: 'windows', part: 'base', floorMat: true, wall: 'plaster' });
  postsAlong(P.base, 'timber', [cx - 9.3, cz + 7.2], [cx + 9.3, cz + 7.2], 0, H, 0.2, 2.6);
  P.base.add('sidewalk', box(19, 0.06, 2.8, cx, 0.03, cz + 5.9));
  hipRoof(P.roof, 'tile', { cx, cz: cz + 1.4, w: 19.4, d: 11.8, y: H, rise: 2.6, overhang: 0.7 });
  furn(P.base, 'wood', cx, cz, 3.0, 1.0, 0.76);
  furn(P.base, 'fabric', cx + 5, cz + 1, 2.8, 0.9, 0.8);
  furn(P.base, 'stone', cx - 7.6, cz - 3.2, 1.8, 0.9, 0.9);
  // galpão de máquinas aberto, cobertura metálica de duas águas
  const gx = 14, gz = -10;
  postsAlong(P.base, 'steel', [gx - 11, gz - 6.5], [gx + 11, gz - 6.5], 0, 5.2, 0.3, 4.4);
  postsAlong(P.base, 'steel', [gx - 11, gz + 6.5], [gx + 11, gz + 6.5], 0, 5.2, 0.3, 4.4);
  P.base.add('claddingDark', box(22.4, 5.2, 0.15, gx, 2.6, gz - 6.6));
  P.base.add('yard', box(22, 0.15, 13, gx, -0.28, gz));
  gableRoof(P.roof, 'metalRoof', { cx: gx, cz: gz, w: 22, d: 13, y: 5.2, rise: 1.8, overhang: 0.6, thick: 0.12, ridge: 'x' });
  P.base.add('shutter', box(3.2, 2.4, 5.5, gx - 5, 1.2, gz + 0.5));
  P.base.add('tile', box(2.4, 2.8, 3.6, gx + 3, 1.4, gz + 1));
  // caixa d'água elevada
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.base.add('timber', box(0.25, 8, 0.25, 27 + dx * 1.4, 4, 4 + dz * 1.4));
  P.base.add('cladding', cyl(1.9, 2.6, 27, 8, 4, 14));
  // curral: cerca de tábuas, chão batido
  const kx = -16, kz = -14, kw = 24, kd = 16;
  P.site.add('soil', box(kw, 0.06, kd, kx, -0.33, kz));
  const corners: Vec2[] = [[kx - kw / 2, kz - kd / 2], [kx + kw / 2, kz - kd / 2], [kx + kw / 2, kz + kd / 2], [kx - kw / 2, kz + kd / 2]];
  for (let i = 0; i < 4; i++) {
    const a = corners[i], c = corners[(i + 1) % 4];
    postsAlong(P.base, 'fence', a, c, -0.3, 1.7, 0.16, 2.4);
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const along = Math.abs(c[0] - a[0]) > 1;
    for (const y of [0.5, 0.95, 1.4]) P.base.add('fence', along ? box(L, 0.12, 0.06, (a[0] + c[0]) / 2, y, a[1]) : box(0.06, 0.12, L, a[0], y, (a[1] + c[1]) / 2));
  }
  P.base.add('wood', box(6, 0.8, 1.2, kx, 0.1, kz - 4));
  // pomar em grade
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 4; j++) {
      const x = 8 + i * 4.2, z = 8 + j * 4.2;
      P.base.add('timber', box(0.18, 1.2, 0.18, x, 0.3, z));
      P.base.add('canopy', new THREE.IcosahedronGeometry(1.5, 0).scale(1, 0.85, 1).translate(x, 2.1, z));
    }
  }
  // pátio de chão batido ligando tudo
  P.site.add('soil', box(36, 0.06, 14, 0, -0.33, 2));
  return {
    anchors: {
      facade: { eye: [-2, 1.7, 36], target: [-9, 2.4, 9] },
      plan: { eye: [6, 46, 38], target: [0, 0, -2] },
      living: { eye: [cx + 4, 1.6, cz - 2.4], target: [cx - 6, 1.4, cz + 9] },
      terrace: { eye: [cx + 6, 1.7, cz + 6], target: [gx, 2.5, gz] },
    },
    box: { center: [cx, 3.5, cz + 1], size: [22, 8, 16] },
    cutLift: 8,
  };
}

// ---------------------------------------------------------------- galpões (industrial)
interface ShedSpec {
  /** Cota do pátio (local, abaixo do piso da doca). */
  g: number;
  x0: number; x1: number; z0: number; z1: number; h: number; rise: number;
  docks?: { side: 'front' | 'back' | 'right'; n: number; from?: number; to?: number }[];
  racks?: boolean;
}

function shed(P: Parts, o: ShedSpec) {
  const w = o.x1 - o.x0, d = o.z1 - o.z0, cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2;
  // laje e rodapé de concreto
  P.base.add('concreteDark', box(w + 1.2, -o.g + 0.3, d + 1.2, cx, (o.g - 0.3) / 2, cz));
  P.base.add('yard', box(w - 0.6, 0.06, d - 0.6, cx, 0.03, cz));
  const T = 0.3;
  const walls: { a: Vec2; c: Vec2; side: 'front' | 'back' | 'left' | 'right' }[] = [
    { a: [o.x0, o.z1], c: [o.x1, o.z1], side: 'front' },
    { a: [o.x0, o.z0], c: [o.x1, o.z0], side: 'back' },
    { a: [o.x0, o.z0], c: [o.x0, o.z1], side: 'left' },
    { a: [o.x1, o.z0], c: [o.x1, o.z1], side: 'right' },
  ];
  for (const wl of walls) {
    const along = wl.side === 'front' || wl.side === 'back';
    const L = along ? w : d;
    const mx = (wl.a[0] + wl.c[0]) / 2, mz = (wl.a[1] + wl.c[1]) / 2;
    const out = wl.side === 'front' ? 1 : wl.side === 'back' ? -1 : wl.side === 'right' ? 1 : -1;
    const wall = (mat: string, y0: number, hh: number, t0 = 0, t1 = 1, push = 0, thick = T) => {
      const len = (t1 - t0) * L;
      const px = along ? o.x0 + w * ((t0 + t1) / 2) : mx + out * push;
      const pz = along ? mz + out * push : o.z0 + d * ((t0 + t1) / 2);
      P.base.add(mat, along ? box(len, hh, thick, px, y0 + hh / 2, pz) : box(thick, hh, len, px, y0 + hh / 2, pz));
    };
    wall('concreteDark', 0, 1.3);
    const dockSpec = o.docks?.find((k) => k.side === wl.side);
    if (dockSpec) {
      // docas: portas seccionais escuras, niveladoras e marquise contínua
      const from = dockSpec.from ?? 0.08, to = dockSpec.to ?? 0.92;
      const n = dockSpec.n;
      const dw = 3.2 / L;
      let t = 0;
      for (let i = 0; i < n; i++) {
        const c = from + ((to - from) * (i + 0.5)) / n;
        wall('cladding', 1.3, o.h - 1.3, t, c - dw / 2);
        wall('dock', 1.3, 3.3, c - dw / 2, c + dw / 2, 0.05, 0.2);
        wall('cladding', 4.6, o.h - 4.6, c - dw / 2, c + dw / 2);
        wall('dock', o.g, -o.g, c - dw / 2 - 0.25 / L, c + dw / 2 + 0.25 / L, 0.5, 1.0);
        t = c + dw / 2;
      }
      wall('cladding', 1.3, o.h - 1.3, t, 1);
      wall('claddingDark', 5.4, 0.25, from - 0.02, to + 0.02, 2.4, 4.6);
    } else {
      wall('cladding', 1.3, o.h - 1.3);
    }
    // nervuras verticais e faixa superior
    const n = Math.floor(L / 3);
    for (let i = 1; i < n; i++) wall('claddingDark', 1.3, o.h - 1.3, i / n - 0.06 / L, i / n + 0.06 / L, 0.16, 0.08);
    wall('claddingDark', o.h - 0.9, 0.9, 0, 1, 0.05, T + 0.05);
  }
  // oitões e cobertura de baixa inclinação com faixas translúcidas
  gableEnds(P.base, 'cladding', { cx, cz, w, d, y: o.h, rise: o.rise, ridge: 'x', thick: T });
  gableRoof(P.roof, 'metalRoof', { cx, cz, w, d, y: o.h, rise: o.rise, overhang: 0.8, thick: 0.18, ridge: 'x' });
  const th = Math.atan2(o.rise, d / 2);
  for (const sgn of [-1, 1]) {
    for (let i = 0; i < Math.floor(w / 12); i++) {
      const x = o.x0 + 6 + i * 12;
      const g = new THREE.BoxGeometry(2.2, 0.08, d / 2 - 3);
      g.rotateX(sgn * th);
      g.translate(x, o.h + o.rise / 2 + 0.16, cz + sgn * (d / 4));
      P.roof.add('skylight', g);
    }
  }
  P.roof.add('interiorCeiling', box(w - 2, 0.1, d - 2, cx, o.h - 0.4, cz));
  // porta-paletes (interior)
  if (o.racks) {
    const rows = Math.floor((d - 14) / 7);
    for (let r = 0; r < rows; r++) {
      const z = o.z0 + 6 + r * 7;
      const xs = o.x0 + 6, xe = o.x1 - 6;
      const L = xe - xs;
      const nU = Math.floor(L / 2.8);
      for (let i = 0; i <= nU; i++) for (const dz of [-0.55, 0.55]) P.base.add('steel', box(0.12, 9, 0.12, xs + (L * i) / nU, 4.9, z + dz));
      for (const y of [1.6, 3.6, 5.6, 7.6]) {
        for (const dz of [-0.55, 0.55]) P.base.add('rack', box(L, 0.16, 0.1, (xs + xe) / 2, y, z + dz));
        P.base.add('fabric', box(L - 1, 1.2, 1.0, (xs + xe) / 2, y + 0.7, z));
      }
    }
  }
}

function truck(b: Buckets, x: number, z: number, rotY: number, cab = 'tile', y0 = 0) {
  const c = Math.cos(rotY), s = Math.sin(rotY);
  const at = (lx: number, lz: number): [number, number] => [x + lx * c + lz * s, z - lx * s + lz * c];
  const [tx, tz] = at(0, 0);
  b.add('truck', rbox(2.6, 2.9, 13.6, tx, y0 + 2.75, tz, rotY));
  const [kx, kz] = at(0, 8.2);
  b.add(cab, rbox(2.5, 2.9, 2.4, kx, y0 + 1.95, kz, rotY));
  const [wx, wz] = at(0, 9.3);
  b.add('glass', rbox(2.3, 1.0, 0.1, wx, y0 + 2.6, wz, rotY));
  for (const lz of [-5.2, -3.8, 6.8, 8.6]) {
    const [ax, az] = at(0, lz);
    b.add('dock', rbox(2.7, 0.9, 0.95, ax, y0 + 0.45, az, rotY));
  }
}

function parking(P: Parts, g: number, x0: number, x1: number, z0: number, z1: number) {
  P.site.add('asphalt', box(x1 - x0, 0.06, z1 - z0, (x0 + x1) / 2, g + 0.03, (z0 + z1) / 2));
  for (let x = x0 + 1.5; x <= x1 - 1.5; x += 2.6) {
    P.site.add('paint', box(0.12, 0.02, 5, x, g + 0.07, z0 + 3));
    P.site.add('paint', box(0.12, 0.02, 5, x, g + 0.07, z1 - 3));
  }
}

function portaria(P: Parts, g: number, x: number, z: number) {
  P.base.add('concrete', box(5, 3, 4, x, g + 1.5, z));
  P.base.add('glass', box(5.05, 1.2, 4.05, x, g + 1.9, z));
  P.roof.add('concrete', box(7, 0.3, 6, x, g + 3.15, z));
  P.base.add('paint', box(0.15, 0.15, 7, x + 4, g + 1.1, z));
}

function galpaoLogistico(P: Parts, g: number): TypologyOut {
  shed(P, { g, x0: -75, x1: 75, z0: -55, z1: 25, h: 12, rise: 3, docks: [{ side: 'front', n: 16 }], racks: true });
  // escritório de canto (mezanino) e pátio de manobra
  addVolume(P, { x0: 52, x1: 75, z0: 25, z1: 33, y0: 0, h: 3.4, front: 'glass', left: 'glass', right: 'solid', part: 'base', floorMat: true });
  P.base.add('concreteDark', box(23.4, -g, 8.4, 63.5, g / 2, 29));
  P.roof.add('concrete', box(24, 0.35, 9, 63.5, 3.55, 29));
  P.site.add('yard', box(150, 0.06, 37, 0, g + 0.03, 44));
  for (let i = 0; i < 10; i++) P.site.add('paint', box(0.2, 0.02, 16, -66 + i * 9, g + 0.07, 34));
  parking(P, g, -70, 25, 68, 86);
  portaria(P, g, 62, 92);
  for (const [i, x] of [-55, -37, -10, 8, 35].entries()) truck(P.base, x, 25 + 8.5, 0, i % 2 ? 'shutter' : 'tile', g);
  truck(P.base, 40, 50, Math.PI / 2 + 0.25, 'tile', g);
  return {
    anchors: {
      facade: { eye: [70, 5, 125], target: [-4, 8, 8] },
      plan: { eye: [-34, 3.4, 54], target: [14, 3, 24] },
      living: { eye: [-62, 7.5, -3], target: [40, 4.5, -38] },
      terrace: { eye: [92, 38, 104], target: [-8, 0, 30] },
    },
    box: { center: [0, 8, -15], size: [154, 18, 84] },
    stops: [
      { anchor: 'facade', fov: 46, cut: false },
      { anchor: 'plan', fov: 50, cut: false },
      { anchor: 'living', fov: 62, cut: true },
      { anchor: 'terrace', fov: 46, cut: false },
    ],
    cutLift: 24,
  };
}

function galpaoAdm(P: Parts, g: number): TypologyOut {
  shed(P, { g, x0: -55, x1: 55, z0: -50, z1: 20, h: 11, rise: 2.6, docks: [{ side: 'right', n: 10 }], racks: true });
  // bloco administrativo de dois pavimentos voltado para a via
  addVolume(P, { x0: -50, x1: -10, z0: 20, z1: 34, y0: 0, h: 3.6, front: 'glass', left: 'solid', right: 'half', part: 'base', floorMat: true });
  addVolume(P, { x0: -50, x1: -10, z0: 20, z1: 34, y0: 3.9, h: 3.4, front: 'slat', left: 'solid', right: 'glass', part: 'upper', floorMat: true });
  P.upper.add('concrete', box(41.4, 0.35, 15.4, -30, 3.75, 27));
  P.roof.add('concrete', box(42, 0.4, 16, -30, 7.5, 27));
  for (let i = 0; i < 6; i++) furn(P.base, 'wood', -45 + i * 6, 28, 2.4, 1.2, 0.75);
  P.base.add('concreteDark', box(40.4, -g, 14.4, -30, g / 2, 27));
  P.site.add('yard', box(40, 0.06, 74, 75, g + 0.03, -15));
  parking(P, g, -55, 20, 42, 62);
  portaria(P, g, 80, 70);
  for (let i = 0; i < 4; i++) truck(P.base, 55 + 8.5, -40 + i * 13, Math.PI / 2, i % 2 ? 'shutter' : 'tile', g);
  return {
    anchors: {
      facade: { eye: [30, 2.2, 108], target: [-14, 6, 22] },
      plan: { eye: [104, 3.6, 10], target: [56, 3, -18] },
      living: { eye: [-44, 7, -4], target: [42, 4.5, -38] },
      terrace: { eye: [112, 34, 70], target: [30, 0, -10] },
    },
    box: { center: [0, 7.5, -12], size: [114, 17, 96] },
    stops: [
      { anchor: 'facade', fov: 46, cut: false },
      { anchor: 'plan', fov: 50, cut: false },
      { anchor: 'living', fov: 62, cut: true },
      { anchor: 'terrace', fov: 46, cut: false },
    ],
    cutLift: 22,
  };
}

function galpaoModulos(P: Parts, g: number): TypologyOut {
  shed(P, { g, x0: -50, x1: 50, z0: -95, z1: -40, h: 10.5, rise: 2.4, docks: [{ side: 'front', n: 10 }], racks: true });
  shed(P, { g, x0: -50, x1: 50, z0: 5, z1: 60, h: 10.5, rise: 2.4, docks: [{ side: 'back', n: 10 }], racks: true });
  P.site.add('yard', box(100, 0.06, 45, 0, g + 0.03, -17.5));
  for (let i = 0; i < 9; i++) P.site.add('paint', box(0.2, 0.02, 12, -40 + i * 10, g + 0.07, -17.5));
  parking(P, g, -48, 30, 68, 88);
  portaria(P, g, 70, 92);
  truck(P.base, -25, -40 + 8.5, 0, 'tile', g);
  truck(P.base, 10, -40 + 8.5, 0, 'shutter', g);
  truck(P.base, -5, 5 - 8.5, Math.PI, 'tile', g);
  truck(P.base, 30, 5 - 8.5, Math.PI, 'shutter', g);
  return {
    anchors: {
      facade: { eye: [62, 3.4, 128], target: [0, 6, 36] },
      plan: { eye: [-44, 3.2, -14], target: [24, 2.8, -28] },
      living: { eye: [-38, 6.5, 44], target: [36, 4, 14] },
      terrace: { eye: [86, 40, -18], target: [0, 0, -16] },
    },
    box: { center: [0, 7, -17], size: [104, 16, 160] },
    stops: [
      { anchor: 'facade', fov: 46, cut: false },
      { anchor: 'plan', fov: 50, cut: false },
      { anchor: 'living', fov: 62, cut: true },
      { anchor: 'terrace', fov: 46, cut: false },
    ],
    cutLift: 20,
  };
}

const TYPOLOGIES: Record<string, (P: Parts, g: number) => TypologyOut> = {
  chale: chale,
  'casa-fazenda': (P, g) => casaFazenda(P, g, 1),
  'casa-sede': (P, g) => casaFazenda(P, g, 1.1),
  mansao,
  'sede-fazenda': sedeFazenda,
  'galpao-logistico': galpaoLogistico,
  'galpao-adm': galpaoAdm,
  'galpao-modulos': galpaoModulos,
};

export const typologyIds = () => Object.keys(TYPOLOGIES);

/** Altura do piso acima do platô (galpões: plataforma de doca). */
export const floorLiftFor = (typology: string) => (typology.startsWith('galpao') ? 1.2 : 0.35);

/** Quadro local no ponto de implantação: origem no centro do platô, piso em `floor`, +z = facing. */
export function implantFrame(lot: Lot, floor: number): HouseFrame {
  const im = lot.implant!;
  const zAxis = new THREE.Vector3(im.facing[0], 0, -im.facing[1]).normalize();
  const xAxis = new THREE.Vector3(zAxis.z, 0, -zAxis.x);
  const origin = new THREE.Vector3(im.x, floor, -im.y);
  const matrix = new THREE.Matrix4().makeBasis(xAxis, new THREE.Vector3(0, 1, 0), zAxis).setPosition(origin);
  return { origin, xAxis, zAxis, matrix, w: im.pad.w, d: im.pad.d };
}

/** Retângulo do platô em planta (contorno âmbar da implantação). */
export function padRing(lot: Lot, grow = 0): Vec2[] {
  const im = lot.implant!;
  const [fx, fy] = im.facing;
  const ux = fy, uy = -fx; // lateral (x local) em planta
  const hw = im.pad.w / 2 + grow, hd = im.pad.d / 2 + grow;
  const P = (a: number, b: number): Vec2 => [im.x + ux * a + fx * b, im.y + uy * a + fy * b];
  return [P(-hw, -hd), P(hw, -hd), P(hw, hd), P(-hw, hd)];
}

/** floor = cota do piso (platô + floorLiftFor). */
export function buildTypology(lot: Lot, scenario: ConstructionScenario, floor: number, M: MaterialSet, opts: { preview: boolean }): HouseBuild {
  const id = scenario.typology ?? scenario.id;
  const make = TYPOLOGIES[id] ?? TYPOLOGIES['casa-fazenda'];
  const P = newParts();
  const out = make(P, -floorLiftFor(id));
  const frame = implantFrame(lot, floor);
  const big = (lot.implant?.pad.w ?? 30) > 100;
  return finishBuild({
    parts: P,
    frame,
    M,
    preview: opts.preview,
    scenarioId: scenario.id,
    lotId: lot.id,
    envelope: { ring: padRing(lot), width: big ? 2.2 : 0.6, lift: big ? 0.5 : 0.35, step: big ? 6 : 2 },
    anchors: out.anchors,
    stops: out.stops,
    box: out.box,
    cutLift: out.cutLift,
  });
}
