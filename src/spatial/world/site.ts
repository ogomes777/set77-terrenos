import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Amenity, Masterplan } from '@/domain/types';
import { heightAt, lakeLevel, siteHeight, type PadSpec } from '../terrain-height';
import type { MaterialSet } from '../palette';
import { Buckets, box, planBox } from './builder';
import { densify, discGeometry, ribbonGeometry } from './drape';

const SIDEWALK = 3;

function amenity(plan: Masterplan, id: string): Amenity {
  return plan.amenities.find((a) => a.id === id)!;
}

const POOL_DECK = { cx: -66, cy: -56.5, w: 72, d: 73 };
const KIDS_DECK = { cx: -2, cy: -62, w: 24, d: 18 };

/** Platôs nivelados (terraplenagem conceitual) para equipamentos — configurar ANTES de gerar o relevo. */
export function sitePads(plan: Masterplan): PadSpec[] {
  const pads: PadSpec[] = [];
  const poolH = siteHeight(POOL_DECK.cx, POOL_DECK.cy);
  pads.push({ ...POOL_DECK, w: POOL_DECK.w + 2, d: POOL_DECK.d + 2, h: poolH });
  pads.push({ ...KIDS_DECK, w: KIDS_DECK.w + 2, d: KIDS_DECK.d + 2, h: poolH });
  for (const a of plan.amenities) {
    if (a.group === 'agua') continue;
    const f = a.footprint;
    const extra = a.group === 'esportes' || a.group === 'infancia' ? 4 : 3;
    pads.push({ cx: f.cx, cy: f.cy, w: f.w + extra, d: f.d + extra, rot: f.rot });
  }
  return pads;
}

/** Altura de assentamento plana para um volume (menor cota sob a projeção). */
function baseHeight(cx: number, cy: number, w: number, d: number) {
  let h = Infinity;
  for (const [dx, dy] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [0, 0]]) h = Math.min(h, heightAt(cx + dx * w, cy + dy * d));
  return h;
}

/** Pavilhão de blockout: núcleo interno âmbar visto através de vidro, laje com beiral. */
function pavilion(
  b: Buckets,
  o: { cx: number; cy: number; w: number; d: number; h: number; glass: ('n' | 's' | 'e' | 'w')[]; overhang?: number; wood?: boolean },
) {
  const y0 = baseHeight(o.cx, o.cy, o.w, o.d) + 0.25;
  const { cx, cy, w, d, h } = o;
  const ov = o.overhang ?? 1.2;
  b.add('concreteDark', planBox(cx, cy, w + 0.8, d + 0.8, 1.0, y0 - 0.75));
  b.add('interiorCeiling', planBox(cx, cy, w - 1.4, d - 1.4, h - 0.9, y0 + 0.05));
  b.add('interiorFloor', planBox(cx, cy, w - 0.2, d - 0.2, 0.06, y0 + 0.02));
  b.add('glass', planBox(cx, cy, w - 0.3, d - 0.3, h - 0.5, y0 + 0.05));
  const T = 0.35;
  const solid = (side: 'n' | 's' | 'e' | 'w') => !o.glass.includes(side);
  if (solid('n')) b.add('concrete', planBox(cx, cy + d / 2 - T / 2, w, T, h - 0.4, y0));
  if (solid('s')) b.add('concrete', planBox(cx, cy - d / 2 + T / 2, w, T, h - 0.4, y0));
  if (solid('e')) b.add('concrete', planBox(cx + w / 2 - T / 2, cy, T, d, h - 0.4, y0));
  if (solid('w')) b.add('concrete', planBox(cx - w / 2 + T / 2, cy, T, d, h - 0.4, y0));
  // montantes nas faces de vidro
  for (const side of o.glass) {
    const along = side === 'n' || side === 's' ? w : d;
    const n = Math.max(2, Math.round(along / 3.2));
    for (let i = 0; i <= n; i++) {
      const t = -along / 2 + (along * i) / n;
      if (side === 'n' || side === 's') b.add('frame', planBox(cx + t, cy + (side === 'n' ? d / 2 : -d / 2), 0.12, 0.16, h - 0.4, y0));
      else b.add('frame', planBox(cx + (side === 'e' ? w / 2 : -w / 2), cy + t, 0.16, 0.12, h - 0.4, y0));
    }
  }
  b.add(o.wood ? 'wood' : 'concrete', planBox(cx, cy, w + ov * 2, d + ov * 2, 0.42, y0 + h - 0.42));
  return y0;
}

function courtTexture(kind: 'society' | 'futsal' | 'volei' | 'beach', w: number, d: number) {
  const PX = 12; // px por metro
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * PX);
  cv.height = Math.round(d * PX);
  const g = cv.getContext('2d')!;
  const line = (x: number, y: number, ww: number, hh: number) => g.strokeRect(x * PX, y * PX, ww * PX, hh * PX);
  g.lineWidth = 0.12 * PX;
  g.strokeStyle = 'rgba(246,243,236,0.92)';
  if (kind === 'society') {
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i % 2 ? '#5A8150' : '#527A49';
      g.fillRect((i * w * PX) / 12, 0, (w * PX) / 12 + 1, d * PX);
    }
    line(1.5, 1.5, w - 3, d - 3);
    g.beginPath();
    g.moveTo((w / 2) * PX, 1.5 * PX);
    g.lineTo((w / 2) * PX, (d - 1.5) * PX);
    g.stroke();
    g.beginPath();
    g.arc((w / 2) * PX, (d / 2) * PX, 4.5 * PX, 0, Math.PI * 2);
    g.stroke();
    line(1.5, d / 2 - 6, 6, 12);
    line(w - 7.5, d / 2 - 6, 6, 12);
  } else if (kind === 'futsal') {
    g.fillStyle = '#9C7559';
    g.fillRect(0, 0, w * PX, d * PX);
    g.fillStyle = '#6A8784';
    g.fillRect(1.5 * PX, 1.5 * PX, (w - 3) * PX, (d - 3) * PX);
    line(1.5, 1.5, w - 3, d - 3);
    g.beginPath();
    g.moveTo((w / 2) * PX, 1.5 * PX);
    g.lineTo((w / 2) * PX, (d - 1.5) * PX);
    g.stroke();
    g.beginPath();
    g.arc((w / 2) * PX, (d / 2) * PX, 3 * PX, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(1.5 * PX, (d / 2) * PX, 6 * PX, -Math.PI / 2, Math.PI / 2);
    g.stroke();
    g.beginPath();
    g.arc((w - 1.5) * PX, (d / 2) * PX, 6 * PX, Math.PI / 2, (3 * Math.PI) / 2);
    g.stroke();
  } else {
    g.fillStyle = '#DCCCA8';
    g.fillRect(0, 0, w * PX, d * PX);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${150 + Math.random() * 60},${130 + Math.random() * 50},${95 + Math.random() * 40},0.18)`;
      g.fillRect(Math.random() * w * PX, Math.random() * d * PX, 2, 2);
    }
    g.strokeStyle = 'rgba(70,96,110,0.85)';
    const cw = kind === 'volei' ? 18 : 16;
    const cd = kind === 'volei' ? 9 : 8;
    line((w - cw) / 2, (d - cd) / 2, cw, cd);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export interface SiteBuild {
  group: THREE.Group;
  waterMaterial: THREE.MeshStandardMaterial;
  lampMaterial: THREE.MeshStandardMaterial;
  dispose(): void;
}

export function buildSite(plan: Masterplan, M: MaterialSet): SiteBuild {
  const group = new THREE.Group();
  group.name = 'site';
  const disposables: { dispose(): void }[] = [];

  // ---------------- Vias ----------------
  const roads = new Buckets();
  for (const s of plan.streets) {
    const closed = !!s.closed;
    if (s.kind === 'rural') {
      roads.add('asphalt', ribbonGeometry(s.points, s.width, 0.12, { step: 12 }));
      continue;
    }
    if (s.kind !== 'access') roads.add('sidewalk', ribbonGeometry(s.points, s.width + SIDEWALK * 2, 0.08, { closed }));
    roads.add('asphalt', ribbonGeometry(s.points, s.width, 0.12, { closed }));
    if (s.median) roads.add('median', ribbonGeometry(s.points, s.median, 0.16, { closed }));
  }
  for (const r of plan.roundabouts) {
    roads.add('sidewalk', discGeometry(r.x, r.y, r.r + SIDEWALK, 0.08));
    roads.add('asphalt', discGeometry(r.x, r.y, r.r, 0.12));
    roads.add('median', discGeometry(r.x, r.y, r.r - 6, 0.16));
  }
  // praça da portaria e caminhos do clube
  roads.add('sidewalk', ribbonGeometry([[0, -128], [0, -20]], 4, 0.1));
  roads.add('sidewalk', ribbonGeometry([[-24, -55], [36, -55]], 3.5, 0.1));
  roads.add('sidewalk', ribbonGeometry([[-100, -95], [-24, -95]], 3, 0.1));
  group.add(roads.build(M as unknown as Record<string, THREE.Material>, { name: 'roads', receive: true }));

  // ---------------- Edificações e equipamentos ----------------
  const b = new Buckets();
  // Portaria: laje sobre a via, colunas, guarita envidraçada, cancelas
  {
    const g = amenity(plan, 'portaria').footprint;
    const y0 = baseHeight(g.cx, g.cy, g.w, g.d);
    b.add('concrete', planBox(g.cx, g.cy, g.w, g.d, 0.55, y0 + 5.6));
    b.add('wood', planBox(g.cx, g.cy, g.w - 2, g.d - 2, 0.12, y0 + 5.48));
    for (const [dx, dy] of [[-14, -5], [14, -5], [-14, 5], [14, 5]]) b.add('concreteDark', planBox(g.cx + dx, g.cy + dy, 0.7, 0.7, 5.6, y0));
    pavilion(b, { cx: 12.5, cy: g.cy, w: 6, d: 7, h: 3.3, glass: ['w', 's', 'n'], overhang: 0.5 });
    pavilion(b, { cx: -12.5, cy: g.cy, w: 6, d: 7, h: 3.3, glass: ['e', 's', 'n'], overhang: 0.5 });
    b.add('frame', planBox(-2.6, g.cy - 3, 5.2, 0.12, 0.12, y0 + 1.0));
    b.add('frame', planBox(2.6, g.cy + 3, 5.2, 0.12, 0.12, y0 + 1.0));
    b.add('lamp', planBox(g.cx, g.cy, g.w - 4, 0.25, 0.08, y0 + 5.4));
  }
  // Clube
  {
    const s = amenity(plan, 'salao-festas').footprint;
    pavilion(b, { cx: s.cx, cy: s.cy, w: s.w, d: s.d, h: 5, glass: ['n', 'e', 'w'], overhang: 2.2, wood: true });
    const a = amenity(plan, 'academia').footprint;
    pavilion(b, { cx: a.cx, cy: a.cy, w: a.w, d: a.d, h: 4.6, glass: ['n', 'e'], overhang: 1.4 });
    for (const id of ['conveniencia-1', 'conveniencia-2', 'conveniencia-3']) {
      const c = amenity(plan, id).footprint;
      pavilion(b, { cx: c.cx, cy: c.cy, w: c.w, d: c.d, h: 4, glass: ['s', 'n'], overhang: 1.6, wood: true });
    }
  }
  // Muro perimetral (abertura na portaria)
  {
    const pts = densify(plan.site.boundary, 18, true);
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      if (Math.abs(mx) < 16 && my < -190) continue;
      const len = Math.hypot(bx - ax, by - ay);
      const ang = Math.atan2(by - ay, bx - ax);
      const h0 = Math.min(heightAt(ax, ay), heightAt(bx, by));
      b.add('wall', planBox(mx, my, len + 0.3, 0.35, 2.4, h0 - 0.3, ang));
    }
  }
  // Piscinas: deck elevado COM VÃOS, tanque rebaixado (fundo, paredes, raias) e lâmina
  // d'água própria. Antes a água ficava 6 cm acima de um deck com deslocamento de
  // profundidade e sumia em vistas oblíquas (as piscinas não apareciam na cena).
  const water = new Buckets();
  {
    const p1 = amenity(plan, 'piscina-olimpica-1').footprint;
    const p2 = amenity(plan, 'piscina-olimpica-2').footprint;
    const pk = amenity(plan, 'piscina-infantil').footprint;
    const deck = POOL_DECK;
    const kids = { cx: -2, cy: -62, w: 24, d: 18 };
    const y0 = Math.min(baseHeight(deck.cx, deck.cy, deck.w, deck.d), baseHeight(kids.cx, kids.cy, kids.w, kids.d)) + 0.1;
    const top = y0 + 0.3;
    // profundidade VISUAL rasa: o relevo sob o deck fica no nível do platô (poolH) e
    // cobriria um fundo mais baixo; o fundo de pastilha fica logo acima dele
    const pools = [
      { f: p1, depth: 0.34, lanes: 10 },
      { f: p2, depth: 0.34, lanes: 10 },
      { f: pk, depth: 0.3, lanes: 0 },
    ];
    // deck recortado: grade pelas bordas das piscinas, sem as células ocupadas por elas
    const deckWithHoles = (dk: { cx: number; cy: number; w: number; d: number }) => {
      const x0 = dk.cx - dk.w / 2, x1 = dk.cx + dk.w / 2, ya = dk.cy - dk.d / 2, yb = dk.cy + dk.d / 2;
      const inside = pools.map((q) => q.f).filter((f) => f.cx - f.w / 2 >= x0 && f.cx + f.w / 2 <= x1 && f.cy - f.d / 2 >= ya && f.cy + f.d / 2 <= yb);
      const xs = [...new Set([x0, x1, ...inside.flatMap((f) => [f.cx - f.w / 2, f.cx + f.w / 2])])].sort((a, b) => a - b);
      const ys = [...new Set([ya, yb, ...inside.flatMap((f) => [f.cy - f.d / 2, f.cy + f.d / 2])])].sort((a, b) => a - b);
      for (let i = 0; i < xs.length - 1; i++)
        for (let j = 0; j < ys.length - 1; j++) {
          const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
          const w = xs[i + 1] - xs[i], d = ys[j + 1] - ys[j];
          if (w < 0.01 || d < 0.01) continue;
          if (inside.some((f) => Math.abs(cx - f.cx) < f.w / 2 && Math.abs(cy - f.cy) < f.d / 2)) continue;
          b.add('deck', planBox(cx, cy, w, d, 0.8, y0 - 0.5));
        }
    };
    deckWithHoles(deck);
    deckWithHoles(kids);
    for (const { f, depth, lanes } of pools) {
      const fl = top - depth;
      b.add('poolTile', planBox(f.cx, f.cy, f.w, f.d, 0.12, fl - 0.12));
      b.add('poolTile', planBox(f.cx, f.cy + f.d / 2 - 0.1, f.w, 0.2, depth, fl));
      b.add('poolTile', planBox(f.cx, f.cy - f.d / 2 + 0.1, f.w, 0.2, depth, fl));
      b.add('poolTile', planBox(f.cx + f.w / 2 - 0.1, f.cy, 0.2, f.d, depth, fl));
      b.add('poolTile', planBox(f.cx - f.w / 2 + 0.1, f.cy, 0.2, f.d, depth, fl));
      // marcas de raia no fundo e boias de raia na superfície (piscinas olímpicas)
      for (let i = 0; i < lanes; i++) {
        const ly = f.cy - f.d / 2 + (f.d * (i + 0.5)) / lanes;
        b.add('laneMark', planBox(f.cx, ly, f.w - 4, 0.3, 0.02, fl + 0.005));
      }
      for (let i = 1; i < lanes; i++) b.add('laneRope', planBox(f.cx, f.cy - f.d / 2 + (f.d * i) / lanes, f.w - 0.6, 0.09, 0.06, top - 0.16));
      b.add('poolWater', planBox(f.cx, f.cy, f.w - 0.2, f.d - 0.2, 0.02, top - 0.14));
      // borda (pedra de coroamento)
      b.add('concrete', planBox(f.cx, f.cy + f.d / 2 + 0.25, f.w + 1, 0.5, 0.08, top));
      b.add('concrete', planBox(f.cx, f.cy - f.d / 2 - 0.25, f.w + 1, 0.5, 0.08, top));
      b.add('concrete', planBox(f.cx + f.w / 2 + 0.25, f.cy, 0.5, f.d, 0.08, top));
      b.add('concrete', planBox(f.cx - f.w / 2 - 0.25, f.cy, 0.5, f.d, 0.08, top));
    }
    // espreguiçadeiras
    for (let i = 0; i < 8; i++) b.add('furniture', planBox(-92 + i * 6, -90, 0.8, 2, 0.4, top));
    // pergolado de madeira junto às piscinas
    // (entre a cabeceira da piscina 1 e a borda do deck, sem invadir a água)
    for (let i = 0; i < 10; i++) b.add('wood', planBox(-33.2, -86 + i * 3.2, 5.6, 0.18, 0.25, top + 3));
    for (const [dx, dy] of [[-35.6, -86], [-30.8, -86], [-35.6, -57.5], [-30.8, -57.5]]) b.add('wood', planBox(dx, dy, 0.25, 0.25, 3, top));
  }
  // Playground
  {
    const p = amenity(plan, 'playground').footprint;
    const y0 = baseHeight(p.cx, p.cy, p.w, p.d) + 0.05;
    b.add('sand', planBox(p.cx, p.cy, p.w, p.d, 0.3, y0 - 0.2));
    b.add('wood', planBox(p.cx - 5, p.cy, 3, 3, 2.2, y0 + 0.1));
    b.add('concrete', planBox(p.cx - 5, p.cy, 3.6, 3.6, 0.15, y0 + 2.3));
    b.add('frame', planBox(p.cx + 4, p.cy + 3, 6, 0.15, 0.15, y0 + 2.6));
    for (const dx of [1, 7]) b.add('frame', planBox(p.cx + dx, p.cy + 3, 0.15, 1.6, 2.6, y0 + 0.1));
    b.add('furniture', planBox(p.cx - 1.5, p.cy - 4, 4.5, 1.1, 0.25, y0 + 0.8, 0.35));
    // escorregador saindo da torre e gangorra: leitura de playground também de longe
    const slide = new THREE.BoxGeometry(0.9, 0.12, 4.6).rotateX(-0.5).translate(p.cx - 5, y0 + 1.25, -(p.cy - 4.1));
    b.add('rack', slide);
    b.add('wood', planBox(p.cx + 5, p.cy - 4.5, 0.3, 0.3, 0.5, y0 + 0.1));
    b.add('rack', new THREE.BoxGeometry(4.2, 0.12, 0.35).rotateZ(0.18).translate(p.cx + 5, y0 + 0.62, -(p.cy - 4.5)));
  }
  // Quadras: superfície texturizada + alambrado/torres de luz
  const courts = new THREE.Group();
  courts.name = 'courts';
  for (const [id, kind] of [['society', 'society'], ['futsal', 'futsal'], ['volei', 'volei'], ['beach-tenis', 'beach']] as const) {
    const f = amenity(plan, id).footprint;
    const y0 = baseHeight(f.cx, f.cy, f.w, f.d) + 0.05;
    b.add('concreteDark', planBox(f.cx, f.cy, f.w + 2, f.d + 2, 0.6, y0 - 0.45));
    const tex = courtTexture(kind, f.w, f.d);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
    const geo = new THREE.PlaneGeometry(f.w, f.d).rotateX(-Math.PI / 2).translate(f.cx, y0 + 0.17, -f.cy);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.name = `court:${id}`;
    courts.add(mesh);
    disposables.push(tex, mat, geo);
    if (kind === 'society' || kind === 'futsal') {
      const H = kind === 'society' ? 5 : 4;
      const per = 2 * (f.w + f.d);
      const n = Math.round(per / 4);
      for (let i = 0; i < n; i++) {
        const t = (i / n) * per;
        let x: number, y: number;
        if (t < f.w) [x, y] = [f.cx - f.w / 2 + t, f.cy - f.d / 2];
        else if (t < f.w + f.d) [x, y] = [f.cx + f.w / 2, f.cy - f.d / 2 + (t - f.w)];
        else if (t < 2 * f.w + f.d) [x, y] = [f.cx + f.w / 2 - (t - f.w - f.d), f.cy + f.d / 2];
        else [x, y] = [f.cx - f.w / 2, f.cy + f.d / 2 - (t - 2 * f.w - f.d)];
        b.add('frame', planBox(x, y, 0.08, 0.08, H, y0 + 0.15));
      }
      b.add('frame', planBox(f.cx, f.cy - f.d / 2, f.w, 0.06, 0.06, y0 + H));
      b.add('frame', planBox(f.cx, f.cy + f.d / 2, f.w, 0.06, 0.06, y0 + H));
      b.add('frame', planBox(f.cx - f.w / 2, f.cy, 0.06, f.d, 0.06, y0 + H));
      b.add('frame', planBox(f.cx + f.w / 2, f.cy, 0.06, f.d, 0.06, y0 + H));
      for (const [dx, dy] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
        const px = f.cx + dx * (f.w + 1.2), py = f.cy + dy * (f.d + 1.2);
        b.add('frame', planBox(px, py, 0.25, 0.25, 9, y0));
        b.add('lamp', planBox(px, py, 1.2, 0.5, 0.3, y0 + 9));
      }
      // traves
      for (const sx of [-1, 1]) b.add('concrete', planBox(f.cx + sx * (f.w / 2 - 1.6), f.cy, 0.12, kind === 'society' ? 5 : 3, 2, y0 + 0.17));
    } else {
      b.add('frame', planBox(f.cx, f.cy, 0.05, f.d - 3, 1.0, y0 + 1.4));
      for (const sy of [-1, 1]) b.add('frame', planBox(f.cx, f.cy + sy * ((f.d - 3) / 2), 0.1, 0.1, 2.5, y0));
    }
  }
  group.add(courts);
  const buildings = b.build(M as unknown as Record<string, THREE.Material>, { name: 'buildings', cast: true, receive: true });
  group.add(buildings);

  // Lago
  {
    const lk = plan.site.lake;
    const g = new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2).scale(lk.rx * 1.15, 1, lk.ry * 1.15).translate(lk.cx, lakeLevel(), -lk.cy);
    water.add('water', g);
  }
  const waterGroup = water.build(M as unknown as Record<string, THREE.Material>, { name: 'water', receive: false });
  waterGroup.children.forEach((c) => ((c as THREE.Mesh).renderOrder = 1));
  group.add(waterGroup);

  // Postes de iluminação instanciados (2 draw calls)
  {
    const post = new THREE.CylinderGeometry(0.07, 0.09, 5, 6).translate(0, 2.5, 0);
    const head = new THREE.BoxGeometry(0.7, 0.14, 0.28).translate(0.25, 5, 0);
    const geo = mergeGeometries([post, head], true)!;
    post.dispose();
    head.dispose();
    const spots: THREE.Matrix4[] = [];
    for (const s of plan.streets) {
      if (s.kind === 'rural') continue;
      const pts = densify(s.points, 32, !!s.closed);
      pts.forEach(([x, y], i) => {
        const [nx2, ny2] = pts[Math.min(pts.length - 1, i + 1)];
        const [px, py] = pts[Math.max(0, i - 1)];
        let tx = nx2 - px, ty = ny2 - py;
        const tl = Math.hypot(tx, ty) || 1;
        tx /= tl;
        ty /= tl;
        const side = i % 2 ? 1 : -1;
        const off = s.width / 2 + 1.0;
        const lx = x - ty * off * side, ly = y + tx * off * side;
        const m = new THREE.Matrix4().makeRotationY(Math.atan2(-tx * side, -ty * side) + Math.PI / 2);
        m.setPosition(lx, heightAt(lx, ly), -ly);
        spots.push(m);
      });
    }
    const inst = new THREE.InstancedMesh(geo, [M.frame, M.lamp], spots.length);
    spots.forEach((m, i) => inst.setMatrixAt(i, m));
    inst.name = 'street-lamps';
    inst.castShadow = false;
    group.add(inst);
    disposables.push(geo);
  }

  return {
    group,
    waterMaterial: M.water,
    lampMaterial: M.lamp,
    dispose() {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      disposables.forEach((d) => d.dispose());
    },
  };
}

export { box };
