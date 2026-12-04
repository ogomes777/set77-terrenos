import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { LandStudy, Vec2 } from '@/domain/types';
import { bbox, distToPolyline, pointInPolygon } from '@/domain/geometry';
import { heightNoPad, noise2 } from '../terrain-height';
import type { LandField } from './land-field';
import { treeGeometry, type Vegetation } from './vegetation';

// Vegetação instanciada por espécie (1 draw call por espécie): copa arredondada,
// araucária, pinheiro e eucalipto. Posições pelo mesmo campo que pinta o relevo.
// Composição ilustrativa — não é inventário florestal nem afirma espécies reais do local.

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint(g: THREE.BufferGeometry, top: string, bottom: string, y0: number, y1: number) {
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const a = new THREE.Color(bottom), b = new THREE.Color(top), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getY(i) - y0) / (y1 - y0)));
    c.copy(a).lerp(b, t);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g.index ? g.toNonIndexed() : g;
}

const jitter = (g: THREE.BufferGeometry, amp: number, seed: number) => {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + amp * noise2(x * 9 + seed, z * 9 - seed);
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  return g;
};

/** Araucária: fuste alto e copa em “candelabro” de discos voltados para cima (altura unitária). */
function araucariaGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(paint(new THREE.CylinderGeometry(0.016, 0.026, 0.86, 6).translate(0, 0.43, 0), '#5E4A39', '#4A3B2E', 0, 0.86));
  const discs: [number, number, number][] = [
    [0.78, 0.34, 0.045],
    [0.86, 0.3, 0.045],
    [0.93, 0.22, 0.04],
    [0.985, 0.12, 0.035],
  ];
  discs.forEach(([y, r, t], i) => {
    const g = new THREE.CylinderGeometry(r, r * 0.55, t, 11, 1).translate(0, y, 0);
    jitter(g, 0.12, i * 3.1);
    parts.push(paint(g, '#4D6440', '#2C3C27', y - t / 2, y + t / 2));
  });
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return g;
}

/** Pinheiro: cones empilhados. */
function coniferGeometry() {
  const parts: THREE.BufferGeometry[] = [paint(new THREE.CylinderGeometry(0.018, 0.03, 0.3, 5).translate(0, 0.15, 0), '#57463A', '#45382E', 0, 0.3)];
  const cones: [number, number, number][] = [
    [0.18, 0.62, 0.21],
    [0.38, 0.84, 0.16],
    [0.6, 1.0, 0.1],
  ];
  cones.forEach(([y0, y1, r], i) => {
    const g = new THREE.ConeGeometry(r, y1 - y0, 8, 1).translate(0, (y0 + y1) / 2, 0);
    jitter(g, 0.1, i * 1.7);
    parts.push(paint(g, '#4B5E43', '#2E3D2B', y0, y1));
  });
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return g;
}

/** Eucalipto: tronco claro e copa alta, estreita e rala. */
function eucalyptusGeometry() {
  const parts: THREE.BufferGeometry[] = [paint(new THREE.CylinderGeometry(0.01, 0.018, 0.68, 5).translate(0, 0.34, 0), '#D7CCB8', '#BFB29C', 0, 0.68)];
  for (const [y, r, sx] of [
    [0.64, 0.1, 1],
    [0.8, 0.12, 0.9],
    [0.93, 0.08, 1.1],
  ] as [number, number, number][]) {
    const g = new THREE.IcosahedronGeometry(r, 0).scale(sx, 1.5, 1).translate((sx - 1) * 0.2, y, 0);
    parts.push(paint(g, '#8F9C7A', '#5E6C52', y - r, y + r));
  }
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return g;
}

type T = { x: number; y: number; s: number; h: number; tint: number };

export function buildLandVegetation(study: LandStudy, field: LandField, budget: number): Vegetation {
  const land = study.land;
  const r = rng(land.profile === 'serra' ? 1031 : land.profile === 'plain' ? 2047 : 3089);
  const ex = land.extent;
  const cx = (ex.x0 + ex.x1) / 2, cy = (ex.y0 + ex.y1) / 2;
  const span = Math.max(ex.x1 - ex.x0, ex.y1 - ex.y0);
  const roads = land.roads.map((rd) => ({ pts: rd.points, half: rd.width / 2 + (rd.kind === 'highway' ? 10 : 3.5), bb: bbox(rd.points) }));
  const pads = study.lots
    .filter((l) => l.implant)
    .map((l) => ({ x: l.implant!.x, y: l.implant!.y, r: Math.hypot(l.implant!.pad.w, l.implant!.pad.d) / 2 + 14, f: l.implant!.facing, view: Math.hypot(l.implant!.pad.w, l.implant!.pad.d) * 1.6 }));
  const lots = study.lots.filter((l) => l.boundary).map((l) => ({ ring: l.boundary!, bb: bbox(l.boundary!) }));
  const inLots = (x: number, y: number) => lots.some(({ ring, bb }) => x > bb.x0 && x < bb.x1 && y > bb.y0 && y < bb.y1 && pointInPolygon([x, y], ring));
  const town = land.town;

  const blocked = (x: number, y: number) => {
    for (const rd of roads) {
      if (x < rd.bb.x0 - 20 || x > rd.bb.x1 + 20 || y < rd.bb.y0 - 20 || y > rd.bb.y1 + 20) continue;
      if (distToPolyline([x, y] as Vec2, rd.pts) < rd.half) return true;
    }
    for (const w of land.water) {
      const dx = x - w.cx, dy = y - w.cy;
      const c = Math.cos(w.rot), s = Math.sin(w.rot);
      if (Math.hypot((dx * c + dy * s) / (w.rx * 1.25), (-dx * s + dy * c) / (w.ry * 1.25)) < 1) return true;
    }
    for (const p of pads) {
      const dx = x - p.x, dy = y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < p.r) return true;
      // cone de vista à frente da implantação (a varanda olha para o horizonte)
      const along = dx * p.f[0] + dy * p.f[1];
      if (along > 0 && along < p.view && Math.abs(dx * p.f[1] - dy * p.f[0]) < along * 0.55 + p.r * 0.5) return true;
    }
    for (const lm of land.landmarks) if (Math.hypot(x - lm.x, y - lm.y) < 10) return true;
    if (town && Math.hypot(x - town.cx, y - town.cy) < town.r * 0.95) return r() > 0.06;
    return false;
  };

  const broad: T[] = [];
  const broadFar: T[] = [];
  const arauc: T[] = [];
  const conif: T[] = [];
  const euca: T[] = [];
  const total = () => broad.length + broadFar.length + arauc.length + conif.length + euca.length;
  const radius = span * 0.5 + (land.profile === 'rolling' ? 900 : 1100);

  for (let i = 0; i < budget * 8 && total() < budget; i++) {
    const a = r() * Math.PI * 2;
    const rad = Math.sqrt(r()) * radius;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (blocked(x, y)) continue;
    const f = field.forest(x, y);
    const far = rad > span * 0.62;
    const lot = inLots(x, y);
    if (land.profile === 'serra') {
      if (f > 0.15) {
        if (r() > Math.min(1, f * 1.25)) continue;
        const k = r();
        if (k < 0.3) arauc.push({ x, y, s: 0.85, h: 16 + r() * 9, tint: r() });
        else if (k < 0.42) conif.push({ x, y, s: 0.5, h: 12 + r() * 8, tint: r() });
        else (far ? broadFar : broad).push({ x, y, s: 3.2 + r() * 3.4, h: 8 + r() * 8, tint: r() });
      } else if (r() < (lot ? 0.012 : 0.03)) {
        // araucárias isoladas nos campos de altitude
        arauc.push({ x, y, s: 0.85, h: 15 + r() * 10, tint: r() });
      }
    } else if (land.profile === 'plain') {
      if (lot) continue;
      if (f > 0.12 && r() < f) (far ? broadFar : broad).push({ x, y, s: 3.4 + r() * 3, h: 7 + r() * 6, tint: r() * 0.7 });
    } else {
      if (f > 0.15) {
        if (r() > Math.min(1, f * 1.2)) continue;
        if (r() < 0.07) euca.push({ x, y, s: 0.5, h: 22 + r() * 10, tint: r() });
        else (far ? broadFar : broad).push({ x, y, s: 3.6 + r() * 4, h: 8 + r() * 9, tint: r() });
      } else if (r() < 0.0035) {
        // árvores de sombra isoladas no pasto
        broad.push({ x, y, s: 5 + r() * 3, h: 9 + r() * 5, tint: r() * 0.5 });
      }
    }
  }

  // quebra-ventos de eucalipto (planície e propriedades): linhas ilustrativas
  const row = (a: Vec2, b: Vec2, gap: number) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 0; s < L; s += gap) {
      const x = a[0] + ((b[0] - a[0]) * s) / L + (r() - 0.5) * 2;
      const y = a[1] + ((b[1] - a[1]) * s) / L + (r() - 0.5) * 2;
      if (blocked(x, y) || inLots(x, y)) continue;
      euca.push({ x, y, s: 0.55, h: 24 + r() * 8, tint: r() });
    }
  };
  if (land.profile === 'plain') {
    row([-330, 590], [420, 600], 7);
    row([800, -60], [820, 640], 7);
    row([-900, 260], [-420, 300], 8);
    row([-360, -230], [-360, 180], 9);
  }
  if (land.profile === 'rolling') {
    for (const s of study.sectors.filter((q) => q.use === 'apoio')) {
      const b = bbox(s.ring);
      for (let k = 0; k < 4; k++) row([b.x0 - 30, b.y1 + 14 + k * 6], [b.x1 + 30, b.y1 + 14 + k * 6], 6);
    }
    // pomares: fileiras de copas baixas
    for (const s of study.sectors.filter((q) => q.use === 'pomar')) {
      const b = bbox(s.ring);
      for (let x = b.x0 + 4; x < b.x1 - 4; x += 7) for (let y = b.y0 + 4; y < b.y1 - 4; y += 7) if (pointInPolygon([x, y], s.ring) && !blocked(x, y)) broad.push({ x, y, s: 1.9, h: 4.2, tint: 0.2 + r() * 0.2 });
    }
  }

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  const tintA = new THREE.Color('#E8EFDC');
  const tintB = new THREE.Color('#C8C1A0');
  const make = (list: T[], geo: THREE.BufferGeometry, name: string, unitH: number, cast: boolean) => {
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    list.forEach((t, i) => {
      q.setFromAxisAngle(up, t.tint * 6.28);
      const sy = t.h / unitH;
      const sx = unitH === 1 ? t.h * t.s : t.s;
      m.compose(new THREE.Vector3(t.x, heightNoPad(t.x, t.y) - 0.3, -t.y), q, new THREE.Vector3(sx, sy, sx));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, c.copy(tintA).lerp(tintB, t.tint));
    });
    mesh.count = list.length;
    mesh.castShadow = cast;
    mesh.name = name;
    mesh.computeBoundingSphere();
    return mesh;
  };
  const meshes = [
    make(broad, treeGeometry(1), 'trees-broad', 2.4, true),
    make(broadFar, treeGeometry(0), 'trees-broad-far', 2.4, false),
    make(arauc, araucariaGeometry(), 'trees-araucaria', 1, true),
    make(conif, coniferGeometry(), 'trees-conifer', 1, true),
    make(euca, eucalyptusGeometry(), 'trees-eucalyptus', 1, true),
  ];
  const lists = [broad, broadFar, arauc, conif, euca];
  const group = new THREE.Group();
  group.name = 'vegetation';
  meshes.forEach((m) => group.add(m));
  return {
    group,
    counts: { near: broad.length + arauc.length + conif.length + euca.length, far: broadFar.length },
    setDensity(f) {
      meshes.forEach((m, i) => (m.count = Math.round(lists[i].length * (i === 1 ? f : Math.min(1, f + 0.3)))));
    },
    dispose() {
      meshes.forEach((m) => m.geometry.dispose());
      mat.dispose();
    },
  };
}
