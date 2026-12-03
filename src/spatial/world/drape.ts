import * as THREE from 'three';
import { heightAt } from '../terrain-height';
import type { Vec2 } from '@/domain/types';

/** Planta (x leste, y norte) → cena (X, Y up, Z = -y). */
export const W = (x: number, y: number, lift = 0) => new THREE.Vector3(x, heightAt(x, y) + lift, -y);

export function densify(points: Vec2[], step: number, closed = false): Vec2[] {
  const out: Vec2[] = [];
  const n = closed ? points.length : points.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[(i + 1) % points.length];
    const L = Math.hypot(bx - ax, by - ay);
    const k = Math.max(1, Math.ceil(L / step));
    for (let j = 0; j < k; j++) out.push([ax + ((bx - ax) * j) / k, ay + ((by - ay) * j) / k]);
  }
  if (!closed) out.push(points[points.length - 1]);
  return out;
}

/**
 * Faixa (rua, calçada, contorno) assentada no terreno.
 * Retorna posições/uv/normais com índices; v=0 borda esquerda, v=1 direita.
 */
export function ribbonGeometry(points: Vec2[], width: number, lift: number, opts: { closed?: boolean; step?: number } = {}) {
  const pts = densify(points, opts.step ?? 4, opts.closed);
  const N = pts.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let acc = 0;
  for (let i = 0; i < N; i++) {
    const prev = pts[opts.closed ? (i - 1 + N) % N : Math.max(0, i - 1)];
    const next = pts[opts.closed ? (i + 1) % N : Math.min(N - 1, i + 1)];
    let tx = next[0] - prev[0];
    let ty = next[1] - prev[1];
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const nx = -ty;
    const ny = tx;
    const [px, py] = pts[i];
    if (i > 0) acc += Math.hypot(px - pts[i - 1][0], py - pts[i - 1][1]);
    const hw = width / 2;
    const lx = px + nx * hw, ly = py + ny * hw;
    const rx = px - nx * hw, ry = py - ny * hw;
    pos.push(lx, heightAt(lx, ly) + lift, -ly, rx, heightAt(rx, ry) + lift, -ry);
    uv.push(acc / width, 0, acc / width, 1);
  }
  const segs = opts.closed ? N : N - 1;
  for (let i = 0; i < segs; i++) {
    const a = i * 2, b = ((i + 1) % N) * 2;
    idx.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Disco (rotatória) assentado no terreno. */
export function discGeometry(cx: number, cy: number, r: number, lift: number, segs = 40) {
  const pos: number[] = [cx, heightAt(cx, cy) + lift, -cy];
  const idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    pos.push(x, heightAt(x, y) + lift, -y);
    if (i > 0) idx.push(0, i, i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Polígono plano assentado (preenchimento de lote, deck, área verde). Normal +Y. */
export function polygonGeometry(ring: Vec2[], lift: number) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    area += x1 * y2 - x2 * y1;
  }
  const r = area < 0 ? [...ring].reverse() : ring; // anti-horário em planta → +Y na cena
  const tris = THREE.ShapeUtils.triangulateShape(r.map(([x, y]) => new THREE.Vector2(x, y)), []);
  const pos: number[] = [];
  for (const [x, y] of r) pos.push(x, heightAt(x, y) + lift, -y);
  const idx: number[] = [];
  for (const [a, b, c] of tris) idx.push(a, b, c);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function planRect(cx: number, cy: number, w: number, d: number): Vec2[] {
  return [
    [cx - w / 2, cy - d / 2],
    [cx + w / 2, cy - d / 2],
    [cx + w / 2, cy + d / 2],
    [cx - w / 2, cy + d / 2],
  ];
}
