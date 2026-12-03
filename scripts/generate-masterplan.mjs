// Gera o masterplan CONCEITUAL do Estudo 01 (condomínio) — dados fictícios.
// Saída única e canônica: data/demo/estudo-01.json. Mapa SVG, cena 3D, lista,
// ficha e contato leem este arquivo; os IDs dos lotes não mudam entre vistas.
// Coordenadas: metros, plano local x = leste, y = norte, origem conceitual.
// Não é levantamento, planta aprovada nem empreendimento real.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(root, 'data/demo/estudo-01.json');
const REVISION = 'demo-2026-12-03.1';
const UPDATED_AT = '2026-12-03T12:00:00.000Z';
const DEV_ID = 'e01';

// PRNG determinístico (mulberry32): a mesma semente gera sempre o mesmo estudo.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(77);
const r2 = (v) => Math.round(v * 100) / 100;

// ---------- Vias (linhas de centro) ----------
const STREET_HALF = 5; // via local 10 m
const SIDEWALK = 3;
const FRONT_OFFSET = STREET_HALF + SIDEWALK;

const S1 = (x) => 72 + 5 * Math.sin(x / 90 + 0.3);
const S2 = (x) => 150 + 6 * Math.sin(x / 110 + 1.4);
const S3 = (x) => 226 + 5 * Math.sin(x / 95 + 2.6);
const W1 = (y) => -190 + 3 * Math.sin(y / 70);
const E1 = (y) => 190 + 3 * Math.sin(y / 70 + 1);

function sample(fn, from, to, step, axis) {
  const pts = [];
  const n = Math.max(2, Math.ceil(Math.abs(to - from) / step));
  for (let i = 0; i <= n; i++) {
    const t = from + ((to - from) * i) / n;
    pts.push(axis === 'x' ? [r2(t), r2(fn(t))] : [r2(fn(t)), r2(t)]);
  }
  return pts;
}

// Anel viário em volta do núcleo de lazer (retângulo arredondado).
function roundedRect(cx, cy, hx, hy, rad, segs = 6) {
  const pts = [];
  const corners = [
    [cx + hx - rad, cy - hy + rad, -Math.PI / 2],
    [cx + hx - rad, cy + hy - rad, 0],
    [cx - hx + rad, cy + hy - rad, Math.PI / 2],
    [cx - hx + rad, cy - hy + rad, Math.PI],
  ];
  for (const [ox, oy, a0] of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (Math.PI / 2) * (i / segs);
      pts.push([r2(ox + rad * Math.cos(a)), r2(oy + rad * Math.sin(a))]);
    }
  }
  return pts;
}

const RING = { cx: 0, cy: -55, hx: 118, hy: 78, r: 22 };
const streets = [
  { id: 'via-acesso', kind: 'access', width: 12, points: [[0, -268], [0, -205]] },
  { id: 'boulevard-sul', kind: 'boulevard', width: 16, median: 3, points: [[0, -205], [0, -133]] },
  { id: 'anel-clube', kind: 'local', width: 10, closed: true, points: roundedRect(RING.cx, RING.cy, RING.hx, RING.hy, RING.r) },
  { id: 'boulevard-norte', kind: 'boulevard', width: 12, points: [[0, 23], [0, r2(S3(0))]] },
  { id: 'rua-s1', kind: 'local', width: 10, points: sample(S1, -290, 290, 10, 'x') },
  { id: 'rua-s2', kind: 'local', width: 10, points: sample(S2, -290, 290, 10, 'x') },
  { id: 'rua-s3', kind: 'local', width: 10, points: sample(S3, -275, 275, 10, 'x') },
  { id: 'rua-w1', kind: 'local', width: 10, points: sample(W1, -172, S1(-190), 8, 'y') },
  { id: 'rua-e1', kind: 'local', width: 10, points: sample(E1, -172, S1(190), 8, 'y') },
  { id: 'rua-l1', kind: 'local', width: 10, points: [[-118, -55], [r2(W1(-55)), -55]] },
  { id: 'rua-l2', kind: 'local', width: 10, points: [[118, -55], [r2(E1(-55)), -55]] },
  { id: 'estrada-rural', kind: 'rural', width: 9, points: sample((x) => -268 + 10 * Math.sin(x / 260), -1400, 1400, 40, 'x') },
];
const roundabouts = [
  { id: 'rot-s1-w', x: -290, y: r2(S1(-290)), r: 15 },
  { id: 'rot-s1-e', x: 290, y: r2(S1(290)), r: 15 },
  { id: 'rot-s2-w', x: -290, y: r2(S2(-290)), r: 15 },
  { id: 'rot-s2-e', x: 290, y: r2(S2(290)), r: 15 },
  { id: 'rot-s3-w', x: -275, y: r2(S3(-275)), r: 14 },
  { id: 'rot-s3-e', x: 275, y: r2(S3(275)), r: 14 },
  { id: 'rot-w1-s', x: r2(W1(-172)), y: -172, r: 14 },
  { id: 'rot-e1-s', x: r2(E1(-172)), y: -172, r: 14 },
];

// ---------- Lotes ----------
// Uma "fileira" é um conjunto de lotes com frente para uma via.
// axis 'x': fileira leste-oeste (frente/fundo são curvas y = f(x)).
// axis 'y': fileira norte-sul (frente/fundo são curvas x = f(y)).
function buildRow({ block, axis, front, back, from, to, gaps = [], target = 20 }) {
  // segmentos contínuos entre lacunas (cruzamentos, praças)
  const cuts = [...gaps].sort((a, b) => a[0] - b[0]);
  const segs = [];
  let s = from;
  for (const [g0, g1] of cuts) {
    if (g0 > s) segs.push([s, Math.min(g0, to)]);
    s = Math.max(s, g1);
  }
  if (s < to) segs.push([s, to]);
  const lots = [];
  for (const [a, b] of segs) {
    const n = Math.max(1, Math.round((b - a) / target));
    const w = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const t0 = a + i * w;
      const t1 = t0 + w;
      const tm = (t0 + t1) / 2;
      const P = (t, f) => (axis === 'x' ? [t, f(t)] : [f(t), t]);
      const ring = [P(t0, front), P(tm, front), P(t1, front), P(t1, back), P(tm, back), P(t0, back)];
      lots.push({ block, ring: ring.map(([x, y]) => [r2(x), r2(y)]), frontA: P(t0, front), frontB: P(t1, front), frontMidT: tm, axis, front, back, frontage: w });
    }
  }
  return lots;
}

const mid12 = (x) => (S1(x) + S2(x)) / 2;
const mid23 = (x) => (S2(x) + S3(x)) / 2;
const GAP_C0 = [-10, 10];

const rows = [
  // Quadra A/B — frente para S1, lado sul (entre S1 e o anel)
  ...buildRow({ block: 'A', axis: 'x', front: (x) => S1(x) - FRONT_OFFSET, back: () => 33, from: -148, to: GAP_C0[0] }),
  ...buildRow({ block: 'B', axis: 'x', front: (x) => S1(x) - FRONT_OFFSET, back: () => 33, from: GAP_C0[1], to: 148 }),
  // Quadras C/D — S1 lado norte + S2 lado sul (fundos encontrados)
  ...buildRow({ block: 'C', axis: 'x', front: (x) => S1(x) + FRONT_OFFSET, back: mid12, from: -274, to: GAP_C0[0] }),
  ...buildRow({ block: 'C', axis: 'x', front: (x) => S2(x) - FRONT_OFFSET, back: mid12, from: -274, to: GAP_C0[0] }),
  ...buildRow({ block: 'D', axis: 'x', front: (x) => S1(x) + FRONT_OFFSET, back: mid12, from: GAP_C0[1], to: 274 }),
  ...buildRow({ block: 'D', axis: 'x', front: (x) => S2(x) - FRONT_OFFSET, back: mid12, from: GAP_C0[1], to: 274 }),
  // Quadras E/F — S2 lado norte + S3 lado sul
  ...buildRow({ block: 'E', axis: 'x', front: (x) => S2(x) + FRONT_OFFSET, back: mid23, from: -262, to: GAP_C0[0] }),
  ...buildRow({ block: 'E', axis: 'x', front: (x) => S3(x) - FRONT_OFFSET, back: mid23, from: -258, to: GAP_C0[0] }),
  ...buildRow({ block: 'F', axis: 'x', front: (x) => S2(x) + FRONT_OFFSET, back: mid23, from: GAP_C0[1], to: 262 }),
  ...buildRow({ block: 'F', axis: 'x', front: (x) => S3(x) - FRONT_OFFSET, back: mid23, from: GAP_C0[1], to: 258 }),
  // Quadras G/H — S3 lado norte
  ...buildRow({ block: 'G', axis: 'x', front: (x) => S3(x) + FRONT_OFFSET, back: (x) => S3(x) + FRONT_OFFSET + 32, from: -250, to: GAP_C0[0] }),
  ...buildRow({ block: 'H', axis: 'x', front: (x) => S3(x) + FRONT_OFFSET, back: (x) => S3(x) + FRONT_OFFSET + 32, from: GAP_C0[1], to: 250 }),
  // Setor oeste — J (entre W1 e o cinturão verde do clube) e K (oeste de W1)
  ...buildRow({ block: 'J', axis: 'y', front: (y) => W1(y) + FRONT_OFFSET, back: () => -150, from: -160, to: 28, gaps: [[-66, -44]] }),
  ...buildRow({ block: 'K', axis: 'y', front: (y) => W1(y) - FRONT_OFFSET, back: () => -230, from: -160, to: 50 }),
  // Setor leste — L e M (espelhado, com a mesma lógica)
  ...buildRow({ block: 'L', axis: 'y', front: (y) => E1(y) - FRONT_OFFSET, back: () => 150, from: -160, to: 28, gaps: [[-66, -44]] }),
  ...buildRow({ block: 'M', axis: 'y', front: (y) => E1(y) + FRONT_OFFSET, back: () => 230, from: -160, to: 50 }),
];

function shoelace(ring) {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}
function centroid(ring) {
  const a = shoelace(ring);
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    const f = x1 * y2 - x2 * y1;
    cx += (x1 + x2) * f;
    cy += (y1 + y2) * f;
  }
  return [cx / (6 * a), cy / (6 * a)];
}

const blockCounters = {};
const lots = rows.map((raw) => {
  // anti-horário para consistência (área positiva)
  let ring = raw.ring;
  if (shoelace(ring) < 0) ring = [...ring].reverse();
  const n = (blockCounters[raw.block] = (blockCounters[raw.block] || 0) + 1);
  const nn = String(n).padStart(2, '0');
  const area = shoelace(ring);
  const c = centroid(ring);
  const fm = [(raw.frontA[0] + raw.frontB[0]) / 2, (raw.frontA[1] + raw.frontB[1]) / 2];
  const t = raw.frontMidT;
  const depth = Math.abs(raw.back(t) - raw.front(t));
  // direção do lote para a rua (unitária)
  let dx = fm[0] - c[0];
  let dy = fm[1] - c[1];
  const dl = Math.hypot(dx, dy);
  dx /= dl;
  dy /= dl;
  return {
    id: `${DEV_ID}-${raw.block.toLowerCase()}${nn}`,
    developmentId: DEV_ID,
    block: raw.block,
    code: `${raw.block}-${nn}`,
    number: n,
    areaM2: Math.round(area),
    frontageM: r2(raw.frontage),
    depthM: r2(depth),
    priceCents: null,
    currency: 'BRL',
    status: 'available',
    statusNote: null,
    version: 1,
    updatedAt: UPDATED_AT,
    publication: 'published',
    boundary: ring,
    centroid: [r2(c[0]), r2(c[1])],
    frontMid: [r2(fm[0]), r2(fm[1])],
    frontDir: [r2(dx * 1000) / 1000, r2(dy * 1000) / 1000],
    geometryId: null,
    scenarioIds: [],
    buildingId: null,
    provenance: { source: 'Dataset demonstrativo TERRENOS (fictício)', revision: REVISION, verifiedAt: null, concept: true },
  };
});

// Status demonstrativos (fictícios) — distribuição determinística.
for (const lot of lots) {
  const r = rand();
  lot.status = r < 0.63 ? 'available' : r < 0.77 ? 'reserved' : r < 0.95 ? 'sold' : 'unavailable';
  if (lot.status === 'unavailable') lot.statusNote = 'Fora de comercialização no estudo (motivo fictício: área técnica).';
}

const byCode = (code) => lots.find((l) => l.code === code);
const nearest = (block, x, y) =>
  lots.filter((l) => l.block === block).sort((a, b) => Math.hypot(a.centroid[0] - x, a.centroid[1] - y) - Math.hypot(b.centroid[0] - x, b.centroid[1] - y))[0];

// Três casas existentes no cenário (briefing) — lotes escolhidos por posição.
const houseLots = [
  { id: 'casa-01', label: 'Casa 01', lot: nearest('C', -48, 95), scenarioId: 'sc-dois-pavimentos' },
  { id: 'casa-02', label: 'Casa 02', lot: nearest('D', 92, 95), scenarioId: 'sc-terrea' },
  { id: 'casa-03', label: 'Casa 03', lot: nearest('J', -166, -10), scenarioId: 'sc-patio' },
];
for (const h of houseLots) {
  h.lot.status = 'sold';
  h.lot.statusNote = 'Casa existente no cenário conceitual.';
  h.lot.buildingId = h.id;
}
// Lote em destaque (exemplo de seleção inicial) — disponível, ao lado de uma casa.
const featured = nearest('D', 46, 95);
featured.status = 'available';
featured.statusNote = null;
// Dois lotes com status não confirmado (testa estado "desatualizado/desconhecido").
for (const l of lots.filter((l) => l.block === 'G').slice(3, 5)) {
  l.status = 'unknown';
  l.statusNote = 'Status não confirmado na revisão demonstrativa.';
}
// Um lote retirado da publicação (testa link antigo para lote retirado).
const withdrawn = lots.filter((l) => l.block === 'H').at(-1);
withdrawn.publication = 'withdrawn';
withdrawn.status = 'unavailable';
withdrawn.statusNote = 'Retirado da publicação nesta revisão demonstrativa.';

// ---------- Cenários construtivos (conceituais) ----------
const scenarios = [
  {
    id: 'sc-terrea',
    title: 'Casa térrea',
    summary: 'Um pavimento longo, pátio lateral e piscina no fundo do lote.',
    floors: 1,
    footprintM2: null,
    builtAreaM2: null,
    modelUri: null,
    conceptual: true,
    compatibleLotIds: [],
    restrictionsSource: null,
  },
  {
    id: 'sc-dois-pavimentos',
    title: 'Casa em dois pavimentos',
    summary: 'Volume superior em balanço sobre o térreo envidraçado.',
    floors: 2,
    footprintM2: null,
    builtAreaM2: null,
    modelUri: null,
    conceptual: true,
    compatibleLotIds: [],
    restrictionsSource: null,
  },
  {
    id: 'sc-patio',
    title: 'Casa pátio',
    summary: 'Planta em L abraçando um jardim interno.',
    floors: 1,
    footprintM2: null,
    builtAreaM2: null,
    modelUri: null,
    conceptual: true,
    compatibleLotIds: [],
    restrictionsSource: null,
  },
];
// Recuos demonstrativos (NÃO são regra urbanística): frente 6 m, laterais 2 m, fundo 4 m.
const SETBACK = { front: 6, side: 2, back: 4 };
function envelope(lot) {
  return { w: lot.frontageM - 2 * SETBACK.side, d: lot.depthM - SETBACK.front - SETBACK.back };
}
function scenarioFootprint(sc, env) {
  if (sc.id === 'sc-terrea') return { w: Math.min(env.w, 15), d: Math.min(env.d, 14) };
  if (sc.id === 'sc-dois-pavimentos') return { w: Math.min(env.w, 12.5), d: Math.min(env.d, 12) };
  return { w: Math.min(env.w, 15.5), d: Math.min(env.d, 15) };
}
for (const sc of scenarios) {
  // compatível quando o envelope demonstrativo comporta o volume mínimo do cenário
  const min = sc.id === 'sc-dois-pavimentos' ? { w: 11, d: 10 } : { w: 13, d: 12 };
  sc.compatibleLotIds = lots.filter((l) => {
    const e = envelope(l);
    return l.publication === 'published' && e.w >= min.w && e.d >= min.d;
  }).map((l) => l.id);
  // área de referência medida no lote em destaque (o valor real varia por lote)
  const f = scenarioFootprint(sc, envelope(featured));
  const L = sc.id === 'sc-patio' ? f.w * f.d - (f.w * 0.45) * (f.d * 0.5) : f.w * f.d;
  sc.footprintM2 = Math.round(L);
  sc.builtAreaM2 = Math.round(L * sc.floors * (sc.floors === 2 ? 0.92 : 1));
}
for (const lot of lots) {
  lot.scenarioIds = scenarios.filter((s) => s.compatibleLotIds.includes(lot.id)).map((s) => s.id);
}

// ---------- Equipamentos (briefing) ----------
// "Olímpica" é intenção do briefing: medidas físicas não foram fornecidas.
// Volumes abaixo são blockout para leitura de escala, não projeto homologado.
const A = (id, title, group, cx, cy, w, d, extra = {}) => ({
  id,
  title,
  group,
  status: 'planned',
  footprint: { cx, cy, w, d, rot: 0 },
  position: [cx, 0, -cy],
  ...extra,
});
const amenities = [
  A('portaria', 'Portaria e segurança', 'chegada', 0, -207, 34, 14),
  A('salao-festas', 'Espaço de festas', 'encontros', -72, -110, 46, 18),
  A('academia', 'Academia', 'bemestar', -26, -112, 26, 16),
  A('piscina-olimpica-1', 'Piscina olímpica 1', 'agua', -62, -72, 50, 25, { note: 'Intenção do briefing; dimensão oficial não definida.' }),
  A('piscina-olimpica-2', 'Piscina olímpica 2', 'agua', -62, -40, 50, 25, { note: 'Intenção do briefing; dimensão oficial não definida.' }),
  A('piscina-infantil', 'Piscina infantil', 'agua', -2, -62, 16, 10),
  A('playground', 'Playground', 'infancia', -2, -30, 22, 18),
  A('society', 'Campo society', 'esportes', 62, -95, 54, 34),
  A('futsal', 'Quadra de futsal', 'esportes', 62, -55, 42, 22),
  A('volei', 'Quadra de vôlei', 'esportes', 38, -16, 24, 15),
  A('beach-tenis', 'Quadra de beach tênis', 'esportes', 82, -16, 22, 14),
  A('conveniencia-1', 'Conveniência 24h · Portaria', 'cotidiano', 38, -190, 18, 10),
  A('conveniencia-2', 'Conveniência 24h · Oeste', 'cotidiano', -166, 44, 16, 10),
  A('conveniencia-3', 'Conveniência 24h · Leste', 'cotidiano', 166, 44, 16, 10),
];

const site = {
  boundary: roundedRect(0, 35, 305, 250, 60, 8),
  gate: [0, -207],
  core: { x0: -110, y0: -125, x1: 110, y1: 15 },
  lake: { cx: -266, cy: -40, rx: 24, ry: 50 },
  greenBelts: [
    { id: 'faixa-clube-oeste', x0: -148, y0: -125, x1: -126, y1: 18 },
    { id: 'faixa-clube-leste', x0: 126, y0: -125, x1: 148, y1: 18 },
  ],
  setbackRule: { ...SETBACK, source: null, note: 'Recuos demonstrativos para visualização; não são regra urbanística.' },
};

const development = {
  id: DEV_ID,
  slug: 'estudo-01',
  title: 'Estudo 01 — Condomínio',
  shortTitle: 'Estudo 01',
  vertical: 'condominium',
  concept: true,
  lotIds: lots.map((l) => l.id),
  geometry: { uri: null, crs: null, origin: null, unit: 'm', frame: 'Plano local conceitual: x leste, y norte. Não georreferenciado.' },
  provenance: { source: 'Dataset demonstrativo TERRENOS (fictício)', revision: REVISION, verifiedAt: null, concept: true },
  featuredLotId: featured.id,
};

const out = {
  schema: 'terrenos.masterplan/1',
  generatedBy: 'scripts/generate-masterplan.mjs',
  disclaimer: 'Estudo conceitual com geometria e dados fictícios. Não representa empreendimento, estoque, preço ou aprovação real.',
  development,
  site,
  streets,
  roundabouts,
  blocks: [...new Set(lots.map((l) => l.block))].map((b) => ({ id: b, label: `Quadra ${b}` })),
  lots,
  buildings: houseLots.map((h) => ({ id: h.id, label: h.label, lotId: h.lot.id, scenarioId: h.scenarioId, status: 'concept-existing' })),
  scenarios,
  amenities,
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
const counts = lots.reduce((acc, l) => ((acc[l.status] = (acc[l.status] || 0) + 1), acc), {});
console.log(`masterplan: ${lots.length} lotes, ${amenities.length} equipamentos, ${streets.length} vias →`, OUT);
console.log('status:', counts, '| destaque:', featured.code, '| casas:', houseLots.map((h) => `${h.id}@${h.lot.code}`).join(', '), '| retirado:', withdrawn.code);
