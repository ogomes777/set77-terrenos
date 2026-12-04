import * as THREE from 'three';
import type { LandStudy, Lot, Vec2 } from '@/domain/types';
import { heightNoPad } from '../terrain-height';
import type { Key, Pose } from '../camera/keyframes';
import type { HouseBuild } from '../world/building-kit';
import { pointAlong, polylineLength } from '../world/drape';
import { lotRadius } from './route';
import { portraitize } from './types';

// Poses-chave das jornadas dos terrenos livres. Uma geografia por vertente; a câmera
// percorre o MESMO terreno do território à construção (direcao/DIRECAO_V0.2.md).

const G = (x: number, y: number, h: number) => new THREE.Vector3(x, heightNoPad(x, y) + h, -y);

interface Frame {
  I: Vec2; // ponto de implantação (ou centroide)
  F: Vec2; // frente (para a vista/rua)
  U: Vec2; // lateral
  level: number; // cota do platô
  C: Vec2; // centroide
  R: number; // raio do terreno
}

function frameOf(lot: Lot, level: number): Frame {
  const im = lot.implant;
  const I: Vec2 = im ? [im.x, im.y] : lot.centroid;
  const F: Vec2 = im ? im.facing : lot.frontDir;
  return { I, F, U: [F[1], -F[0]], level, C: lot.centroid, R: lotRadius(lot) };
}

/** Ponto relativo ao platô: `along` para a frente, `side` lateral, `h` acima do platô (nunca abaixo do chão + 2). */
function rel(f: Frame, along: number, side: number, h: number, ground = false) {
  const x = f.I[0] + f.F[0] * along + f.U[0] * side;
  const y = f.I[1] + f.F[1] * along + f.U[1] * side;
  const g = heightNoPad(x, y);
  const y3 = ground ? g + h : Math.max(f.level + h, g + 2);
  return new THREE.Vector3(x, y3, -y);
}

const k = (p: number, scene: string, eye: THREE.Vector3, target: THREE.Vector3, fov: number, shiftX = 0.12, shiftY = 0): Key => ({ p, scene, eye, target, fov, shiftX, shiftY });

/** Duas poses ao longo do traçado de acesso: início (atrás da entrada) e meio (lateral elevada). */
function routeKeys(route: Vec2[], p0: number, p1: number, scene: string, scale: number): Key[] {
  if (route.length < 2) return [];
  const L = polylineLength(route);
  const a = pointAlong(route, 0);
  const a2 = pointAlong(route, L * 0.28);
  const m = pointAlong(route, L * 0.58);
  const end = route[route.length - 1];
  const [dx, dy] = a.dir;
  const eyeA = G(a.p[0] - dx * 70 * scale - dy * 26 * scale, a.p[1] - dy * 70 * scale + dx * 26 * scale, 22 * scale);
  const tA = G(a2.p[0], a2.p[1], 3 * scale);
  const [mx, my] = m.dir;
  const eyeB = G(m.p[0] + my * 90 * scale - mx * 40 * scale, m.p[1] - mx * 90 * scale - my * 40 * scale, 55 * scale);
  const tB = G(end[0], end[1], 4 * scale);
  return [k(p0, scene, eyeA, tA, 40, 0.1), k(p1, scene, eyeB, tB, 40, 0.1)];
}

export function landKeys(study: LandStudy, lot: Lot, house: HouseBuild | null, portrait: boolean, level: number, route: Vec2[]): Key[] {
  const v = study.development.vertical;
  const f = frameOf(lot, level);
  const keys = v === 'nature' ? natureKeys(study, f, house, route) : v === 'industrial' ? industrialKeys(study, lot, f, house, route) : estatesKeys(study, f, house, route);
  if (portrait) {
    const choose = v === 'nature' ? ['plots', 'relief'] : v === 'industrial' ? ['perimeter'] : ['limits', 'sectors'];
    const inside = v === 'nature' ? 'porch' : v === 'estates' ? 'architecture' : '';
    // escolha e implantação têm texto alto no retrato: o terreno e a construção descem para a faixa livre
    portraitize(keys, (s) => (choose.includes(s) ? 0.26 : s === 'implant' ? 0.24 : s === inside ? 0.04 : 0.1));
  }
  return keys;
}

function plotsCenter(study: LandStudy): Vec2 {
  const ls = study.lots.filter((l) => l.publication === 'published');
  return [ls.reduce((s, l) => s + l.centroid[0], 0) / ls.length, ls.reduce((s, l) => s + l.centroid[1], 0) / ls.length];
}

// ------------------------------------------------------------ natureza
function natureKeys(study: LandStudy, f: Frame, house: HouseBuild | null, route: Vec2[]): Key[] {
  const [mx, my] = plotsCenter(study);
  const [cx, cy] = f.C;
  const ct = G(cx, cy, 2);
  const keys: Key[] = [
    // paisagem: aérea alta pelo vale, serra em camadas
    k(0.0, 'landscape', G(-1250, -780, 430), G(80, -140, 40), 34, 0.14),
    k(0.1, 'landscape', G(-900, -660, 300), G(60, -90, 30), 35, 0.12),
    // horizonte: altura humana acima do terreno, olhando as serras do outro lado do vale
    k(0.155, 'horizon', rel(f, -58, -34, 2.4, true), rel(f, 1700, 260, 140, true), 42, 0.1),
    k(0.205, 'horizon', rel(f, -54, 22, 2.4, true), rel(f, 1700, -380, 150, true), 42, 0.08),
    ...routeKeys(route, 0.245, 0.315, 'access', 1),
    // terrenos: oblíqua alta sobre a encosta, depois o escolhido
    // alvo a meio caminho entre o conjunto e o terreno em foco: ao trocar de terreno ele
    // entra na faixa livre do quadro (à direita do texto), sem perder os vizinhos
    k(0.39, 'plots', G((mx + cx) / 2 - 140, (my + cy) / 2 - 600, 300), G((mx + cx) / 2, (my + cy) / 2 + 10, 0), 38, 0.17),
    k(0.455, 'plots', rel(f, 240, 150, 135), ct, 38, 0.17),
    // relevo: lateral baixa, curvas de nível sobre o terreno
    k(0.53, 'relief', rel(f, 30, -150, 26), G(cx, cy, 6), 36, 0.12),
    // implantação: platô, arame, volume
    k(0.62, 'implant', rel(f, 125, 90, 55), rel(f, 0, 0, 3), 38, 0.14),
    k(0.705, 'implant', rel(f, 40, -26, 9), rel(f, 0, 0, 3.5), 40, 0.1),
  ];
  if (house) {
    const a = house.anchors;
    // varanda → planta (pausa no meio da cena, com a cobertura já aberta) → estar
    keys.push(k(0.765, 'porch', a.terrace.eye.clone(), a.terrace.target.clone(), 52, 0.08));
    keys.push(k(0.8, 'porch', a.plan.eye.clone(), a.plan.target.clone(), 44, 0.1));
    keys.push(k(0.845, 'porch', a.plan.eye.clone(), a.plan.target.clone(), 44, 0.1));
    keys.push(k(0.88, 'porch', a.living.eye.clone(), a.living.target.clone(), 56, 0.08));
  } else keys.push(k(0.8, 'porch', rel(f, 16, 4, 2), rel(f, 200, 0, 20), 46, 0.08));
  // conversa: a casa pequena na paisagem
  // casa no alto-centro do quadro: texto à esquerda e formulário à direita ficam livres
  keys.push(k(0.925, 'conversation', rel(f, 230, 150, 85), rel(f, 0, 0, 6), 36, 0.02, -0.2));
  keys.push(k(0.975, 'conversation', rel(f, 520, -260, 160, true), rel(f, -60, 0, 30, true), 36, 0.02, -0.22));
  return keys;
}

// ------------------------------------------------------------ industrial
function industrialKeys(study: LandStudy, lot: Lot, f: Frame, house: HouseBuild | null, route: Vec2[]): Key[] {
  const [mx, my] = plotsCenter(study);
  const [cx, cy] = f.C;
  const fm = lot.frontMid;
  const along = (d: number, out: number, h: number) => G(fm[0] + f.U[0] * d + f.F[0] * out, fm[1] + f.U[1] * d + f.F[1] * out, h);
  const town = study.land.town;
  const keys: Key[] = [
    // contexto: planície, rodovia e núcleo urbano genérico ao fundo
    k(0.0, 'context', G(-1500, -1500, 720), G(300, 260, 0), 34, 0.14),
    k(0.11, 'context', G(-1050, -1150, 480), G(150, 90, 0), 35, 0.12),
    ...routeKeys(route, 0.17, 0.23, 'access', 1.6),
    // frente: ao longo da via, a testada passa
    k(0.285, 'frontage', along(-260, 55, 14), along(60, 0, 4), 40, 0.1),
    k(0.335, 'frontage', along(-90, 95, 32), G(cx, cy, 0), 40, 0.1),
    // perímetro: aérea; o polígono cresce do centro e o nome aparece no chão
    k(0.4, 'perimeter', G((mx + cx) / 2 - 80, (my + cy) / 2 - 980, 660), G((mx + cx) / 2, (my + cy) / 2 + 50, 0), 38, 0.14),
    k(0.47, 'perimeter', rel(f, 430, 230, 340), G(cx, cy, 0), 38, 0.12),
    // implantação: arame → galpão com docas, pátio e estacionamento
    k(0.545, 'implant', rel(f, 300, 230, 150), rel(f, 0, 0, 6), 38, 0.12),
    k(0.635, 'implant', rel(f, 210, -170, 58), rel(f, 0, 0, 8), 40, 0.1),
    // circulação: baixa, acompanhando os caminhões até as docas
    k(0.7, 'circulation', rel(f, 120, 115, 9), rel(f, 35, 0, 4), 44, 0.1),
  ];
  if (house) {
    const a = house.anchors;
    keys.push(k(0.755, 'circulation', a.plan.eye.clone(), a.plan.target.clone(), 50, 0.08));
  } else keys.push(k(0.755, 'circulation', rel(f, 125, -40, 6), rel(f, 60, -60, 3), 46, 0.08));
  // visão geral: aérea; a cobertura abre e mostra a ocupação
  keys.push(k(0.815, 'overview', rel(f, 360, 290, 250), rel(f, 0, 0, 0), 38, 0.12));
  keys.push(k(0.865, 'overview', rel(f, 150, 120, 150), rel(f, -10, 0, 0), 40, 0.1));
  keys.push(k(0.925, 'conversation', rel(f, 540, 380, 300), rel(f, 0, 0, 0), 36, 0.02, -0.2));
  const far = town ? G(town.cx, town.cy, 40) : G(f.I[0] + 1500, f.I[1] + 1200, 40);
  keys.push(k(0.975, 'conversation', G(f.I[0] - 900, f.I[1] - 1100, 520), far, 35, 0.04, -0.12));
  return keys;
}

// ------------------------------------------------------------ grandes áreas
function estatesKeys(study: LandStudy, f: Frame, house: HouseBuild | null, route: Vec2[]): Key[] {
  const [cx, cy] = f.C;
  const R = f.R;
  const C = (dx: number, dy: number, h: number) => G(cx + dx, cy + dy, h);
  const ct = G(cx, cy, 0);
  const keys: Key[] = [
    // vista territorial: muito alta, colinas, matas e as três propriedades
    k(0.0, 'territory', G(-150, -3400, 1900), G(-150, 150, 0), 34, 0.14),
    k(0.1, 'territory', G(-120, -2800, 1450), G(-120, 200, 0), 35, 0.12),
    // limites: o perímetro se percorre
    k(0.17, 'limits', C(0.35 * R, -1.75 * R, 1.3 * R), ct, 36, 0.12),
    k(0.235, 'limits', C(-0.6 * R, -1.55 * R, 1.0 * R), ct, 36, 0.12),
    // setores: usos ilustrativos no chão
    k(0.31, 'sectors', C(0.95 * R, -1.25 * R, 1.0 * R), ct, 36, 0.12),
    k(0.375, 'sectors', rel(f, 0.9 * R, 0.25 * R, 0.6 * R), G(f.I[0], f.I[1], 0), 38, 0.12),
    ...routeKeys(route, 0.43, 0.495, 'access', 1.3),
    // implantação principal
    k(0.56, 'implant', rel(f, 135, 95, 62), rel(f, 0, 0, 4), 38, 0.12),
    k(0.645, 'implant', rel(f, 82, -56, 20), rel(f, 0, 0, 4), 40, 0.1),
  ];
  if (house) {
    const a = house.anchors;
    // fachada → planta (pausa no meio da cena, com a cobertura já aberta) → estar
    keys.push(k(0.695, 'architecture', a.facade.eye.clone(), a.facade.target.clone(), 50, 0.1));
    keys.push(k(0.73, 'architecture', a.plan.eye.clone(), a.plan.target.clone(), 46, 0.1));
    keys.push(k(0.775, 'architecture', a.plan.eye.clone(), a.plan.target.clone(), 46, 0.1));
    keys.push(k(0.805, 'architecture', a.living.eye.clone(), a.living.target.clone(), 58, 0.08));
  } else keys.push(k(0.74, 'architecture', rel(f, 40, 20, 6), rel(f, 0, 0, 4), 46, 0.08));
  // entorno: baixa sobre o pasto; a casa pequena na paisagem (do outro lado do lago, se houver)
  const lake = study.land.water
    .map((w) => ({ w, d: Math.hypot(w.cx - f.I[0], w.cy - f.I[1]) }))
    .filter((x) => x.d < 700)
    .sort((a, b) => a.d - b.d)[0];
  if (lake) {
    const dx = (lake.w.cx - f.I[0]) / lake.d, dy = (lake.w.cy - f.I[1]) / lake.d;
    // além da mata ciliar (anel até ~2,25 raios), um pouco elevada para o olhar passar sobre as copas
    const rr = Math.max(lake.w.rx, lake.w.ry) * 2.6 + 40;
    const ex = lake.w.cx + dx * rr, ey = lake.w.cy + dy * rr;
    keys.push(k(0.86, 'surroundings', G(ex, ey, 26), G(f.I[0], f.I[1], 6), 34, 0.12));
  } else keys.push(k(0.86, 'surroundings', rel(f, 380, 120, 6, true), rel(f, 0, 0, 8), 34, 0.12));
  keys.push(k(0.93, 'conversation', rel(f, 700, -300, 300, true), rel(f, 0, 0, 0), 36, 0.02, -0.2));
  keys.push(k(0.98, 'conversation', G(cx - 400, cy - 2600, 1300), ct, 35, 0.04, -0.14));
  return keys;
}

/** Pose estável para o modo explorar: terreno em foco ou visão do estudo. */
export function landExplorePose(study: LandStudy, lot: Lot | null): Pose {
  if (lot) {
    const R = lotRadius(lot);
    const [cx, cy] = lot.implant ? [lot.implant.x, lot.implant.y] : lot.centroid;
    const t = G(cx, cy, 0);
    const d = Math.max(90, R * 0.9);
    return { eye: G(cx + d * 0.45, cy - d * 1.0, d * 0.85), target: t, fov: 40, shiftX: 0, shiftY: 0 };
  }
  const e = study.land.extent;
  const mx = (e.x0 + e.x1) / 2, my = (e.y0 + e.y1) / 2;
  const span = Math.max(e.x1 - e.x0, e.y1 - e.y0);
  return { eye: G(mx, my - span * 0.62, span * 0.42), target: G(mx, my + span * 0.05, 0), fov: 40, shiftX: 0, shiftY: 0 };
}
