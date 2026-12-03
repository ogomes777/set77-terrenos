import * as THREE from 'three';
import type { Lot, Masterplan } from '@/domain/types';
import { heightAt } from '../terrain-height';
import type { MaterialSet } from '../palette';
import { Buckets, box } from './builder';
import { ribbonGeometry } from './drape';

// Casas de BLOCKOUT conceitual: volumetria coerente com o envelope demonstrativo
// do lote (recuos fictícios). Não é projeto arquitetônico nem aprovação.

type Side = 'solid' | 'glass' | 'half' | 'slat' | 'door' | 'open';
type Part = 'base' | 'upper' | 'roof';
interface Vol {
  x0: number; x1: number; z0: number; z1: number; y0: number; h: number;
  front?: Side; back?: Side; left?: Side; right?: Side;
  part: Part;
  floorMat?: boolean;
}

export interface HouseFrame {
  origin: THREE.Vector3; // ponto na linha de recuo frontal, no nível do piso
  xAxis: THREE.Vector3;
  zAxis: THREE.Vector3; // para a rua
  matrix: THREE.Matrix4;
  w: number;
  d: number;
}

export interface HouseBuild {
  group: THREE.Group;
  base: THREE.Group;
  upper: THREE.Group;
  roof: THREE.Group;
  envelope: THREE.Mesh | null;
  frame: HouseFrame;
  scenarioId: string;
  lotId: string;
  /** Âncoras de câmera em coordenadas do mundo. */
  anchors: Record<'facade' | 'plan' | 'living' | 'terrace', { eye: THREE.Vector3; target: THREE.Vector3 }>;
  bbox: THREE.Box3;
  setGrowth(g: number): void;
  setCutaway(c: number): void;
  dispose(): void;
}

const ease = (g: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (g - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function footprintFor(scenarioId: string, lot: Lot, setback: { front: number; side: number; back: number }) {
  const ew = (lot.frontageM ?? 20) - 2 * setback.side;
  const ed = (lot.depthM ?? 30) - setback.front - setback.back;
  if (scenarioId === 'sc-terrea') return { w: Math.min(ew, 15), d: Math.min(ed, 14), ew, ed };
  if (scenarioId === 'sc-dois-pavimentos') return { w: Math.min(ew, 12.5), d: Math.min(ed, 12), ew, ed };
  return { w: Math.min(ew, 15.5), d: Math.min(ed, 15), ew, ed };
}

export function houseFrame(lot: Lot, plan: Masterplan, w: number, d: number): HouseFrame {
  const sb = plan.site.setbackRule;
  const [fx, fy] = lot.frontDir;
  const ox = lot.frontMid[0] - fx * sb.front;
  const oy = lot.frontMid[1] - fy * sb.front;
  // nível do piso: maior cota sob a projeção + plinto
  const ux = -fy, uy = fx;
  let hMax = -Infinity;
  for (const s of [0, 0.5, 1]) {
    for (const t of [-0.5, 0, 0.5]) {
      hMax = Math.max(hMax, heightAt(ox - fx * d * s + ux * w * t, oy - fy * d * s + uy * w * t));
    }
  }
  const origin = new THREE.Vector3(ox, hMax + 0.45, -oy);
  const zAxis = new THREE.Vector3(fx, 0, -fy).normalize();
  const xAxis = new THREE.Vector3(zAxis.z, 0, -zAxis.x);
  const matrix = new THREE.Matrix4().makeBasis(xAxis, new THREE.Vector3(0, 1, 0), zAxis).setPosition(origin);
  return { origin, xAxis, zAxis, matrix, w, d };
}

function layout(scenarioId: string, w: number, d: number) {
  const vols: Vol[] = [];
  const furn: { mat: keyof MaterialSet; x: number; z: number; w: number; d: number; h: number; y?: number; part?: Part }[] = [];
  const extras: { mat: keyof MaterialSet; g: THREE.BufferGeometry; part: Part }[] = [];
  const H = 3.3;
  if (scenarioId === 'sc-dois-pavimentos') {
    vols.push({ x0: -w / 2, x1: w / 2, z0: -d, z1: 0, y0: 0, h: H, front: 'door', back: 'glass', left: 'solid', right: 'half', part: 'base', floorMat: true });
    const ud = d * 0.74;
    vols.push({ x0: -w / 2, x1: w / 2, z0: -ud + 1.6, z1: 1.6, y0: H, h: 3.1, front: 'slat', back: 'glass', left: 'solid', right: 'solid', part: 'upper', floorMat: true });
    extras.push({ mat: 'concrete', g: box(w + 0.9, 0.4, ud + 0.9, 0, H + 3.1 + 0.2, -ud / 2 + 1.6), part: 'roof' });
    extras.push({ mat: 'concrete', g: box(w + 0.2, 0.3, d + 0.2, 0, H + 0.05, -d / 2), part: 'upper' });
    // estar, jantar, cozinha
    furn.push({ mat: 'fabric', x: w * 0.18, z: -d * 0.62, w: 3.4, d: 0.95, h: 0.8 });
    furn.push({ mat: 'wood', x: w * 0.18, z: -d * 0.42, w: 1.4, d: 0.8, h: 0.4 });
    furn.push({ mat: 'concrete', x: -w * 0.26, z: -d * 0.66, w: 2.8, d: 1.0, h: 0.95 });
    furn.push({ mat: 'wood', x: -w * 0.26, z: -d * 0.3, w: 2.2, d: 1.0, h: 0.76 });
    furn.push({ mat: 'furniture', x: -w / 2 + 0.4, z: -d * 0.62, w: 0.65, d: 4.2, h: 0.95 });
    furn.push({ mat: 'frame', x: -w / 2 + 1.0, z: -1.6, w: 1.1, d: 3.2, h: 3.2 });
    furn.push({ mat: 'furniture', x: w * 0.22, z: -d * 0.22 + 1.6, w: 1.8, d: 2.1, h: 0.55, y: H + 0.3, part: 'upper' });
    furn.push({ mat: 'furniture', x: -w * 0.22, z: -d * 0.22 + 1.6, w: 1.6, d: 2.0, h: 0.55, y: H + 0.3, part: 'upper' });
    furn.push({ mat: 'concrete', x: 0, z: -ud * 0.5 + 1.6, w: 0.15, d: ud - 0.4, h: 2.9, y: H + 0.2, part: 'upper' });
  } else if (scenarioId === 'sc-terrea') {
    const fd = 5.8;
    vols.push({ x0: -w / 2, x1: w / 2, z0: -fd, z1: 0, y0: 0, h: H, front: 'slat', back: 'open', left: 'solid', right: 'door', part: 'base', floorMat: true });
    vols.push({ x0: -w / 2, x1: w / 2 - 4.2, z0: -d, z1: -fd, y0: 0, h: H, front: 'open', back: 'glass', left: 'solid', right: 'glass', part: 'base', floorMat: true });
    extras.push({ mat: 'concrete', g: box(w + 2.6, 0.45, d + 2.4, 0, H + 0.22, -d / 2 + 0.1), part: 'roof' });
    // piscina de raia no quintal
    extras.push({ mat: 'deck', g: box(11, 0.3, 5, -w / 2 + 6.2, 0.0, -d - 4.2), part: 'base' });
    extras.push({ mat: 'water', g: box(9, 0.06, 2.8, -w / 2 + 6.2, 0.18, -d - 4.2), part: 'base' });
    furn.push({ mat: 'fabric', x: -w * 0.05, z: -d * 0.72, w: 3.6, d: 0.95, h: 0.8 });
    furn.push({ mat: 'wood', x: -w * 0.05, z: -d * 0.55, w: 1.5, d: 0.8, h: 0.4 });
    furn.push({ mat: 'concrete', x: -w * 0.32, z: -d * 0.5, w: 1.0, d: 3.0, h: 0.95 });
    furn.push({ mat: 'wood', x: w * 0.12, z: -d * 0.5, w: 2.4, d: 1.0, h: 0.76 });
    furn.push({ mat: 'concrete', x: -w * 0.12, z: -fd * 0.5, w: 0.15, d: fd - 0.4, h: 3.0 });
    furn.push({ mat: 'concrete', x: w * 0.18, z: -fd * 0.5, w: 0.15, d: fd - 0.4, h: 3.0 });
    furn.push({ mat: 'furniture', x: -w * 0.32, z: -fd * 0.55, w: 1.8, d: 2.1, h: 0.55 });
    furn.push({ mat: 'furniture', x: w * 0.03, z: -fd * 0.55, w: 1.6, d: 2.0, h: 0.55 });
    for (let i = 0; i < 4; i++) furn.push({ mat: 'furniture', x: -w / 2 + 2.2 + i * 2.4, z: -d - 7.2, w: 0.75, d: 1.9, h: 0.35 });
  } else {
    const fd = 5.5;
    const lw = 5.6;
    vols.push({ x0: -w / 2, x1: w / 2, z0: -fd, z1: 0, y0: 0, h: H, front: 'door', back: 'glass', left: 'solid', right: 'solid', part: 'base', floorMat: true });
    vols.push({ x0: -w / 2, x1: -w / 2 + lw, z0: -d, z1: -fd, y0: 0, h: H, front: 'open', back: 'solid', left: 'solid', right: 'glass', part: 'base', floorMat: true });
    extras.push({ mat: 'wood', g: box(w + 1.6, 0.4, fd + 1.6, 0, H + 0.2, -fd / 2), part: 'roof' });
    extras.push({ mat: 'wood', g: box(lw + 1.6, 0.4, d - fd + 0.8, -w / 2 + lw / 2, H + 0.2, -fd - (d - fd) / 2 - 0.4), part: 'roof' });
    // pátio com deck e espelho d'água
    extras.push({ mat: 'deck', g: box(w - lw - 1.0, 0.18, d - fd - 1.0, lw / 2 + 0.2, 0.0, -fd - (d - fd) / 2), part: 'base' });
    extras.push({ mat: 'water', g: box(3.2, 0.05, d - fd - 4.5, w / 2 - 2.6, 0.1, -fd - (d - fd) / 2), part: 'base' });
    furn.push({ mat: 'fabric', x: w * 0.15, z: -fd * 0.4, w: 3.2, d: 0.95, h: 0.8 });
    furn.push({ mat: 'wood', x: -w * 0.18, z: -fd * 0.5, w: 2.4, d: 1.0, h: 0.76 });
    furn.push({ mat: 'concrete', x: -w / 2 + lw / 2, z: -fd - 2.4, w: 2.6, d: 1.0, h: 0.95 });
    furn.push({ mat: 'furniture', x: -w / 2 + lw / 2, z: -d + 2.0, w: 1.8, d: 2.1, h: 0.55 });
  }
  return { vols, furn, extras };
}

function addSide(b: Buckets, side: Side, a: THREE.Vector2, c: THREE.Vector2, y0: number, h: number, outward: THREE.Vector2) {
  if (side === 'open') return;
  const T = 0.24;
  const L = a.distanceTo(c);
  const mid = a.clone().add(c).multiplyScalar(0.5);
  const alongX = Math.abs(c.x - a.x) > Math.abs(c.y - a.y);
  const seg = (mat: string, t0: number, t1: number, thick: number, yy = y0, hh = h, push = 0) => {
    const len = (t1 - t0) * L;
    const cx = a.x + (c.x - a.x) * ((t0 + t1) / 2) + outward.x * push;
    const cz = a.y + (c.y - a.y) * ((t0 + t1) / 2) + outward.y * push;
    b.add(mat, alongX ? box(len, hh, thick, cx, yy + hh / 2, cz) : box(thick, hh, len, cx, yy + hh / 2, cz));
  };
  const glass = (t0: number, t1: number) => {
    seg('glass', t0, t1, 0.05);
    seg('frame', t0, t1, 0.09, y0, 0.09);
    seg('frame', t0, t1, 0.09, y0 + h - 0.12, 0.12);
    const len = (t1 - t0) * L;
    const n = Math.max(1, Math.round(len / 2.2));
    for (let i = 0; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / n;
      seg('frame', t - 0.035 / L, t + 0.035 / L, 0.1);
    }
  };
  if (side === 'solid') seg('concrete', 0, 1, T);
  else if (side === 'glass') glass(0, 1);
  else if (side === 'half') {
    seg('concrete', 0, 0.45, T);
    glass(0.45, 1);
  } else if (side === 'slat') {
    seg('concrete', 0, 1, T);
    const n = Math.floor(L / 0.34);
    for (let i = 1; i < n; i++) seg('wood', i / n - 0.05 / L, i / n + 0.05 / L, 0.14, y0 + 0.2, h - 0.4, 0.2);
  } else if (side === 'door') {
    seg('concrete', 0, 0.38, T);
    seg('wood', 0.38, 0.5, 0.12, y0, 2.7, 0.08);
    seg('concrete', 0.38, 0.5, T, y0 + 2.7, h - 2.7);
    glass(0.5, 1);
  }
  void mid;
}

export function buildHouse(
  lot: Lot,
  plan: Masterplan,
  scenarioId: string,
  M: MaterialSet,
  opts: { preview: boolean },
): HouseBuild {
  const fp = footprintFor(scenarioId, lot, plan.site.setbackRule);
  const frame = houseFrame(lot, plan, fp.w, fp.d);
  const { vols, furn, extras } = layout(scenarioId, fp.w, fp.d);
  const parts: Record<Part, Buckets> = { base: new Buckets(), upper: new Buckets(), roof: new Buckets() };

  // plinto e acesso de veículos
  parts.base.add('concreteDark', box(fp.w + 0.8, 0.9, fp.d + 0.8, 0, -0.45, -fp.d / 2));
  parts.base.add('sidewalk', box(3.2, 0.12, plan.site.setbackRule.front + 0.6, fp.w / 2 - 2.0, -0.4, plan.site.setbackRule.front / 2));

  for (const v of vols) {
    const B = parts[v.part];
    if (v.floorMat) B.add('interiorFloor', box(v.x1 - v.x0 - 0.1, 0.06, v.z1 - v.z0 - 0.1, (v.x0 + v.x1) / 2, v.y0 + 0.03, (v.z0 + v.z1) / 2));
    const P = (x: number, z: number) => new THREE.Vector2(x, z);
    if (v.front) addSide(B, v.front, P(v.x0, v.z1), P(v.x1, v.z1), v.y0, v.h, P(0, 1));
    if (v.back) addSide(B, v.back, P(v.x0, v.z0), P(v.x1, v.z0), v.y0, v.h, P(0, -1));
    if (v.left) addSide(B, v.left, P(v.x0, v.z0), P(v.x0, v.z1), v.y0, v.h, P(-1, 0));
    if (v.right) addSide(B, v.right, P(v.x1, v.z0), P(v.x1, v.z1), v.y0, v.h, P(1, 0));
    // forro iluminado (âmbar) — sai junto com a cobertura no corte
    parts.roof.add('interiorCeiling', box(v.x1 - v.x0 - 0.3, 0.08, v.z1 - v.z0 - 0.3, (v.x0 + v.x1) / 2, v.y0 + v.h - 0.06, (v.z0 + v.z1) / 2));
  }
  for (const f of furn) parts[f.part ?? 'base'].add(f.mat, box(f.w, f.h, f.d, f.x, (f.y ?? 0.06) + f.h / 2, f.z));
  for (const e of extras) parts[e.part].add(e.mat, e.g);

  // Materiais: base usa o conjunto global; partes que somem no corte recebem cópias próprias.
  const fadeMats: Record<string, THREE.Material> = {};
  for (const [k, m] of Object.entries(M)) fadeMats[k] = (m as THREE.Material).clone();
  const baseMats = M as unknown as Record<string, THREE.Material>;
  const growMats: Record<string, THREE.Material> = opts.preview ? {} : baseMats;
  if (opts.preview) for (const [k, m] of Object.entries(M)) growMats[k] = (m as THREE.Material).clone();

  const base = parts.base.build(growMats, { name: 'house-base', cast: true });
  const upper = parts.upper.build(fadeMats, { name: 'house-upper', cast: true });
  const roof = parts.roof.build(fadeMats, { name: 'house-roof', cast: true });
  const group = new THREE.Group();
  group.name = `house:${lot.id}`;
  group.matrixAutoUpdate = false;
  group.matrix.copy(frame.matrix);
  group.add(base, upper, roof);

  // envelope demonstrativo (recuos) — contorno âmbar no chão, só na prévia
  let envelope: THREE.Mesh | null = null;
  const envMat = new THREE.MeshBasicMaterial({ color: '#E0A85A', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  if (opts.preview) {
    const sb = plan.site.setbackRule;
    const [fx, fy] = lot.frontDir;
    const ux = -fy, uy = fx; // ao longo da frente
    const ox = lot.frontMid[0] - fx * sb.front, oy = lot.frontMid[1] - fy * sb.front;
    const ew = fp.ew, ed = fp.ed;
    const ring: [number, number][] = [
      [ox - ux * ew / 2, oy - uy * ew / 2],
      [ox + ux * ew / 2, oy + uy * ew / 2],
      [ox + ux * ew / 2 - fx * ed, oy + uy * ew / 2 - fy * ed],
      [ox - ux * ew / 2 - fx * ed, oy - uy * ew / 2 - fy * ed],
    ];
    envelope = new THREE.Mesh(ribbonGeometry(ring, 0.35, 0.3, { closed: true, step: 2 }), envMat);
    envelope.name = 'house-envelope';
    envelope.renderOrder = 4;
  }

  const L = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(frame.matrix);
  const anchors = {
    facade: { eye: L(fp.w * 0.32, 1.75, 13), target: L(-fp.w * 0.05, 2.6, -fp.d * 0.45) },
    plan: { eye: L(fp.w * 0.2, 16, 5.5), target: L(0, 0, -fp.d * 0.5) },
    // estar: olho dentro do volume social (longe de divisórias), mirando vidro e quintal
    living: scenarioId === 'sc-patio'
      ? { eye: L(fp.w * 0.3, 1.6, -1.6), target: L(-fp.w * 0.1, 1.5, -fp.d - 6) }
      : scenarioId === 'sc-terrea'
        ? { eye: L(fp.w / 2 - 5.6, 1.6, -5.8 - 1.1), target: L(-fp.w * 0.32, 1.35, -fp.d - 7) }
        : { eye: L(fp.w * 0.3, 1.6, -fp.d * 0.25), target: L(-fp.w * 0.05, 1.45, -fp.d - 8) },
    terrace: { eye: L(-fp.w * 0.42, 1.65, -fp.d - 9.5), target: L(fp.w * 0.12, 2.1, -fp.d * 0.45) },
  };

  const bbox = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(0, 3.5, -fp.d / 2), new THREE.Vector3(fp.w + 3, 8, fp.d + 3)).applyMatrix4(frame.matrix);

  const setOpacity = (mats: Record<string, THREE.Material>, o: number) => {
    for (const [k, m] of Object.entries(mats)) {
      const sm = m as THREE.MeshStandardMaterial;
      const baseOpacity = (M as unknown as Record<string, THREE.MeshStandardMaterial>)[k].opacity;
      const wantTransparent = o < 0.999 || (M as unknown as Record<string, THREE.MeshStandardMaterial>)[k].transparent;
      if (sm.transparent !== wantTransparent) {
        sm.transparent = wantTransparent;
        sm.needsUpdate = true;
      }
      sm.opacity = baseOpacity * o;
      sm.depthWrite = o > 0.98 && !(M as unknown as Record<string, THREE.MeshStandardMaterial>)[k].transparent;
    }
  };

  let growth = 1;
  let cut = 0;
  const apply = () => {
    const gb = Math.max(0.002, ease(growth, 0.16, 0.55));
    const gu = Math.max(0.002, ease(growth, 0.45, 0.74));
    const gr = ease(growth, 0.7, 0.92);
    base.scale.set(1, gb, 1);
    upper.scale.set(1, gu, 1);
    base.visible = growth > 0.16;
    upper.visible = growth > 0.45 && cut < 0.995;
    // corte: pavimento superior e cobertura sobem e somem para revelar a planta
    const lift = (1 - gr) * 5 + cut * 7;
    roof.position.y = lift;
    upper.position.y = cut * 7;
    roof.visible = gr > 0.01 && cut < 0.995;
    setOpacity(fadeMats, Math.min(gr, 1 - cut));
    if (opts.preview) {
      envMat.opacity = 0.85 * ease(growth, 0, 0.14) * (1 - 0.6 * ease(growth, 0.55, 0.9));
      // luz interna acende no fim
      const glow = 0.3 + 0.7 * ease(growth, 0.85, 1);
      (growMats.interiorFloor as THREE.MeshStandardMaterial).emissiveIntensity = (M.interiorFloor.emissiveIntensity ?? 0.25) * glow;
    }
  };
  apply();

  return {
    group,
    base,
    upper,
    roof,
    envelope,
    frame,
    scenarioId,
    lotId: lot.id,
    anchors,
    bbox,
    setGrowth(g) {
      if (Math.abs(g - growth) < 1e-4) return;
      growth = g;
      apply();
    },
    setCutaway(c) {
      if (Math.abs(c - cut) < 1e-4) return;
      cut = c;
      apply();
    },
    dispose() {
      group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      Object.values(fadeMats).forEach((m) => m.dispose());
      if (opts.preview) Object.values(growMats).forEach((m) => m.dispose());
      envelope?.geometry.dispose();
      envMat.dispose();
    },
  };
}

/** Sincroniza emissivos das cópias com o conjunto global (dia/noite). */
export function syncHouseLighting(h: HouseBuild, M: MaterialSet) {
  for (const g of [h.base, h.upper, h.roof]) {
    g.traverse((o) => {
      const mesh = o as THREE.Mesh;
      const m = mesh.material as THREE.MeshStandardMaterial | undefined;
      if (!m || !('emissiveIntensity' in m)) return;
      const key = mesh.name.split(':')[1] as keyof MaterialSet | undefined;
      if (key && M[key] && m !== M[key] && key !== 'interiorFloor') m.emissiveIntensity = M[key].emissiveIntensity;
    });
  }
}
