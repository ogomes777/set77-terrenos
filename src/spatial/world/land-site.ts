import * as THREE from 'three';
import type { LandRoad, LandStudy, Vec2 } from '@/domain/types';
import { heightNoPad, landWaterLevel } from '../terrain-height';
import type { MaterialSet } from '../palette';
import { Buckets, box } from './builder';
import { densify, offsetPolyline, polylineLength, pointAlong } from './drape';

// Entorno CONCEITUAL dos terrenos livres: estradas, água, porteiras, cercas e um
// núcleo urbano genérico. Nada aqui representa via, rio, cidade ou acesso real.

const H = heightNoPad;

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

/** Faixa assentada com atributo de borda (0..1) para estradas de terra de borda suave. */
function edgeRibbon(points: Vec2[], width: number, lift: number, step = 4) {
  const pts = densify(points, step);
  const N = pts.length;
  const pos: number[] = [];
  const edge: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < N; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(N - 1, i + 1)];
    let tx = next[0] - prev[0], ty = next[1] - prev[1];
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const [px, py] = pts[i];
    for (const k of [0, 0.5, 1]) {
      const o = (k - 0.5) * width;
      const x = px - ty * o, y = py + tx * o;
      pos.push(x, H(x, y) + lift, -y);
      edge.push(k);
    }
  }
  for (let i = 0; i < N - 1; i++) {
    const a = i * 3, b = (i + 1) * 3;
    // sentido anti-horário visto de cima (normal para +y); o inverso era descartado pelo culling
    idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aEdge', new THREE.Float32BufferAttribute(edge, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function softMaterial(color: string, soft: number, offset = -3) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset * 2 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aEdge;\nvarying float vEdge;\nvarying vec3 vRW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = aEdge;\nvRW = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vEdge;\nvarying vec3 vRW;\nfloat rHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float e = min(vEdge, 1.0 - vEdge);
float n = rHash(floor(vRW.xz * 1.7)) * 0.5 + rHash(floor(vRW.xz * 0.4)) * 0.5;
diffuseColor.a *= smoothstep(0.0, ${soft.toFixed(2)}, e + (n - 0.5) * 0.08);
diffuseColor.rgb *= mix(0.9, 1.06, n);
// trilhas de roda
diffuseColor.rgb *= 1.0 - 0.08 * (1.0 - smoothstep(0.03, 0.09, abs(e - 0.22)));`,
      );
  };
  m.customProgramCacheKey = () => `terrenos-soft-${soft}`;
  return m;
}

export interface LandSiteBuild {
  group: THREE.Group;
  dispose(): void;
}

export function buildLandSite(study: LandStudy, M: MaterialSet): LandSiteBuild {
  const land = study.land;
  const group = new THREE.Group();
  group.name = 'land-site';
  const disposables: { dispose(): void }[] = [];
  const dirt = softMaterial('#A0906F', 0.2);
  const gravel = softMaterial('#B7A487', 0.22, -4);
  const shoulder = softMaterial('#B9B09E', 0.35, -2);
  disposables.push(dirt, gravel, shoulder);
  const paved = new Buckets();
  const paint = new Buckets();

  const ribbonFlat = (points: Vec2[], width: number, lift: number, step = 5) => {
    const g = edgeRibbon(points, width, lift, step);
    g.deleteAttribute('aEdge');
    return g;
  };

  const drawRoad = (r: LandRoad) => {
    const L = polylineLength(r.points);
    const step = Math.min(8, Math.max(3, L / 400));
    if (r.kind === 'highway') {
      const add = (m: THREE.Mesh) => (group.add(m), disposables.push(m.geometry));
      add(new THREE.Mesh(edgeRibbon(r.points, r.width + 10, 0.05, step), shoulder));
      paved.add('asphalt', ribbonFlat(r.points, r.width, 0.12, step));
      paved.add('median', ribbonFlat(r.points, 3.2, 0.16, step));
      for (const o of [-(r.width / 2 - 0.8), r.width / 2 - 0.8, -2.2, 2.2]) paint.add('paint', ribbonFlat(offsetPolyline(r.points, o), 0.22, 0.17, step));
      for (const o of [-(r.width / 4 + 0.8), r.width / 4 + 0.8]) {
        const lane = offsetPolyline(r.points, o);
        const LL = polylineLength(lane);
        for (let s = 0; s < LL - 6; s += 18) {
          const a = pointAlong(lane, s).p, b = pointAlong(lane, s + 6).p;
          paint.add('paint', ribbonFlat([a, b], 0.2, 0.17, 3));
        }
      }
    } else if (r.kind === 'paved') {
      const m = new THREE.Mesh(edgeRibbon(r.points, r.width + 5, 0.05, step), shoulder);
      group.add(m);
      disposables.push(m.geometry);
      paved.add('asphalt', ribbonFlat(r.points, r.width, 0.12, step));
      for (const o of [-(r.width / 2 - 0.5), r.width / 2 - 0.5]) paint.add('paint', ribbonFlat(offsetPolyline(r.points, o), 0.16, 0.16, step));
    } else {
      const m = new THREE.Mesh(edgeRibbon(r.points, r.width + 1.6, r.kind === 'internal' ? 0.1 : 0.08, step), r.kind === 'internal' ? gravel : dirt);
      m.renderOrder = 1;
      group.add(m);
      disposables.push(m.geometry);
    }
  };
  land.roads.forEach(drawRoad);

  // água: espelho plano no nível do estudo
  land.water.forEach((w, i) => {
    const g = new THREE.CircleGeometry(1, 56);
    g.scale(w.rx * 1.02, w.ry * 1.02, 1);
    g.rotateX(-Math.PI / 2);
    g.rotateY(w.rot);
    g.translate(w.cx, landWaterLevel(i), -w.cy);
    const m = new THREE.Mesh(g, M.water);
    m.name = `water:${w.id}`;
    m.receiveShadow = true;
    group.add(m);
    disposables.push(g);
  });

  const B = new Buckets();
  const roadDirAt = (x: number, y: number): Vec2 => {
    let best = Infinity;
    let dir: Vec2 = [1, 0];
    for (const r of land.roads) {
      for (let i = 0; i < r.points.length - 1; i++) {
        const [ax, ay] = r.points[i];
        const [bx, by] = r.points[i + 1];
        const mx = (ax + bx) / 2, my = (ay + by) / 2;
        const d = Math.hypot(x - mx, y - my);
        if (d < best) {
          best = d;
          const l = Math.hypot(bx - ax, by - ay) || 1;
          dir = [(bx - ax) / l, (by - ay) / l];
        }
      }
    }
    return dir;
  };

  // portão / porteiras nos pontos de referência
  for (const lm of land.landmarks) {
    if (lm.id === 'trevo') continue;
    const [dx, dy] = roadDirAt(lm.x, lm.y);
    const nx = -dy, ny = dx; // atravessa a estrada
    const rot = Math.atan2(ny, nx); // rotateY(φ) leva x local a (cos φ, 0, −sin φ) = (nx, 0, −ny)
    const g0 = H(lm.x, lm.y);
    const half = lm.id === 'portao' ? 4.2 : 3.6;
    const piece = (geo: THREE.BufferGeometry, mat: string) => {
      geo.rotateY(rot);
      geo.translate(lm.x, g0, -lm.y);
      B.add(mat, geo);
    };
    if (lm.id === 'portao') {
      for (const s of [-1, 1]) piece(new THREE.BoxGeometry(1.1, 2.8, 1.1).translate(s * half, 1.4, 0), 'stone');
      piece(new THREE.BoxGeometry(half * 2 + 1.4, 0.3, 0.4).translate(0, 3.1, 0), 'timber');
      for (const s of [-1, 1]) for (const y of [0.5, 1.0, 1.5]) piece(new THREE.BoxGeometry(half - 0.7, 0.1, 0.08).translate(s * (half / 2 + 0.15), y, 0.2), 'timber');
    } else {
      for (const s of [-1, 1]) piece(new THREE.BoxGeometry(0.3, 2.0, 0.3).translate(s * half, 1.0, 0), 'timber');
      for (const y of [0.35, 0.7, 1.05, 1.4]) piece(new THREE.BoxGeometry(half * 2 - 0.4, 0.09, 0.07).translate(0, y, 0), 'fence');
      piece(new THREE.BoxGeometry(0.09, 1.2, 0.07).translate(0, 0.9, 0), 'fence');
    }
  }

  // cercas de divisa (grandes áreas): mourões instanciados + três fios
  let posts: THREE.InstancedMesh | null = null;
  let wires: THREE.LineSegments | null = null;
  if (land.profile === 'rolling') {
    const ps: THREE.Vector3[] = [];
    const wp: number[] = [];
    for (const lot of study.lots) {
      if (!lot.boundary) continue;
      const pts = densify(lot.boundary, 12, true);
      for (let i = 0; i < pts.length; i++) {
        const [x, y] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        if (study.land.landmarks.some((l) => Math.hypot(l.x - x, l.y - y) < 7)) continue;
        const h = H(x, y), h2 = H(x2, y2);
        ps.push(new THREE.Vector3(x, h, -y));
        for (const k of [0.55, 0.95, 1.35]) wp.push(x, h + k, -y, x2, h2 + k, -y2);
      }
    }
    const pg = new THREE.BoxGeometry(0.14, 1.6, 0.14).translate(0, 0.8, 0);
    posts = new THREE.InstancedMesh(pg, M.fence, ps.length);
    const m4 = new THREE.Matrix4();
    ps.forEach((p, i) => posts!.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)));
    posts.name = 'fence-posts';
    posts.computeBoundingSphere();
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
    const wm = new THREE.LineBasicMaterial({ color: '#4A4740', transparent: true, opacity: 0.55 });
    wires = new THREE.LineSegments(wg, wm);
    wires.name = 'fence-wires';
    group.add(posts, wires);
    disposables.push(pg, wg, wm);
  }

  // núcleo urbano genérico e galpões de contexto (industrial) — leitura de escala, sem nome
  let town: THREE.InstancedMesh | null = null;
  let roofs: THREE.InstancedMesh | null = null;
  if (land.town) {
    const r = rng(77);
    const { cx, cy, r: R } = land.town;
    const blocks: { x: number; y: number; w: number; d: number; h: number; rot: number; tint: number }[] = [];
    const grid = 34;
    const rot0 = 0.18;
    for (let i = -Math.ceil(R / grid); i <= Math.ceil(R / grid); i++) {
      for (let j = -Math.ceil(R / grid); j <= Math.ceil(R / grid); j++) {
        const lx = i * grid, ly = j * grid;
        const x = cx + lx * Math.cos(rot0) - ly * Math.sin(rot0);
        const y = cy + lx * Math.sin(rot0) + ly * Math.cos(rot0);
        const d = Math.hypot(x - cx, y - cy) / R;
        if (d > 1 || r() < d * 0.55) continue;
        const n = d < 0.25 && r() < 0.15 ? 1 : 2 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) {
          const ox = (r() - 0.5) * grid * 0.55, oy = (r() - 0.5) * grid * 0.55;
          const tall = d < 0.22 && r() < 0.25;
          blocks.push({ x: x + ox, y: y + oy, w: 8 + r() * 8, d: 8 + r() * 10, h: tall ? 14 + r() * 26 : 4 + r() * 4, rot: rot0, tint: r() });
        }
      }
    }
    const bg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const rg = new THREE.ConeGeometry(0.75, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0);
    const bm = new THREE.MeshStandardMaterial({ roughness: 0.9 });
    town = new THREE.InstancedMesh(bg, bm, blocks.length);
    roofs = new THREE.InstancedMesh(rg, M.tile, blocks.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const c = new THREE.Color();
    const A = new THREE.Color('#E7E1D4'), Bc = new THREE.Color('#CDBFA8');
    let nr = 0;
    blocks.forEach((b, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.rot);
      const g = H(b.x, b.y);
      m4.compose(new THREE.Vector3(b.x, g - 0.3, -b.y), q, new THREE.Vector3(b.w, b.h, b.d));
      town!.setMatrixAt(i, m4);
      town!.setColorAt(i, c.copy(A).lerp(Bc, b.tint));
      if (b.h < 10) {
        m4.compose(new THREE.Vector3(b.x, g - 0.3 + b.h, -b.y), q, new THREE.Vector3(b.w * 1.05, 2.4, b.d * 1.05));
        roofs!.setMatrixAt(nr++, m4);
      }
    });
    roofs.count = nr;
    town.name = 'town';
    roofs.name = 'town-roofs';
    town.computeBoundingSphere();
    roofs.computeBoundingSphere();
    group.add(town, roofs);
    disposables.push(bg, rg, bm);
    // galpões genéricos de outras empresas ao longo da rodovia (contexto, sem marca)
    const ctx: [number, number, number, number, number][] = [
      [-760, -250, 120, 70, 11],
      [-640, 60, 90, 60, 10],
      [980, -260, 140, 80, 12],
      [1150, 120, 100, 70, 10],
      [-1100, -330, 160, 60, 12],
    ];
    for (const [x, y, w, d, h] of ctx) {
      const g = H(x, y) - 0.2;
      B.add('cladding', box(w, h, d, x, g + h / 2, -y));
      B.add('metalRoof', box(w + 1, 0.6, d + 1, x, g + h + 0.3, -y));
      B.add('yard', box(w + 20, 0.2, 30, x, g + 0.1, -(y - d / 2 - 15)));
    }
  }

  const pavedGroup = paved.build(M as unknown as Record<string, THREE.Material>, { name: 'roads-paved', receive: true });
  const paintGroup = paint.build(M as unknown as Record<string, THREE.Material>, { name: 'roads-paint', receive: true });
  const misc = B.build(M as unknown as Record<string, THREE.Material>, { name: 'land-misc', cast: true });
  group.add(pavedGroup, paintGroup, misc);

  return {
    group,
    dispose() {
      for (const g of [pavedGroup, paintGroup, misc]) g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      disposables.forEach((d) => d.dispose());
    },
  };
}
