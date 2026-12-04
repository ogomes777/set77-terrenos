import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Masterplan } from '@/domain/types';
import { heightAt, noise2, smoothstep } from '../terrain-height';
import { bbox, distToPolyline, pointInPolygon } from '@/domain/geometry';
import { forestDensity, insideSite } from './terrain';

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

/** Árvore de copa arredondada (mata/cerrado estilizado) com cor por vértice. */
export function treeGeometry(detail: number) {
  const canopy = new THREE.IcosahedronGeometry(1, detail);
  canopy.scale(1, 0.82, 1).translate(0, 1.55, 0);
  // irregularidade suave na copa
  const p = canopy.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + 0.12 * noise2(x * 2.1 + 7, z * 2.1 - 3) + 0.06 * noise2(y * 3, x * 3);
    p.setXYZ(i, x * k, 1.55 + (y - 1.55) * k, z * k);
  }
  canopy.computeVertexNormals();
  const trunk = new THREE.CylinderGeometry(0.07, 0.11, 1.0, 5).translate(0, 0.5, 0);
  const paint = (g: THREE.BufferGeometry, top: THREE.Color, bottom: THREE.Color, y0: number, y1: number) => {
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const t = Math.min(1, Math.max(0, (pos.getY(i) - y0) / (y1 - y0)));
      c.copy(bottom).lerp(top, t);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  };
  paint(canopy, new THREE.Color('#7F9466'), new THREE.Color('#3F4E38'), 0.8, 2.4);
  paint(trunk, new THREE.Color('#5E4A39'), new THREE.Color('#4A3B2E'), 0, 1);
  // A copa (poliedro) já vem sem índice; só o tronco precisa ser convertido para a fusão.
  const flat = (geo: THREE.BufferGeometry) => (geo.index ? geo.toNonIndexed() : geo);
  const parts = [flat(canopy), flat(trunk)];
  const g = mergeGeometries(parts)!;
  for (const geo of new Set([canopy, trunk, ...parts])) geo.dispose();
  return g;
}

export interface Vegetation {
  group: THREE.Group;
  counts: { near: number; far: number };
  setDensity(f: number): void;
  dispose(): void;
}

/**
 * Vegetação instanciada (2 draw calls): perto do condomínio copa mais detalhada,
 * longe copa simples. Nunca dentro de lotes, vias ou equipamentos.
 */
export function buildVegetation(plan: Masterplan, budget: number): Vegetation {
  const r = rng(4242);
  const lotBoxes = plan.lots.map((l) => ({ ring: l.boundary!, bb: bbox(l.boundary!) }));
  const streets = plan.streets.filter((s) => s.kind !== 'rural');
  const amen = plan.amenities.map((a) => a.footprint);
  const core = plan.site.core;

  const blocked = (x: number, y: number, clear = 1.5) => {
    for (const s of streets) if (distToPolyline([x, y], s.points, !!s.closed) < s.width / 2 + 3 + clear) return true;
    for (const rb of plan.roundabouts) if (Math.hypot(x - rb.x, y - rb.y) < rb.r + 3 + clear && Math.hypot(x - rb.x, y - rb.y) > rb.r - 7.5) return true;
    for (const { ring, bb } of lotBoxes) if (x > bb.x0 - clear && x < bb.x1 + clear && y > bb.y0 - clear && y < bb.y1 + clear && pointInPolygon([x, y], ring)) return true;
    for (const f of amen) if (Math.abs(x - f.cx) < f.w / 2 + 4 && Math.abs(y - f.cy) < f.d / 2 + 4) return true;
    const lk = plan.site.lake;
    if (((x - lk.cx) / (lk.rx * 1.25)) ** 2 + ((y - lk.cy) / (lk.ry * 1.2)) ** 2 < 1) return true;
    if (Math.abs(x) < 16 && y < -150 && y > -280) return true; // eixo da portaria livre
    return false;
  };

  type T = { x: number; y: number; s: number; h: number; tint: number };
  const near: T[] = [];
  const far: T[] = [];

  // 1) dentro do condomínio: cinturões verdes, lago, perímetro e clube
  for (let i = 0; i < 2600; i++) {
    const x = (r() - 0.5) * 640;
    const y = -230 + r() * 530;
    if (!insideSite(x, y, -4)) continue;
    const inCore = x > core.x0 && x < core.x1 && y > core.y0 && y < core.y1;
    const dens = inCore ? 0.18 : 0.55 + 0.35 * noise2(x / 60, y / 60);
    if (r() > dens) continue;
    if (blocked(x, y)) continue;
    near.push({ x, y, s: 2.6 + r() * 2.2, h: 5 + r() * 4, tint: r() });
  }
  // árvores de rua nos bulevares
  for (const id of ['boulevard-sul', 'boulevard-norte', 'via-acesso']) {
    const s = plan.streets.find((q) => q.id === id)!;
    const [a, b] = [s.points[0], s.points[s.points.length - 1]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let t = 6; t < L - 6; t += 13) {
      for (const side of [-1, 1]) {
        const x = a[0] + side * (s.width / 2 + 2.2);
        const y = a[1] + ((b[1] - a[1]) * t) / L;
        near.push({ x, y, s: 2.2, h: 6.5, tint: 0.5 + r() * 0.2 });
      }
    }
  }
  // 2) entorno: mata e capões ao redor, densidade pelo mesmo campo do relevo
  for (let i = 0; i < budget * 6 && near.length + far.length < budget; i++) {
    const ang = r() * Math.PI * 2;
    const rad = 300 + Math.sqrt(r()) * 1300;
    const x = Math.cos(ang) * rad;
    const y = 35 + Math.sin(ang) * rad * 0.95;
    if (insideSite(x, y, 6)) continue;
    const f = forestDensity(x, y);
    // capões e matas contínuas (sem "confete" de árvores soltas no pasto)
    const p = rad < 650 ? smoothstep(0.12, 0.55, f) + 0.012 : smoothstep(0.42, 0.78, f);
    if (r() > p) continue;
    if (Math.abs(y + 268 - 10 * Math.sin(x / 260)) < 9) continue; // estrada rural
    if (Math.abs(x) < 10 && y < -200 && y > -275) continue;
    const t: T = rad < 650 ? { x, y, s: 3 + r() * 3.8, h: 7 + r() * 7, tint: r() } : { x, y, s: 5.5 + r() * 4.5, h: 9 + r() * 8, tint: r() * 0.6 };
    if (rad < 650) near.push(t);
    else far.push(t);
  }

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  const make = (list: T[], detail: number, name: string) => {
    const geo = treeGeometry(detail);
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    const tintA = new THREE.Color('#E6EEDB');
    const tintB = new THREE.Color('#C9C3A2');
    list.forEach((t, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.tint * 6.28);
      m.compose(new THREE.Vector3(t.x, heightAt(t.x, t.y) - 0.2, -t.y), q, new THREE.Vector3(t.s, t.h / 2.4, t.s));
      mesh.setMatrixAt(i, m);
      c.copy(tintA).lerp(tintB, t.tint);
      mesh.setColorAt(i, c);
    });
    mesh.count = list.length;
    mesh.castShadow = detail > 0;
    mesh.receiveShadow = false;
    mesh.name = name;
    mesh.computeBoundingSphere();
    return mesh;
  };
  const nearMesh = make(near, 1, 'trees-near');
  const farMesh = make(far, 0, 'trees-far');
  const group = new THREE.Group();
  group.name = 'vegetation';
  group.add(nearMesh, farMesh);

  return {
    group,
    counts: { near: near.length, far: far.length },
    setDensity(f) {
      nearMesh.count = Math.round(near.length * Math.min(1, f + 0.3));
      farMesh.count = Math.round(far.length * f);
    },
    dispose() {
      nearMesh.geometry.dispose();
      farMesh.geometry.dispose();
      mat.dispose();
    },
  };
}
