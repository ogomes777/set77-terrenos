// Gera os estudos CONCEITUAIS de terreno livre (natureza, industrial, grandes áreas) — dados fictícios.
// Saída: data/demo/serra-01.json, polo-01.json, fazenda-01.json. Mesmo ID em mapa, lista, ficha, 3D e URL.
// Coordenadas: metros, plano local x = leste, y = norte. Não é levantamento, matrícula, zoneamento nem
// avaliação: áreas e medidas são do polígono fictício; nenhuma distância, orientação solar, recurso
// hídrico, licença, produtividade ou capacidade construtiva é afirmada.
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REVISION = 'demo-2026-12-03.2';
const UPDATED_AT = '2026-12-03T12:00:00.000Z';
const r2 = (v) => Math.round(v * 100) / 100;
const PROV = { source: 'Dataset demonstrativo TERRENOS (fictício)', revision: REVISION, verifiedAt: null, concept: true };
const DISCLAIMER = 'Estudo conceitual com geometria e dados fictícios. Não representa terreno, matrícula, estoque, preço, zoneamento ou aprovação real.';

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

function area(ring) {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}
function centroid(ring) {
  const A = area(ring);
  let cx = 0, cy = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    const f = x1 * y2 - x2 * y1;
    cx += (x1 + x2) * f;
    cy += (y1 + y2) * f;
  }
  return [r2(cx / (6 * A)), r2(cy / (6 * A))];
}
const norm = ([x, y]) => {
  const l = Math.hypot(x, y) || 1;
  return [Math.round((x / l) * 1e5) / 1e5, Math.round((y / l) * 1e5) / 1e5];
};
const ringR = (ring) => ring.map(([x, y]) => [r2(x), r2(y)]);
const ellipse = (cx, cy, rx, ry, rot = 0, n = 28) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return [r2(cx + x * Math.cos(rot) - y * Math.sin(rot)), r2(cy + x * Math.sin(rot) + y * Math.cos(rot))];
  });
const rect = (cx, cy, w, d) => [
  [cx - w / 2, cy - d / 2],
  [cx + w / 2, cy - d / 2],
  [cx + w / 2, cy + d / 2],
  [cx - w / 2, cy + d / 2],
];

function development(id, slug, title, shortTitle, vertical, lots, featuredLotId) {
  return {
    id,
    slug,
    title,
    shortTitle,
    vertical,
    concept: true,
    lotIds: lots.map((l) => l.id),
    geometry: { uri: null, crs: null, origin: null, unit: 'm', frame: 'plano local conceitual (x leste, y norte)' },
    provenance: PROV,
    featuredLotId,
  };
}

function lot(devId, code, number, label, boundary, front, implant, scenarioIds, measures = {}) {
  const b = ringR(area(boundary) < 0 ? [...boundary].reverse() : boundary);
  return {
    id: `${devId}-${code.toLowerCase()}`,
    developmentId: devId,
    block: null,
    code,
    number,
    label,
    areaM2: Math.round(Math.abs(area(b))),
    frontageM: measures.frontageM ?? null,
    depthM: measures.depthM ?? null,
    priceCents: null,
    currency: 'BRL',
    status: 'unknown',
    statusNote: 'Situação não informada: estudo conceitual sem estoque.',
    version: 1,
    updatedAt: UPDATED_AT,
    publication: 'published',
    boundary: b,
    centroid: centroid(b),
    frontMid: [r2(front.mid[0]), r2(front.mid[1])],
    frontDir: norm(front.dir),
    geometryId: null,
    scenarioIds,
    buildingId: null,
    provenance: PROV,
    implant: { x: r2(implant.x), y: r2(implant.y), facing: norm(implant.facing), pad: implant.pad },
  };
}

function scenario(id, title, summary, floors, builtAreaM2, typology, lots) {
  return {
    id,
    title,
    summary,
    floors,
    modelUri: null,
    footprintM2: null,
    builtAreaM2,
    conceptual: true,
    compatibleLotIds: lots.map((l) => l.id),
    restrictionsSource: null,
    typology,
  };
}

function write(name, data) {
  writeFileSync(resolve(root, 'data/demo', name), JSON.stringify(data, null, 1) + '\n');
  console.log(`data/demo/${name}: ${data.lots.length} terrenos, ${data.scenarios.length} cenários, ${data.sectors.length} setores`);
}

// =====================================================================
// NATUREZA — Serra 01: vale ao sul, encosta subindo para o norte, cinco terrenos na meia-encosta
// =====================================================================
{
  const relief = { valleyBase: -340, valleyAmp: 45, valleyWave: 300, hill: 175, hillSpan: 900 };
  const yv = (x) => relief.valleyBase + relief.valleyAmp * Math.sin(x / relief.valleyWave);
  const dyv = (x) => (relief.valleyAmp / relief.valleyWave) * Math.cos(x / relief.valleyWave);
  const down = (x) => norm([dyv(x), -1]); // perpendicular às curvas de nível, encosta abaixo (para o vale)
  const R = rng(1977);
  const DEV = 'sr1';
  const names = ['Pinheiral', 'Clareira', 'Mirante', 'Vale Alto', 'Encosta Leste'];
  const centers = [-380, -200, -20, 160, 340];
  const lots = centers.map((xc, i) => {
    const w = 150 + R() * 18;
    const x0 = xc - w / 2, x1 = xc + w / 2;
    const d0 = 270 + R() * 10, d1 = 462 + R() * 22;
    const skew = (R() - 0.5) * 22;
    const bottom = [0, 0.33, 0.66, 1].map((t) => {
      const x = x0 + (x1 - x0) * t;
      return [x, yv(x) + d0 + (R() - 0.5) * 8];
    });
    const top = [1, 0.66, 0.33, 0].map((t) => {
      const x = x0 + skew + (x1 - x0) * t;
      return [x, yv(x) + d1 + (R() - 0.5) * 14];
    });
    const ring = [...bottom, ...top];
    const fm = [xc, yv(xc) + d0];
    const ix = xc + (R() - 0.5) * 24;
    return lot(
      DEV,
      `T${i + 1}`,
      i + 1,
      names[i],
      ring,
      { mid: fm, dir: down(xc) },
      { x: ix, y: yv(ix) + d0 + 46, facing: down(ix), pad: { w: 34, d: 26 } },
      ['sc-chale', 'sc-casa-campo'],
      { frontageM: r2(Math.hypot(bottom[3][0] - bottom[0][0], bottom[3][1] - bottom[0][1])), depthM: r2(d1 - d0) },
    );
  });
  const pts = (xs, d) => xs.map((x) => [r2(x), r2(yv(x) + d)]);
  const roads = [
    { id: 'estrada-vale', kind: 'dirt', width: 6, points: pts([-1500, -1250, -1000, -760, -520, -360, -260], 18) },
    {
      id: 'subida',
      kind: 'dirt',
      width: 5,
      points: [
        [-260, yv(-260) + 18],
        [-150, yv(-150) + 58],
        [-70, yv(-70) + 95],
        [-150, yv(-150) + 128],
        [-300, yv(-300) + 168],
        [-250, yv(-250) + 205],
        [-170, yv(-170) + 235],
      ].map(([x, y]) => [r2(x), r2(y)]),
    },
    { id: 'via-encosta', kind: 'dirt', width: 5, points: pts([-480, -420, -360, -300, -240, -170, -100, -40, 20, 80, 140, 200, 260, 320, 380, 440], 235) },
    ...lots.map((l) => ({
      id: `acesso-${l.code.toLowerCase()}`,
      kind: 'dirt',
      width: 4,
      points: [
        [r2(l.implant.x - 24), r2(yv(l.implant.x - 24) + 235)],
        [r2(l.implant.x - 8), r2(l.implant.y - 22)],
        [r2(l.implant.x - l.implant.facing[0] * 16), r2(l.implant.y - l.implant.facing[1] * 16)],
      ],
    })),
  ];
  const lots2 = lots;
  const data = {
    schema: 'terrenos.land/1',
    disclaimer: DISCLAIMER,
    development: development(DEV, 'serra-01', 'Serra 01 — Natureza', 'Serra 01', 'nature', lots2, `${DEV}-t3`),
    land: {
      profile: 'serra',
      extent: { x0: -760, y0: -560, x1: 760, y1: 520 },
      relief,
      roads,
      water: [{ id: 'lago-vale', kind: 'pond', cx: 130, cy: r2(yv(130) - 12), rx: 72, ry: 30, rot: 0.12 }],
      setbackRule: { front: 10, side: 10, back: 10, source: null, note: 'Afastamentos demonstrativos para visualização; não são regra urbanística nem ambiental.' },
      landmarks: [{ id: 'portao', label: 'Portão do estudo', x: -260, y: r2(yv(-260) + 18) }],
      town: null,
    },
    lots: lots2,
    buildings: [],
    scenarios: [
      scenario('sc-chale', 'Chalé de encosta', 'Duas águas inclinadas, varanda em balanço sobre o vale, madeira, pedra e lareira.', 2, 190, 'chale', lots2),
      scenario('sc-casa-campo', 'Casa de fazenda', 'Térrea em L, telhado cerâmico de quatro águas e varanda contínua com pilares de madeira.', 1, 280, 'casa-fazenda', lots2),
    ],
    sectors: [],
  };
  write('serra-01.json', data);
}

// =====================================================================
// INDUSTRIAL — Polo 01: planície, rodovia ao sul com trevo, via de frente e quatro áreas
// =====================================================================
{
  const DEV = 'pl1';
  const hy = (x) => -500 + 0.1 * x; // eixo da rodovia
  const A = [
    { code: 'A1', label: 'Frente Oeste', ring: [[-300, -140], [-10, -140], [-14, 172], [-296, 166]], front: [[-300, -140], [-10, -140]], dir: [0, -1] },
    { code: 'A2', label: 'Frente Central', ring: [[10, -140], [375, -140], [371, 162], [14, 168]], front: [[10, -140], [375, -140]], dir: [0, -1] },
    { code: 'A3', label: 'Frente Leste', ring: [[415, -140], [745, -140], [736, 196], [419, 188]], front: [[415, -140], [745, -140]], dir: [0, -1] },
    { code: 'A4', label: 'Fundos', ring: [[-296, 206], [375, 202], [375, 528], [-290, 520]], front: [[375, 202], [375, 528]], dir: [1, 0] },
  ];
  const lots = A.map((a, i) => {
    const [p, q] = a.front;
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const c = centroid(a.ring);
    const depth = a.dir[1] !== 0 ? Math.abs(a.ring[2][1] - a.ring[1][1]) : Math.abs(a.ring[0][0] - a.ring[1][0]);
    // implantação: galpão no centro, um pouco recuado da frente para o pátio
    const ix = c[0] - a.dir[0] * 10, iy = c[1] - a.dir[1] * 10;
    return lot(DEV, a.code, i + 1, a.label, a.ring, { mid, dir: a.dir }, { x: ix, y: iy, facing: a.dir, pad: { w: 230, d: 200 } }, ['sc-galpao-logistico', 'sc-galpao-adm', 'sc-modulos'], {
      frontageM: r2(Math.hypot(q[0] - p[0], q[1] - p[1])),
      depthM: r2(depth),
    });
  });
  const roads = [
    { id: 'rodovia', kind: 'highway', width: 30, points: [-2600, -1800, -1000, -500, -320, -120, 300, 900, 1700, 2600].map((x) => [x, r2(hy(x))]) },
    { id: 'acesso', kind: 'paved', width: 12, points: [[-320, r2(hy(-320) + 34)], [-320, -420], [-320, -300], [-320, -170]] },
    { id: 'alca-oeste', kind: 'paved', width: 8, points: [[-560, r2(hy(-560) + 8)], [-430, r2(hy(-430) + 26)], [-345, r2(hy(-345) + 60)], [-322, -420]] },
    { id: 'alca-leste', kind: 'paved', width: 8, points: [[-80, r2(hy(-80) + 8)], [-210, r2(hy(-210) + 26)], [-295, r2(hy(-295) + 60)], [-318, -420]] },
    { id: 'via-frente', kind: 'paved', width: 14, points: [[-327, -160], [-100, -160], [200, -160], [500, -160], [780, -160]] },
    { id: 'via-interna', kind: 'paved', width: 12, points: [[395, -153], [395, 100], [395, 300], [395, 540]] },
    { id: 'estrada-rural', kind: 'dirt', width: 6, points: [[780, -160], [1000, -60], [1250, 160], [1500, 420], [1700, 640]] },
  ];
  const data = {
    schema: 'terrenos.land/1',
    disclaimer: DISCLAIMER,
    development: development(DEV, 'polo-01', 'Polo 01 — Áreas industriais', 'Polo 01', 'industrial', lots, `${DEV}-a2`),
    land: {
      profile: 'plain',
      extent: { x0: -900, y0: -700, x1: 900, y1: 820 },
      relief: { undulation: 5, highwayA: -500, highwayB: 0.1 },
      roads,
      water: [],
      setbackRule: { front: 15, side: 10, back: 10, source: null, note: 'Afastamentos demonstrativos; zoneamento, taxa de ocupação e infraestrutura reais dependem de consulta oficial.' },
      landmarks: [{ id: 'trevo', label: 'Trevo de acesso (estudo)', x: -320, y: r2(hy(-320) + 40) }],
      town: { cx: 1750, cy: 1250, r: 560 },
    },
    lots,
    buildings: [],
    scenarios: [
      scenario('sc-galpao-logistico', 'Galpão logístico', 'Um galpão de 150 × 80 m com docas, pátio de manobra e estacionamento.', 1, 12000, 'galpao-logistico', lots),
      scenario('sc-galpao-adm', 'Galpão com administrativo', 'Galpão de 110 × 70 m, bloco administrativo de dois pavimentos e portaria.', 2, 8820, 'galpao-adm', lots),
      scenario('sc-modulos', 'Dois galpões modulares', 'Dois módulos de 100 × 55 m com pátio compartilhado entre eles.', 1, 11000, 'galpao-modulos', lots),
    ],
    sectors: [],
  };
  write('polo-01.json', data);
}

// =====================================================================
// GRANDES ÁREAS — Fazenda 01: colinas, estrada vicinal ao sul, três propriedades
// =====================================================================
{
  const DEV = 'fz1';
  const vy = (x) => -900 + 60 * Math.sin(x / 500); // estrada vicinal
  const P = [
    {
      code: 'P1',
      label: 'Campo Alto',
      ring: [[-1460, -870], [-1100, -880], [-760, -880], [-270, -862], [-250, -420], [-290, 40], [-360, 430], [-820, 470], [-1210, 410], [-1440, 120], [-1480, -380]],
      implant: { x: -760, y: -120, facing: [0.61, -0.8], pad: { w: 64, d: 50 } },
      gate: [-850, vy(-850)],
    },
    {
      code: 'P2',
      label: 'Capão Grande',
      ring: [[-100, 160], [520, 120], [1080, 190], [1130, 620], [1060, 1110], [520, 1160], [-60, 1080], [-120, 640]],
      implant: { x: 420, y: 640, facing: [0.55, -0.83], pad: { w: 64, d: 50 } },
      gate: [-100, 600],
    },
    {
      code: 'P3',
      label: 'Divisa Sul',
      ring: [[20, -846], [560, -880], [1060, -850], [1080, -420], [1010, -60], [520, -40], [40, -90], [-10, -480]],
      implant: { x: 560, y: -420, facing: [-0.3, -0.95], pad: { w: 64, d: 50 } },
      gate: [520, vy(520)],
    },
  ];
  const lots = P.map((p, i) =>
    lot(DEV, p.code, i + 1, p.label, p.ring, { mid: p.gate, dir: [0, -1] }, p.implant, ['sc-mansao', 'sc-casa-sede', 'sc-sede-fazenda']),
  );
  const roads = [
    { id: 'vicinal', kind: 'dirt', width: 8, points: [-2400, -1900, -1400, -1000, -600, -200, 200, 600, 1000, 1400, 1900, 2400].map((x) => [x, r2(vy(x))]) },
    { id: 'estrada-norte', kind: 'dirt', width: 6, points: [[-170, r2(vy(-170))], [-190, -500], [-175, -100], [-170, 300], [-160, 640], [-150, 1300], [-130, 1900]] },
    { id: 'interna-p1', kind: 'internal', width: 4.5, points: [[-850, r2(vy(-850))], [-880, -700], [-830, -520], [-900, -330], [-840, -200], [-790, -150]] },
    { id: 'interna-p2', kind: 'internal', width: 4.5, points: [[-160, 600], [0, 560], [180, 600], [330, 610], [395, 625]] },
    { id: 'interna-p3', kind: 'internal', width: 4.5, points: [[520, r2(vy(520))], [560, -760], [530, -620], [570, -500], [565, -445]] },
  ];
  const sectors = [];
  const S = (lotCode, use, label, ring) => sectors.push({ id: `${DEV}-${lotCode.toLowerCase()}-${use}-${sectors.length}`, lotId: `${DEV}-${lotCode.toLowerCase()}`, use, label, ring: ringR(ring) });
  // P1 — Campo Alto
  S('P1', 'pasto', 'Pasto', [[-1420, -840], [-300, -830], [-290, -480], [-640, -470], [-1000, -420], [-1400, -380]]);
  S('P1', 'mata', 'Mata', [[-1430, 100], [-1380, -260], [-1100, -240], [-1000, 60], [-1180, 380], [-1400, 300]]);
  S('P1', 'lago', 'Lago (cenário)', ellipse(-600, -330, 140, 82, 0.4));
  S('P1', 'sede', 'Sede', ellipse(-760, -120, 120, 100, 0.2));
  S('P1', 'pomar', 'Pomar', rect(-560, 70, 170, 110));
  S('P1', 'apoio', 'Apoio', rect(-1000, -660, 140, 90));
  S('P1', 'pasto', 'Pasto', [[-950, 160], [-400, 150], [-380, 420], [-820, 450], [-1040, 380]]);
  // P2 — Capão Grande
  S('P2', 'pasto', 'Pasto', [[-80, 190], [1040, 220], [1080, 560], [700, 520], [200, 460], [-90, 520]]);
  S('P2', 'mata', 'Mata', [[760, 760], [1090, 700], [1040, 1090], [640, 1120], [700, 900]]);
  S('P2', 'sede', 'Sede', ellipse(420, 640, 120, 100, 0.1));
  S('P2', 'lago', 'Lago (cenário)', ellipse(700, 380, 66, 44, 0.3));
  S('P2', 'apoio', 'Apoio', rect(130, 820, 140, 90));
  S('P2', 'pasto', 'Pasto', [[-50, 880], [520, 860], [600, 1130], [-40, 1060]]);
  // P3 — Divisa Sul
  S('P3', 'pasto', 'Pasto', [[60, -820], [1030, -820], [1040, -500], [700, -540], [300, -560], [30, -500]]);
  S('P3', 'mata', 'Mata', [[40, -120], [520, -70], [990, -90], [1020, -260], [600, -250], [60, -300]]);
  S('P3', 'sede', 'Sede', ellipse(560, -420, 120, 95, 0));
  S('P3', 'apoio', 'Apoio', rect(820, -380, 140, 90));
  const data = {
    schema: 'terrenos.land/1',
    disclaimer: DISCLAIMER,
    development: development(DEV, 'fazenda-01', 'Fazenda 01 — Grandes áreas', 'Fazenda 01', 'estates', lots, `${DEV}-p1`),
    land: {
      profile: 'rolling',
      extent: { x0: -1600, y0: -1100, x1: 1300, y1: 1300 },
      relief: { amp: 44, wave: 780, vicinalA: -900, vicinalB: 60, vicinalW: 500 },
      roads,
      water: [
        { id: 'lago-campo-alto', kind: 'lake', cx: -600, cy: -330, rx: 120, ry: 64, rot: 0.4 },
        { id: 'lago-capao', kind: 'pond', cx: 700, cy: 380, rx: 52, ry: 32, rot: 0.3 },
      ],
      setbackRule: { front: 20, side: 20, back: 20, source: null, note: 'Afastamentos demonstrativos; reserva legal, APP e uso do solo reais dependem de levantamento e licença.' },
      landmarks: P.map((p) => ({ id: `porteira-${p.code.toLowerCase()}`, label: `Porteira ${p.code}`, x: r2(p.gate[0]), y: r2(p.gate[1]) })),
      town: null,
    },
    lots,
    buildings: [],
    scenarios: [
      scenario('sc-mansao', 'Mansão contemporânea', 'Dois pavimentos, lajes em balanço, piscina e grandes panos de vidro voltados para a paisagem.', 2, 820, 'mansao', lots),
      scenario('sc-casa-sede', 'Casa de fazenda', 'Térrea em L com varanda contínua e telhado cerâmico no ponto alto da propriedade.', 1, 460, 'casa-sede', lots),
      scenario('sc-sede-fazenda', 'Sede organizada como fazenda', 'Casa-sede, galpão de máquinas, curral e pomar em torno de um pátio — organização ilustrativa.', 1, 980, 'sede-fazenda', lots),
    ],
    sectors,
  };
  write('fazenda-01.json', data);
}
