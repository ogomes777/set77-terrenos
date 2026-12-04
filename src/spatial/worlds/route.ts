import type { LandStudy, Lot, Vec2 } from '@/domain/types';
import { pointAlong, polylineLength } from '../world/drape';

// Traçado ILUSTRATIVO de acesso ao terreno em foco, encadeando estradas do próprio
// estudo (entrada → via → terreno). Não é rota real, distância nem tempo de viagem.

interface Proj { s: number; d: number; p: Vec2 }

export function project(points: Vec2[], q: Vec2): Proj {
  let best: Proj = { s: 0, d: Infinity, p: points[0] };
  let acc = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const dx = bx - ax, dy = by - ay;
    const L2 = dx * dx + dy * dy;
    const t = L2 ? Math.min(1, Math.max(0, ((q[0] - ax) * dx + (q[1] - ay) * dy) / L2)) : 0;
    const px = ax + dx * t, py = ay + dy * t;
    const d = Math.hypot(q[0] - px, q[1] - py);
    if (d < best.d) best = { s: acc + Math.sqrt(L2) * t, d, p: [px, py] };
    acc += Math.sqrt(L2);
  }
  return best;
}

/** Trecho da polilinha entre as distâncias a e b (invertido se b < a). */
export function subPolyline(points: Vec2[], a: number, b: number): Vec2[] {
  const rev = b < a;
  const s0 = Math.min(a, b), s1 = Math.max(a, b);
  const out: Vec2[] = [pointAlong(points, s0).p];
  let acc = 0;
  for (let i = 1; i < points.length; i++) {
    acc += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    if (acc > s0 + 0.01 && acc < s1 - 0.01) out.push(points[i]);
  }
  out.push(pointAlong(points, s1).p);
  return rev ? out.reverse() : out;
}

/** Encadeia estradas: junção pelo par de pontos mais próximo; termina na projeção do destino. */
export function chainRoute(roads: Vec2[][], target: Vec2): Vec2[] {
  if (!roads.length) return [];
  const from: number[] = roads.map(() => 0);
  const to: number[] = roads.map((r) => polylineLength(r));
  for (let k = 1; k < roads.length; k++) {
    const prev = roads[k - 1], cur = roads[k];
    const a = project(prev, cur[0]); // início da atual sobre a anterior
    const prevEnd = pointAlong(prev, to[k - 1]).p;
    const b = project(cur, prevEnd); // fim da anterior sobre a atual
    if (a.d <= b.d) {
      to[k - 1] = a.s;
      from[k] = 0;
    } else from[k] = b.s;
  }
  const last = roads.length - 1;
  to[last] = project(roads[last], target).s;
  const out: Vec2[] = [];
  roads.forEach((r, k) => {
    const seg = subPolyline(r, from[k], to[k]);
    for (const p of seg) {
      const q = out[out.length - 1];
      if (!q || Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.5) out.push(p);
    }
  });
  return out;
}

/** Rota de acesso por vertente, sempre com as estradas do estudo. */
export function accessRoute(study: LandStudy, lot: Lot): Vec2[] {
  const byId = new Map(study.land.roads.map((r) => [r.id, r.points]));
  const im = lot.implant;
  const front: Vec2 = im ? [im.x + im.facing[0] * (im.pad.d / 2 + 2), im.y + im.facing[1] * (im.pad.d / 2 + 2)] : lot.frontMid;
  const code = lot.code.toLowerCase();
  const pick = (ids: string[]) => ids.map((i) => byId.get(i)).filter((r): r is Vec2[] => !!r);
  let roads: Vec2[][];
  const v = study.development.vertical;
  if (v === 'nature') roads = pick(['subida', 'via-encosta', `acesso-${code}`]);
  else if (v === 'industrial') {
    // a via de frente serve as áreas da frente; a de fundos chega pela via interna
    const back = Math.abs(lot.frontDir[0]) > 0.5;
    roads = pick(back ? ['acesso', 'via-frente', 'via-interna'] : ['acesso', 'via-frente']);
  } else roads = pick([`interna-${code}`]);
  if (!roads.length) return [lot.frontMid, front];
  const path = chainRoute(roads, v === 'industrial' ? lot.frontMid : front);
  const end = path[path.length - 1];
  if (v === 'industrial') path.push(lot.frontMid);
  if (Math.hypot(end[0] - front[0], end[1] - front[1]) > 1) path.push(front);
  return path;
}

/** Raio do terreno (maior distância do centroide ao contorno). */
export function lotRadius(lot: Lot): number {
  let r = 0;
  for (const [x, y] of lot.boundary ?? []) r = Math.max(r, Math.hypot(x - lot.centroid[0], y - lot.centroid[1]));
  return r || 50;
}
