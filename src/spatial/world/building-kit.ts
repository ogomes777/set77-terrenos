import * as THREE from 'three';
import type { Vec2 } from '@/domain/types';
import type { MaterialSet } from '../palette';
import { Buckets, box } from './builder';
import { ribbonGeometry } from './drape';

// Kit de BLOCKOUT conceitual compartilhado por todas as tipologias: paredes com
// esquadrias, telhados de duas e quatro águas, varandas, pilares e o crescimento
// em quatro tempos (contorno → arame → volume → cobertura) com corte simétrico.
// Não é projeto arquitetônico nem aprovação.

export type Side = 'solid' | 'glass' | 'half' | 'slat' | 'door' | 'open' | 'window' | 'windows' | 'portal';
export type Part = 'base' | 'upper' | 'roof' | 'site';

/** Partes vazias: base (cresce), superior e cobertura (sobem no corte) e obra no chão (aparece). */
export const newParts = (): Record<Part, Buckets> => ({ base: new Buckets(), upper: new Buckets(), roof: new Buckets(), site: new Buckets() });

export interface Vol {
  x0: number; x1: number; z0: number; z1: number; y0: number; h: number;
  front?: Side; back?: Side; left?: Side; right?: Side;
  part: Part;
  floorMat?: boolean;
  /** Material das partes cegas (concreto, reboco, madeira, pedra, chapa). */
  wall?: keyof MaterialSet;
  /** Forro iluminado (sai com a cobertura no corte). */
  ceiling?: boolean;
}

export interface HouseFrame {
  origin: THREE.Vector3;
  xAxis: THREE.Vector3;
  zAxis: THREE.Vector3; // para a frente (rua, vista ou pátio)
  matrix: THREE.Matrix4;
  w: number;
  d: number;
}

export type AnchorKey = 'facade' | 'plan' | 'living' | 'terrace';
export interface TourStop {
  anchor: AnchorKey;
  fov: number;
  /** Cobertura aberta nesta parada (planta, interior). */
  cut: boolean;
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
  anchors: Record<AnchorKey, { eye: THREE.Vector3; target: THREE.Vector3 }>;
  /** Paradas do tour na ordem dos rótulos da jornada. */
  stops: TourStop[];
  bbox: THREE.Box3;
  /** Raio aproximado da construção (enquadramento, sombra). */
  radius: number;
  setGrowth(g: number): void;
  setCutaway(c: number): void;
  dispose(): void;
}

export const DEFAULT_STOPS: TourStop[] = [
  { anchor: 'facade', fov: 50, cut: false },
  { anchor: 'plan', fov: 46, cut: true },
  { anchor: 'living', fov: 60, cut: true },
  { anchor: 'terrace', fov: 50, cut: false },
];

export const ease = (g: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (g - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------- paredes
export function addSide(b: Buckets, side: Side, a: THREE.Vector2, c: THREE.Vector2, y0: number, h: number, outward: THREE.Vector2, wall: string = 'concrete') {
  if (side === 'open') return;
  const T = 0.24;
  const L = a.distanceTo(c);
  const alongX = Math.abs(c.x - a.x) > Math.abs(c.y - a.y);
  const seg = (mat: string, t0: number, t1: number, thick: number, yy = y0, hh = h, push = 0) => {
    const len = (t1 - t0) * L;
    if (len <= 0.01 || hh <= 0.01) return;
    const cx = a.x + (c.x - a.x) * ((t0 + t1) / 2) + outward.x * push;
    const cz = a.y + (c.y - a.y) * ((t0 + t1) / 2) + outward.y * push;
    b.add(mat, alongX ? box(len, hh, thick, cx, yy + hh / 2, cz) : box(thick, hh, len, cx, yy + hh / 2, cz));
  };
  const glass = (t0: number, t1: number, yy = y0, hh = h, mullion = 2.2) => {
    seg('glass', t0, t1, 0.05, yy, hh);
    seg('frame', t0, t1, 0.09, yy, 0.09);
    seg('frame', t0, t1, 0.09, yy + hh - 0.12, 0.12);
    const len = (t1 - t0) * L;
    const n = Math.max(1, Math.round(len / mullion));
    for (let i = 0; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / n;
      seg('frame', t - 0.035 / L, t + 0.035 / L, 0.1, yy, hh);
    }
  };
  if (side === 'solid') seg(wall, 0, 1, T);
  else if (side === 'glass') glass(0, 1);
  else if (side === 'half') {
    seg(wall, 0, 0.45, T);
    glass(0.45, 1);
  } else if (side === 'slat') {
    seg(wall, 0, 1, T);
    const n = Math.floor(L / 0.34);
    for (let i = 1; i < n; i++) seg('wood', i / n - 0.05 / L, i / n + 0.05 / L, 0.14, y0 + 0.2, h - 0.4, 0.2);
  } else if (side === 'door') {
    seg(wall, 0, 0.38, T);
    seg('wood', 0.38, 0.5, 0.12, y0, 2.7, 0.08);
    seg(wall, 0.38, 0.5, T, y0 + 2.7, h - 2.7);
    glass(0.5, 1);
  } else if (side === 'portal') {
    // porta dupla de madeira ao centro, bandeira de vidro e uma janela de cada lado
    const dw = Math.min(1.9, L * 0.3) / L;
    const ww = Math.min(1.3, L * 0.16) / L;
    const sill = 1.0, top = Math.min(h - 0.35, 2.3);
    const w1 = 0.22, w2 = 0.78;
    seg(wall, 0, w1 - ww / 2, T);
    seg(wall, w1 - ww / 2, w1 + ww / 2, T, y0, sill);
    seg(wall, w1 - ww / 2, w1 + ww / 2, T, y0 + top, h - top);
    glass(w1 - ww / 2, w1 + ww / 2, y0 + sill, top - sill, 0.7);
    seg(wall, w1 + ww / 2, 0.5 - dw / 2, T);
    seg('wood', 0.5 - dw / 2, 0.5 + dw / 2, 0.12, y0, 2.5, 0.06);
    seg('frame', 0.5 - 0.02 / L, 0.5 + 0.02 / L, 0.14, y0, 2.5, 0.08);
    glass(0.5 - dw / 2, 0.5 + dw / 2, y0 + 2.5, Math.max(0.2, h - 2.75), 0.6);
    seg(wall, 0.5 - dw / 2, 0.5 + dw / 2, T, y0 + h - 0.25, 0.25);
    seg(wall, 0.5 + dw / 2, w2 - ww / 2, T);
    seg(wall, w2 - ww / 2, w2 + ww / 2, T, y0, sill);
    seg(wall, w2 - ww / 2, w2 + ww / 2, T, y0 + top, h - top);
    glass(w2 - ww / 2, w2 + ww / 2, y0 + sill, top - sill, 0.7);
    seg(wall, w2 + ww / 2, 1, T);
  } else if (side === 'window' || side === 'windows') {
    // parede com janelas de peitoril: 1 ao centro ou uma a cada ~3,2 m, com folhas de madeira
    const n = side === 'window' ? 1 : Math.max(1, Math.floor(L / 3.2));
    const ww = Math.min(1.5, (L / n) * 0.5) / L;
    const sill = 1.0, top = Math.min(h - 0.35, 2.3);
    let t = 0;
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5) / n;
      seg(wall, t, cx - ww / 2, T);
      seg(wall, cx - ww / 2, cx + ww / 2, T, y0, sill);
      seg(wall, cx - ww / 2, cx + ww / 2, T, y0 + top, h - top);
      glass(cx - ww / 2, cx + ww / 2, y0 + sill, top - sill, 0.8);
      seg('shutter', cx - ww / 2 - 0.42 / L, cx - ww / 2, 0.06, y0 + sill, top - sill, 0.16);
      seg('shutter', cx + ww / 2, cx + ww / 2 + 0.42 / L, 0.06, y0 + sill, top - sill, 0.16);
      seg('stone', cx - ww / 2 - 0.08 / L, cx + ww / 2 + 0.08 / L, 0.34, y0 + sill - 0.08, 0.08, 0.06);
      t = cx + ww / 2;
    }
    seg(wall, t, 1, T);
  }
}

/** Volume com piso, faces e forro. */
export function addVolume(parts: Record<Part, Buckets>, v: Vol) {
  const B = parts[v.part];
  const wall = (v.wall ?? 'concrete') as string;
  if (v.floorMat) B.add('interiorFloor', box(v.x1 - v.x0 - 0.1, 0.06, v.z1 - v.z0 - 0.1, (v.x0 + v.x1) / 2, v.y0 + 0.03, (v.z0 + v.z1) / 2));
  const P = (x: number, z: number) => new THREE.Vector2(x, z);
  if (v.front) addSide(B, v.front, P(v.x0, v.z1), P(v.x1, v.z1), v.y0, v.h, P(0, 1), wall);
  if (v.back) addSide(B, v.back, P(v.x0, v.z0), P(v.x1, v.z0), v.y0, v.h, P(0, -1), wall);
  if (v.left) addSide(B, v.left, P(v.x0, v.z0), P(v.x0, v.z1), v.y0, v.h, P(-1, 0), wall);
  if (v.right) addSide(B, v.right, P(v.x1, v.z0), P(v.x1, v.z1), v.y0, v.h, P(1, 0), wall);
  if (v.ceiling !== false) parts.roof.add('interiorCeiling', box(v.x1 - v.x0 - 0.3, 0.08, v.z1 - v.z0 - 0.3, (v.x0 + v.x1) / 2, v.y0 + v.h - 0.06, (v.z0 + v.z1) / 2));
}

// ---------------------------------------------------------------- coberturas
/** Duas águas: cumeeira ao longo de x ou de z. y = altura do frechal (topo das paredes). */
export function gableRoof(
  b: Buckets,
  mat: string,
  o: { cx: number; cz: number; w: number; d: number; y: number; rise: number; overhang: number; thick?: number; ridge: 'x' | 'z' },
) {
  const t = o.thick ?? 0.28;
  const span = o.ridge === 'z' ? o.w : o.d;
  const len = (o.ridge === 'z' ? o.d : o.w) + 2 * o.overhang;
  const hs = span / 2;
  const th = Math.atan2(o.rise, hs);
  const slab = (hs + o.overhang) / Math.cos(th);
  for (const s of [-1, 1]) {
    // linha da superfície: da cumeeira (0, rise) ao beiral (s*(hs+ov), -ov*tan)
    const ex = s * (hs + o.overhang), ey = -o.overhang * Math.tan(th);
    const mx = ex / 2, my = (o.rise + ey) / 2;
    const nx = s * Math.sin(th), ny = Math.cos(th);
    const g = new THREE.BoxGeometry(slab, t, len);
    g.rotateZ(-s * th);
    const px = mx - nx * (t / 2), py = my - ny * (t / 2);
    if (o.ridge === 'z') g.translate(o.cx + px, o.y + py, o.cz);
    else {
      g.rotateY(Math.PI / 2);
      g.translate(o.cx, o.y + py, o.cz - px); // rotateY(90°) leva x → −z
    }
    b.add(mat, g);
  }
  // cumeeira
  b.add(mat, o.ridge === 'z' ? box(0.34, 0.22, len, o.cx, o.y + o.rise + 0.02, o.cz) : box(len, 0.22, 0.34, o.cx, o.y + o.rise + 0.02, o.cz));
}

/** Oitões triangulares (fechamento das empenas). */
export function gableEnds(b: Buckets, mat: string, o: { cx: number; cz: number; w: number; d: number; y: number; rise: number; ridge: 'x' | 'z'; thick?: number; only?: (-1 | 1)[] }) {
  const t = o.thick ?? 0.24;
  const span = o.ridge === 'z' ? o.w : o.d;
  const sh = new THREE.Shape([new THREE.Vector2(-span / 2, 0), new THREE.Vector2(span / 2, 0), new THREE.Vector2(0, o.rise)]);
  for (const s of o.only ?? [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false });
    g.translate(0, 0, -t / 2);
    if (o.ridge === 'z') g.translate(o.cx, o.y, o.cz + s * (o.d / 2 - t / 2));
    else {
      g.rotateY(Math.PI / 2);
      g.translate(o.cx + s * (o.w / 2 - t / 2), o.y, o.cz);
    }
    b.add(mat, g);
  }
}

/** Quatro águas sobre um retângulo, com beiral, testeira e forro do beiral. */
export function hipRoof(b: Buckets, mat: string, o: { cx: number; cz: number; w: number; d: number; y: number; rise: number; overhang: number; fascia?: string }) {
  const W = o.w + 2 * o.overhang, D = o.d + 2 * o.overhang;
  const alongX = W >= D;
  const long = alongX ? W : D, short = alongX ? D : W;
  const r = o.rise * (short / Math.max(1e-3, alongX ? o.d : o.w)); // mantém a inclinação com o beiral
  const ey = -0.02;
  const hl = (long - short) / 2;
  // coordenadas canônicas (u ao longo do lado maior, v no menor)
  const P = (u: number, y: number, v: number) => (alongX ? new THREE.Vector3(o.cx + u, o.y + y, o.cz + v) : new THREE.Vector3(o.cx + v, o.y + y, o.cz + u));
  const e00 = P(-long / 2, ey, -short / 2), e10 = P(long / 2, ey, -short / 2), e11 = P(long / 2, ey, short / 2), e01 = P(-long / 2, ey, short / 2);
  const r0 = P(-hl, r, 0), r1 = P(hl, r, 0);
  const pos: number[] = [];
  const tri = (a: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, up: boolean) => {
    const n = new THREE.Vector3().subVectors(c, a).cross(new THREE.Vector3().subVectors(d, a));
    const flip = up ? n.y < 0 : n.y > 0;
    const pts = flip ? [a, d, c] : [a, c, d];
    for (const p of pts) pos.push(p.x, p.y, p.z);
  };
  tri(e00, e10, r1, true); tri(e00, r1, r0, true);
  tri(e11, e01, r0, true); tri(e11, r0, r1, true);
  tri(e01, e00, r0, true);
  tri(e10, e11, r1, true);
  tri(e00, e10, e11, false); tri(e00, e11, e01, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  b.add(mat, g);
  // testeira (espessura do beiral)
  const f = o.fascia ?? 'timber';
  b.add(f, box(W, 0.22, 0.12, o.cx, o.y + ey - 0.11, o.cz - D / 2));
  b.add(f, box(W, 0.22, 0.12, o.cx, o.y + ey - 0.11, o.cz + D / 2));
  b.add(f, box(0.12, 0.22, D, o.cx - W / 2, o.y + ey - 0.11, o.cz));
  b.add(f, box(0.12, 0.22, D, o.cx + W / 2, o.y + ey - 0.11, o.cz));
}

/** Pilares ao longo de um segmento (varandas, galpões abertos). */
export function postsAlong(b: Buckets, mat: string, a: Vec2, c: Vec2, y0: number, h: number, size: number, spacing: number) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const n = Math.max(1, Math.round(L / spacing));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    b.add(mat, box(size, h, size, a[0] + (c[0] - a[0]) * t, y0 + h / 2, a[1] + (c[1] - a[1]) * t));
  }
}

/** Guarda-corpo: corrimão + montantes. */
export function railing(b: Buckets, a: Vec2, c: Vec2, y0: number, mat = 'timber', h = 1.05) {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const alongX = Math.abs(c[0] - a[0]) > Math.abs(c[1] - a[1]);
  const mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
  b.add(mat, alongX ? box(L, 0.08, 0.1, mx, y0 + h, mz) : box(0.1, 0.08, L, mx, y0 + h, mz));
  b.add(mat, alongX ? box(L, 0.05, 0.05, mx, y0 + h * 0.5, mz) : box(0.05, 0.05, L, mx, y0 + h * 0.5, mz));
  const n = Math.max(1, Math.round(L / 1.6));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    b.add(mat, box(0.09, h, 0.09, a[0] + (c[0] - a[0]) * t, y0 + h / 2, a[1] + (c[1] - a[1]) * t));
  }
}

// ---------------------------------------------------------------- crescimento e corte
const WIRE_SKIP = new Set(['furniture', 'fabric', 'interiorFloor', 'interiorCeiling', 'lamp', 'water', 'paint', 'yard', 'soil', 'canopy', 'deck', 'sidewalk', 'rack', 'steel', 'truck', 'asphalt']);

function buildWire(groups: THREE.Group[]) {
  const segs: number[] = [];
  let y0 = Infinity, y1 = -Infinity;
  for (const g of groups) {
    for (const ch of g.children) {
      const m = ch as THREE.Mesh;
      const key = m.name.split(':')[1];
      if (!m.isMesh || WIRE_SKIP.has(key)) continue;
      const e = new THREE.EdgesGeometry(m.geometry, 28);
      const a = e.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i++) {
        const y = a.getY(i);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        segs.push(a.getX(i), y, a.getZ(i));
      }
      e.dispose();
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
  const uniforms = { uWireY: { value: -1e4 }, uOpacity: { value: 0 }, uScan: { value: new THREE.Color('#F2B66B') } };
  const mat = new THREE.LineBasicMaterial({ color: '#F6EFE2', transparent: true, depthWrite: false, toneMapped: false });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLY = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uWireY; uniform float uOpacity; uniform vec3 uScan; varying float vLY;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (vLY > uWireY) discard;\nfloat scan = 1.0 - smoothstep(0.0, 0.9, uWireY - vLY);\ndiffuseColor.rgb = mix(diffuseColor.rgb, uScan, scan * 0.85);\ndiffuseColor.a *= uOpacity * (0.75 + 0.25 * scan);');
  };
  mat.customProgramCacheKey = () => 'terrenos-wire-v1';
  const lines = new THREE.LineSegments(geo, mat);
  lines.name = 'house-wire';
  lines.renderOrder = 6;
  lines.frustumCulled = false;
  return { lines, uniforms, y0: isFinite(y0) ? y0 : 0, y1: isFinite(y1) ? y1 : 1, dispose: () => (geo.dispose(), mat.dispose()) };
}

export interface FinishSpec {
  parts: Record<Part, Buckets>;
  frame: HouseFrame;
  M: MaterialSet;
  preview: boolean;
  scenarioId: string;
  lotId: string;
  /** Envelope demonstrativo no chão (planta, em metros) — só na prévia. */
  envelope?: { ring: Vec2[]; width: number; lift: number; step?: number } | null;
  /** Âncoras em coordenadas LOCAIS (x lateral, y acima do piso, z para a frente). */
  anchors: Record<AnchorKey, { eye: [number, number, number]; target: [number, number, number] }>;
  stops?: TourStop[];
  /** Caixa local (centro e tamanho) para colisão da câmera e corte. */
  box: { center: [number, number, number]; size: [number, number, number] };
  /** Quanto a cobertura sobe ao abrir a planta (m). */
  cutLift?: number;
}

export function finishBuild(spec: FinishSpec): HouseBuild {
  const { parts, frame, M, preview } = spec;
  // Materiais: base usa o conjunto global; partes que somem no corte recebem cópias próprias.
  const fadeMats: Record<string, THREE.Material> = {};
  for (const [k, m] of Object.entries(M)) fadeMats[k] = (m as THREE.Material).clone();
  const baseMats = M as unknown as Record<string, THREE.Material>;
  const growMats: Record<string, THREE.Material> = preview ? {} : baseMats;
  if (preview) for (const [k, m] of Object.entries(M)) growMats[k] = (m as THREE.Material).clone();

  const siteMats: Record<string, THREE.Material> = preview ? {} : baseMats;
  if (preview) for (const [k, m] of Object.entries(M)) siteMats[k] = (m as THREE.Material).clone();
  const base = parts.base.build(growMats, { name: 'house-base', cast: true });
  const upper = parts.upper.build(fadeMats, { name: 'house-upper', cast: true });
  const roof = parts.roof.build(fadeMats, { name: 'house-roof', cast: true });
  const site = parts.site.build(siteMats, { name: 'house-site', cast: false });
  const group = new THREE.Group();
  group.name = `house:${spec.lotId}`;
  group.matrixAutoUpdate = false;
  group.matrix.copy(frame.matrix);
  group.add(site, base, upper, roof);
  const wire = preview ? buildWire([base, upper, roof]) : null;
  if (wire) group.add(wire.lines);

  let envelope: THREE.Mesh | null = null;
  const envMat = new THREE.MeshBasicMaterial({ color: '#E0A85A', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  if (preview && spec.envelope) {
    envelope = new THREE.Mesh(ribbonGeometry(spec.envelope.ring, spec.envelope.width, spec.envelope.lift, { closed: true, step: spec.envelope.step ?? 2 }), envMat);
    envelope.name = 'house-envelope';
    envelope.renderOrder = 4;
  }

  const L = ([x, y, z]: [number, number, number]) => new THREE.Vector3(x, y, z).applyMatrix4(frame.matrix);
  const anchors = Object.fromEntries(Object.entries(spec.anchors).map(([k, a]) => [k, { eye: L(a.eye), target: L(a.target) }])) as HouseBuild['anchors'];
  const [bcx, bcy, bcz] = spec.box.center;
  const [bsx, bsy, bsz] = spec.box.size;
  const bbox = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(bcx, bcy, bcz), new THREE.Vector3(bsx, bsy, bsz)).applyMatrix4(frame.matrix);
  const radius = Math.hypot(bsx, bsz) / 2;
  const cutLift = spec.cutLift ?? 7;

  const MM = M as unknown as Record<string, THREE.MeshStandardMaterial>;
  const setOpacity = (mats: Record<string, THREE.Material>, o: number) => {
    for (const [k, m] of Object.entries(mats)) {
      const sm = m as THREE.MeshStandardMaterial;
      const wantTransparent = o < 0.999 || MM[k].transparent;
      if (sm.transparent !== wantTransparent) {
        sm.transparent = wantTransparent;
        sm.needsUpdate = true;
      }
      sm.opacity = MM[k].opacity * o;
      sm.depthWrite = o > 0.98 && !MM[k].transparent;
    }
  };

  let growth = 1;
  let cut = 0;
  const apply = () => {
    // 1) contorno (envelope) · 2) arame de baixo para cima · 3) volume · 4) cobertura
    const gb = Math.max(0.002, ease(growth, 0.34, 0.62));
    const gu = Math.max(0.002, ease(growth, 0.5, 0.76));
    const gr = ease(growth, 0.7, 0.92);
    base.scale.set(1, gb, 1);
    upper.scale.set(1, gu, 1);
    base.visible = growth > 0.34;
    upper.visible = growth > 0.5 && cut < 0.995;
    const lift = (1 - gr) * 5 + cut * cutLift;
    roof.position.y = lift;
    upper.position.y = cut * cutLift;
    roof.visible = gr > 0.01 && cut < 0.995;
    setOpacity(fadeMats, Math.min(gr, 1 - cut));
    if (wire) {
      wire.uniforms.uWireY.value = wire.y0 - 0.05 + (wire.y1 - wire.y0 + 0.1) * ease(growth, 0.05, 0.42);
      wire.uniforms.uOpacity.value = ease(growth, 0.03, 0.1) * (1 - ease(growth, 0.6, 0.9));
      wire.lines.visible = wire.uniforms.uOpacity.value > 0.002;
    }
    if (preview) {
      const so = ease(growth, 0.1, 0.3);
      site.visible = so > 0.002;
      if (site.visible) setOpacity(siteMats, so);
      envMat.opacity = 0.85 * ease(growth, 0, 0.12) * (1 - 0.6 * ease(growth, 0.55, 0.9));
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
    scenarioId: spec.scenarioId,
    lotId: spec.lotId,
    anchors,
    stops: spec.stops ?? DEFAULT_STOPS,
    bbox,
    radius,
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
      if (preview) Object.values(growMats).forEach((m) => m.dispose());
      if (preview) Object.values(siteMats).forEach((m) => m.dispose());
      wire?.dispose();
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
