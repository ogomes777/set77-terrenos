import * as THREE from 'three';
import type { Sector, SectorUse, Vec2 } from '@/domain/types';
import { bbox, pointInPolygon } from '@/domain/geometry';
import { heightAt, heightNoPad } from '../terrain-height';
import { densify, drapedPolygonGeometry, pointAlong, polylineLength } from './drape';
import { mergeIndexed } from './lots-layer';

// Camadas de leitura ligadas às cenas: rota que se desenha (acesso), perímetro
// percorrido (limites), curvas de nível (relevo), nome no chão (V02), setores
// (grandes áreas) e fluxo de veículos (circulação). Todas ilustrativas.

export interface Overlay {
  object: THREE.Object3D;
  dispose(): void;
}

/** Linha tracejada âmbar assentada no relevo, com progresso de desenho 0..1. */
export function routeRibbon(points: Vec2[], o: { width: number; lift: number; dash?: number; color?: string; closed?: boolean; noPad?: boolean }) {
  const pts = densify(o.closed ? [...points, points[0]] : points, Math.max(1.5, o.width * 1.2));
  const N = pts.length;
  const total = Math.max(1, polylineLength(pts));
  const pos: number[] = [];
  const at: number[] = [];
  const as: number[] = [];
  const ae: number[] = [];
  const idx: number[] = [];
  const hf = o.noPad ? heightNoPad : heightAt;
  let acc = 0;
  for (let i = 0; i < N; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(N - 1, i + 1)];
    let tx = next[0] - prev[0], ty = next[1] - prev[1];
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    if (i > 0) acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    for (const k of [0, 1]) {
      const off = (k - 0.5) * o.width;
      const x = pts[i][0] - ty * off, y = pts[i][1] + tx * off;
      pos.push(x, hf(x, y) + o.lift, -y);
      at.push(acc / total);
      as.push(acc);
      ae.push(k);
    }
  }
  for (let i = 0; i < N - 1; i++) {
    const a = i * 2, b = (i + 1) * 2;
    idx.push(a, b, a + 1, a + 1, b, b + 1); // normal para cima (visível de cima)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aT', new THREE.Float32BufferAttribute(at, 1));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(as, 1));
  g.setAttribute('aE', new THREE.Float32BufferAttribute(ae, 1));
  g.setIndex(idx);
  const uniforms = { uDraw: { value: 0 }, uOpacity: { value: 0 }, uDash: { value: o.dash ?? 0 }, uTime: { value: 0 } };
  const mat = new THREE.MeshBasicMaterial({ color: o.color ?? '#F0B060', transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aT; attribute float aS; attribute float aE; varying float vT; varying float vS; varying float vE;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = aT; vS = aS; vE = aE;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uDraw; uniform float uOpacity; uniform float uDash; uniform float uTime; varying float vT; varying float vS; varying float vE;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
if (vT > uDraw) discard;
float a = smoothstep(0.0, 0.25, vE) * smoothstep(1.0, 0.75, vE);
if (uDash > 0.0) a *= step(fract((vS - uTime * uDash * 0.6) / uDash), 0.62);
float head = 1.0 - smoothstep(0.0, 0.025, uDraw - vT);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.95, 0.85), head * 0.8);
diffuseColor.a *= a * uOpacity;`,
      );
  };
  mat.customProgramCacheKey = () => 'terrenos-route-v1';
  const mesh = new THREE.Mesh(g, mat);
  mesh.renderOrder = 7;
  mesh.frustumCulled = false;
  return {
    object: mesh,
    length: total,
    set(draw: number, opacity: number, time = 0) {
      uniforms.uDraw.value = draw;
      uniforms.uOpacity.value = opacity;
      uniforms.uTime.value = time;
      mesh.visible = opacity > 0.002 && draw > 0.0005;
    },
    dispose() {
      g.dispose();
      mat.dispose();
    },
  };
}

/** Curvas de nível do relevo conceitual dentro do terreno (marching squares). */
export function contourLines(ring: Vec2[], interval: number, step: number) {
  const b = bbox(ring);
  const nx = Math.ceil((b.x1 - b.x0) / step), ny = Math.ceil((b.y1 - b.y0) / step);
  const hs: number[] = [];
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const h = heightNoPad(b.x0 + i * step, b.y0 + j * step);
    hs.push(h);
    lo = Math.min(lo, h);
    hi = Math.max(hi, h);
  }
  const H = (i: number, j: number) => hs[j * (nx + 1) + i];
  const pos: number[] = [];
  const major: number[] = [];
  const P = (x: number, y: number) => [x, heightNoPad(x, y) + 0.35, -y];
  for (let lv = Math.ceil(lo / interval) * interval; lv <= hi; lv += interval) {
    const isMajor = Math.abs(Math.round(lv / (interval * 5)) * interval * 5 - lv) < 1e-6 ? 1 : 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x0 = b.x0 + i * step, y0 = b.y0 + j * step;
      const c = [H(i, j), H(i + 1, j), H(i + 1, j + 1), H(i, j + 1)];
      const corners: Vec2[] = [[x0, y0], [x0 + step, y0], [x0 + step, y0 + step], [x0, y0 + step]];
      const cross: Vec2[] = [];
      for (let k = 0; k < 4; k++) {
        const a = c[k], d = c[(k + 1) % 4];
        if ((a < lv) !== (d < lv)) {
          const t = (lv - a) / (d - a);
          const [ax, ay] = corners[k], [bx, by] = corners[(k + 1) % 4];
          cross.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
        }
      }
      for (let k = 0; k + 1 < cross.length; k += 2) {
        const [ax, ay] = cross[k], [bx, by] = cross[k + 1];
        if (!pointInPolygon([(ax + bx) / 2, (ay + by) / 2], ring)) continue;
        pos.push(...P(ax, ay), ...P(bx, by));
        major.push(isMajor, isMajor);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aMajor', new THREE.Float32BufferAttribute(major, 1));
  const uniforms = { uOpacity: { value: 0 } };
  const mat = new THREE.LineBasicMaterial({ color: '#FFF4E2', transparent: true, depthWrite: false, toneMapped: false });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMajor; varying float vMajor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMajor = aMajor;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uOpacity; varying float vMajor;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.69, 0.38), vMajor * 0.7);\ndiffuseColor.a *= uOpacity * mix(0.55, 1.0, vMajor);');
  };
  mat.customProgramCacheKey = () => 'terrenos-contour-v1';
  const lines = new THREE.LineSegments(g, mat);
  lines.renderOrder = 6;
  lines.frustumCulled = false;
  return {
    object: lines,
    range: [lo, hi] as [number, number],
    set(opacity: number) {
      uniforms.uOpacity.value = opacity;
      lines.visible = opacity > 0.002;
    },
    dispose() {
      g.dispose();
      mat.dispose();
    },
  };
}

/** Nome e área impressos no chão, assentados no relevo (V02). */
export function groundLabel(title: string, sub: string, x: number, y: number, width: number, rot: number) {
  const W = 1024, Hc = 256;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = Hc;
  const g = cv.getContext('2d')!;
  g.clearRect(0, 0, W, Hc);
  g.fillStyle = 'rgba(255,248,236,0.96)';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  // o corpo diminui até caber: nomes longos (“A2 · Frente Central”) eram cortados na borda da textura
  const fit = (text: string, weight: number, max: number, min: number) => {
    let size = max;
    g.font = `${weight} ${size}px "Helvetica Neue", Arial, sans-serif`;
    while (size > min && g.measureText(text).width > W * 0.94) {
      size -= 4;
      g.font = `${weight} ${size}px "Helvetica Neue", Arial, sans-serif`;
    }
  };
  fit(title, 600, 120, 48);
  g.fillText(title, W / 2, Hc * 0.4);
  fit(sub, 500, 62, 32);
  g.fillStyle = 'rgba(255,236,206,0.9)';
  g.fillText(sub, W / 2, Hc * 0.82);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const height = (width * Hc) / W;
  const sx = 16, sy = 4;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const c = Math.cos(rot), s = Math.sin(rot);
  for (let j = 0; j <= sy; j++) for (let i = 0; i <= sx; i++) {
    const lx = (i / sx - 0.5) * width, ly = (j / sy - 0.5) * height;
    const px = x + lx * c - ly * s, py = y + lx * s + ly * c;
    pos.push(px, heightAt(px, py) + Math.max(0.4, width * 0.006), -py);
    uv.push(i / sx, j / sy);
  }
  for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
    const a = j * (sx + 1) + i, b = a + 1, d = a + sx + 1, e = d + 1;
    idx.push(a, b, d, b, e, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 8;
  mesh.frustumCulled = false;
  return {
    object: mesh,
    set(opacity: number) {
      mat.opacity = opacity;
      mesh.visible = opacity > 0.002;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      tex.dispose();
    },
  };
}

export const SECTOR_COLOR: Record<SectorUse, string> = {
  sede: '#E9C891',
  pasto: '#C9CF8E',
  mata: '#5F7A55',
  lago: '#7FB2B8',
  apoio: '#C2A68A',
  pomar: '#D7B36A',
  patio: '#CDB497',
  reserva: '#4F6B4A',
};
const USE_INDEX: SectorUse[] = ['sede', 'pasto', 'mata', 'lago', 'apoio', 'pomar', 'patio', 'reserva'];

/** Setorização ilustrativa no chão (grandes áreas): uma malha, cor por uso, ênfase na propriedade em foco. */
export function sectorsLayer(sectors: Sector[], lotIndex: Map<string, number>, cell: number, align: Vec2) {
  const geos: THREE.BufferGeometry[] = [];
  const outline: number[] = [];
  for (const s of sectors) {
    const g = drapedPolygonGeometry(s.ring, 1.2, cell, align);
    const n = g.getAttribute('position').count;
    if (!n) continue;
    g.setAttribute('aUse', new THREE.Float32BufferAttribute(new Array(n).fill(USE_INDEX.indexOf(s.use)), 1));
    g.setAttribute('aLot', new THREE.Float32BufferAttribute(new Array(n).fill(lotIndex.get(s.lotId) ?? -1), 1));
    geos.push(g);
    const pts = densify(s.ring, 8, true);
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      outline.push(ax, heightAt(ax, ay) + 1.5, -ay, bx, heightAt(bx, by) + 1.5, -by);
    }
  }
  const merged = mergeIndexed(geos);
  geos.forEach((g) => g.dispose());
  const uniforms = {
    uReveal: { value: 0 },
    uFocus: { value: -1 },
    uColors: { value: USE_INDEX.map((u) => new THREE.Color(SECTOR_COLOR[u])) },
  };
  const mat = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aUse; attribute float aLot; varying float vUse; varying float vLotS;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUse = aUse; vLotS = aLot;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uReveal; uniform float uFocus; uniform vec3 uColors[8]; varying float vUse; varying float vLotS;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
vec3 c = uColors[int(vUse + 0.5)];
float focus = uFocus < -0.5 ? 1.0 : (abs(vLotS - uFocus) < 0.5 ? 1.0 : 0.35);
diffuseColor = vec4(c, 0.5 * uReveal * focus);`,
      );
  };
  mat.customProgramCacheKey = () => 'terrenos-sectors-v1';
  const mesh = new THREE.Mesh(merged, mat);
  mesh.renderOrder = 3;
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(outline, 3));
  const lm = new THREE.LineBasicMaterial({ color: '#FBF5EA', transparent: true, opacity: 0, depthWrite: false });
  const lines = new THREE.LineSegments(lg, lm);
  lines.renderOrder = 4;
  const group = new THREE.Group();
  group.name = 'sectors';
  group.add(mesh, lines);
  return {
    object: group,
    set(reveal: number, focusIndex: number) {
      uniforms.uReveal.value = reveal;
      uniforms.uFocus.value = focusIndex;
      lm.opacity = 0.55 * reveal;
      group.visible = reveal > 0.002;
    },
    dispose() {
      merged.dispose();
      mat.dispose();
      lg.dispose();
      lm.dispose();
    },
  };
}

/** Veículos ilustrativos percorrendo trajetos (circulação). Um draw call por tipo. */
export function traffic(paths: { pts: Vec2[]; speed: number; count: number; kind: 'truck' | 'car' }[], mats: { truck: THREE.Material; car: THREE.Material }) {
  const truckGeo = new THREE.BoxGeometry(2.6, 3.6, 16).translate(0, 1.9, 0);
  const carGeo = new THREE.BoxGeometry(1.9, 1.5, 4.4).translate(0, 0.8, 0);
  const items: { path: Vec2[]; L: number; speed: number; offset: number; kind: 'truck' | 'car' }[] = [];
  for (const p of paths) {
    const L = polylineLength(p.pts);
    for (let i = 0; i < p.count; i++) items.push({ path: p.pts, L, speed: p.speed, offset: (i / p.count) * L, kind: p.kind });
  }
  const trucks = items.filter((i) => i.kind === 'truck');
  const cars = items.filter((i) => i.kind === 'car');
  const tm = new THREE.InstancedMesh(truckGeo, mats.truck, Math.max(1, trucks.length));
  const cm = new THREE.InstancedMesh(carGeo, mats.car, Math.max(1, cars.length));
  tm.count = trucks.length;
  cm.count = cars.length;
  tm.castShadow = cm.castShadow = true;
  tm.frustumCulled = cm.frustumCulled = false;
  const group = new THREE.Group();
  group.name = 'traffic';
  group.add(tm, cm);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  const place = (list: typeof items, mesh: THREE.InstancedMesh, t: number) => {
    list.forEach((it, i) => {
      const s = (it.offset + t * it.speed) % it.L;
      const { p, dir } = pointAlong(it.path, s);
      q.setFromAxisAngle(up, Math.atan2(dir[0], -dir[1]));
      m4.compose(new THREE.Vector3(p[0], heightNoPad(p[0], p[1]) + 0.1, -p[1]), q, one);
      mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  return {
    object: group,
    update(t: number) {
      place(trucks, tm, t);
      place(cars, cm, t);
    },
    setVisible(v: boolean) {
      group.visible = v;
    },
    dispose() {
      truckGeo.dispose();
      carGeo.dispose();
    },
  };
}
