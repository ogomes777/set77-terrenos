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

/** Recorta um anel (côncavo ou convexo) por um retângulo alinhado aos eixos (Sutherland–Hodgman). */
function clipRect(ring: Vec2[], x0: number, y0: number, x1: number, y1: number): Vec2[] {
  let out = ring;
  const planes: [(p: Vec2) => number][] = [[(p) => p[0] - x0], [(p) => x1 - p[0]], [(p) => p[1] - y0], [(p) => y1 - p[1]]];
  for (const [f] of planes) {
    const inp = out;
    out = [];
    if (!inp.length) break;
    for (let i = 0; i < inp.length; i++) {
      const a = inp[i];
      const b = inp[(i + 1) % inp.length];
      const fa = f(a), fb = f(b);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) {
        const t = fa / (fa - fb);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
  }
  return out;
}

/**
 * Polígono assentado no relevo com subdivisão interna (terrenos grandes em encosta ou colina):
 * grade de células alinhada à grade do relevo, cada célula recortada pelo polígono.
 */
export function drapedPolygonGeometry(ring: Vec2[], lift: number, cell: number, align: Vec2 = [0, 0]) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    area += x1 * y2 - x2 * y1;
  }
  const r = area < 0 ? [...ring].reverse() : ring;
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (const [x, y] of r) {
    bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y);
  }
  const i0 = Math.floor((bx0 - align[0]) / cell), i1 = Math.ceil((bx1 - align[0]) / cell);
  const j0 = Math.floor((by0 - align[1]) / cell), j1 = Math.ceil((by1 - align[1]) / cell);
  const pos: number[] = [];
  const idx: number[] = [];
  const push = (x: number, y: number) => {
    pos.push(x, heightAt(x, y) + lift, -y);
    return pos.length / 3 - 1;
  };
  for (let j = j0; j < j1; j++) {
    for (let i = i0; i < i1; i++) {
      const x0 = align[0] + i * cell, y0 = align[1] + j * cell;
      const piece = clipRect(r, x0, y0, x0 + cell, y0 + cell);
      if (piece.length < 3) continue;
      // célula inteira: mesma diagonal da grade do relevo (coplanar)
      if (piece.length === 4 && piece.every(([x, y]) => (Math.abs(x - x0) < 1e-6 || Math.abs(x - x0 - cell) < 1e-6) && (Math.abs(y - y0) < 1e-6 || Math.abs(y - y0 - cell) < 1e-6))) {
        const a = push(x0, y0), b = push(x0 + cell, y0), c = push(x0, y0 + cell), d = push(x0 + cell, y0 + cell);
        idx.push(a, b, c, b, d, c);
        continue;
      }
      let pa = 0;
      for (let k = 0; k < piece.length; k++) {
        const [ax, ay] = piece[k];
        const [cx, cy] = piece[(k + 1) % piece.length];
        pa += ax * cy - cx * ay;
      }
      if (Math.abs(pa) < 1e-4) continue;
      const pr = pa < 0 ? [...piece].reverse() : piece;
      const tris = THREE.ShapeUtils.triangulateShape(pr.map(([x, y]) => new THREE.Vector2(x, y)), []);
      const base = pos.length / 3;
      for (const [x, y] of pr) push(x, y);
      for (const [a, b, c] of tris) idx.push(base + a, base + b, base + c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Linha deslocada lateralmente (faixas de rodovia, acostamento). d > 0 = à esquerda do sentido. */
export function offsetPolyline(points: Vec2[], d: number): Vec2[] {
  return points.map((p, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    return [p[0] - ty * d, p[1] + tx * d] as Vec2;
  });
}

/** Comprimento acumulado de uma polilinha. */
export function polylineLength(points: Vec2[]): number {
  let s = 0;
  for (let i = 1; i < points.length; i++) s += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return s;
}

/** Ponto e direção a uma distância s ao longo da polilinha. */
export function pointAlong(points: Vec2[], s: number): { p: Vec2; dir: Vec2 } {
  let acc = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const L = Math.hypot(bx - ax, by - ay);
    if (acc + L >= s || i === points.length - 1) {
      const t = L ? Math.min(1, Math.max(0, (s - acc) / L)) : 0;
      return { p: [ax + (bx - ax) * t, ay + (by - ay) * t], dir: [(bx - ax) / (L || 1), (by - ay) / (L || 1)] };
    }
    acc += L;
  }
  return { p: points[0], dir: [1, 0] };
}
