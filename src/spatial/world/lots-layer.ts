import * as THREE from 'three';
import type { Lot, LotStatus, Vec2 } from '@/domain/types';
import { STATUS_COLOR } from '@/domain/lots';
import { densify, drapedPolygonGeometry, polygonGeometry, ribbonGeometry } from './drape';
import { heightAt } from '../terrain-height';

const STATUS_INDEX: Record<LotStatus, number> = { available: 0, held: 1, reserved: 2, sold: 3, unavailable: 4, unknown: 5 };

export interface LotsLayer {
  group: THREE.Group;
  fills: THREE.Mesh;
  /** índice interno → lote (mesma ordem do estado na GPU). */
  lots: Lot[];
  indexOf: Map<string, number>;
  setState(opts: { selectedId: string | null; hoveredId: string | null; visibleIds: Set<string> | null; statuses?: Record<string, LotStatus> }): void;
  setReveal(v: number): void;
  setEmphasis(v: number): void;
  setTime(t: number): void;
  lotIdFromFace(faceIndex: number): string | null;
  setSelectionOutline(lot: Lot | null): void;
  /** Crescimento do preenchimento do selecionado a partir do centro (0..1). */
  setGrow(g: number): void;
  /** Opacidade do preenchimento do selecionado (some sob a implantação). */
  setSelectedFill(a: number): void;
  dispose(): void;
}

export interface LotsLayerOptions {
  /** Ponto de referência da revelação (portaria, rodovia…): lotes mais próximos aparecem antes. */
  origin: Vec2;
  /** Subdivisão interna (m) para terrenos grandes em relevo; ausente = só vértices do polígono. */
  cell?: number;
  align?: Vec2;
  fillLift?: number;
  outlineLift?: number;
  outlineWidth?: number;
  /** Estudo sem estoque: preenchimento neutro em vez de cor de situação. */
  concept?: boolean;
}

/**
 * Todos os lotes publicados em UMA malha (1 draw call) com textura de estado
 * por ID: status com padrão (não só cor), seleção, hover e filtro.
 */
export function buildLotsLayer(allLots: Lot[], opts: LotsLayerOptions): LotsLayer {
  const lots = allLots.filter((l) => l.publication === 'published' && l.boundary);
  const indexOf = new Map(lots.map((l, i) => [l.id, i]));
  const gate = opts.origin;
  const maxD = Math.max(1, ...lots.map((l) => Math.hypot(l.centroid[0] - gate[0], l.centroid[1] - gate[1])));
  const fillLift = opts.fillLift ?? 0.09;
  const outlineLift = opts.outlineLift ?? 0.16;
  const outlineWidth = opts.outlineWidth ?? 0.85;

  const geos: THREE.BufferGeometry[] = [];
  lots.forEach((lot, i) => {
    const g = opts.cell ? drapedPolygonGeometry(lot.boundary!, fillLift, opts.cell, opts.align) : polygonGeometry(lot.boundary!, fillLift);
    const n = g.getAttribute('position').count;
    const order = Math.hypot(lot.centroid[0] - gate[0], lot.centroid[1] - gate[1]) / maxD;
    g.setAttribute('aLot', new THREE.Float32BufferAttribute(new Array(n).fill(i), 1));
    g.setAttribute('aOrder', new THREE.Float32BufferAttribute(new Array(n).fill(order), 1));
    geos.push(g);
  });
  const merged = mergeIndexed(geos);

  const N = lots.length;
  const stateData = new Uint8Array(N * 4);
  const stateTex = new THREE.DataTexture(stateData, N, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  stateTex.magFilter = THREE.NearestFilter;
  stateTex.minFilter = THREE.NearestFilter;
  stateTex.needsUpdate = true;

  const uniforms = {
    uState: { value: stateTex },
    uReveal: { value: 0 },
    uEmphasis: { value: 0 },
    uTime: { value: 0 },
    uStatusColor: {
      value: (['available', 'held', 'reserved', 'sold', 'unavailable', 'unknown'] as LotStatus[]).map((s) => new THREE.Color(STATUS_COLOR[s])),
    },
    uLawn: { value: new THREE.Color('#A7B184') },
    uAmber: { value: new THREE.Color('#D9A55B') },
    uConcept: { value: opts.concept ? 1 : 0 },
    uPaper: { value: new THREE.Color('#F4ECDD') },
    uGrowC: { value: new THREE.Vector2() },
    uGrowR: { value: 1e6 },
    uGrowEdge: { value: 8 },
    uSelFill: { value: 1 },
  };

  const mat = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aLot;\nattribute float aOrder;\nvarying float vLot;\nvarying float vOrder;\nvarying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLot = aLot;\nvOrder = aOrder;\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform sampler2D uState; uniform float uReveal; uniform float uEmphasis; uniform float uTime;
uniform vec3 uStatusColor[6]; uniform vec3 uLawn; uniform vec3 uAmber;
uniform float uConcept; uniform vec3 uPaper; uniform vec2 uGrowC; uniform float uGrowR; uniform float uGrowEdge; uniform float uSelFill;
varying float vLot; varying float vOrder; varying vec3 vWPos;
float stripe(float v, float period, float width) { float f = fract(v / period); return step(f, width); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
vec4 st = texelFetch(uState, ivec2(int(vLot + 0.5), 0), 0);
int s = int(st.r * 255.0 + 0.5);
float sel = st.g; float hov = st.b; float dim = st.a;
vec3 base = uStatusColor[s];
float diag = vWPos.x + vWPos.z;
float anti = vWPos.x - vWPos.z;
float pat = 0.0;
if (s == 1) pat = step(length(fract(vWPos.xz / 2.0) - 0.5), 0.18);
else if (s == 2) pat = stripe(diag, 3.2, 0.32);
else if (s == 3) pat = stripe(diag, 1.6, 0.5);
else if (s == 4) pat = max(stripe(diag, 2.6, 0.22), stripe(anti, 2.6, 0.22));
vec3 statusCol = mix(base, base * 0.62, pat);
float a = 0.78;
if (s == 5) { statusCol = mix(uLawn, vec3(0.92), 0.25); a = 0.35; }
if (uConcept > 0.5) { statusCol = uPaper; a = 0.26; }
float rv = smoothstep(vOrder, vOrder + 0.12, uReveal * 1.14);
vec3 col = mix(uLawn, statusCol, rv);
float alpha = mix(uConcept > 0.5 ? 0.0 : 0.34, a, rv);
col = mix(col, col * 1.18 + 0.04, hov * 0.8);
alpha = mix(alpha, max(alpha, 0.42), hov * uConcept);
float pulse = 0.5 + 0.5 * sin(uTime * 2.2);
// selecionado: o âmbar cresce do centro do polígono (V02) com uma frente mais clara
float gd = distance(vWPos.xz, uGrowC);
float grown = sel * (1.0 - smoothstep(uGrowR - uGrowEdge, uGrowR, gd));
float front = sel * (1.0 - smoothstep(0.0, uGrowEdge, abs(gd - uGrowR))) * step(uGrowR, 5e5);
col = mix(col, uAmber, grown * (0.5 + 0.12 * pulse));
col = mix(col, vec3(1.0, 0.93, 0.78), front * 0.6);
alpha = mix(alpha, mix(0.9, 0.55, uConcept), grown);
alpha = max(alpha, front * 0.7);
alpha *= mix(1.0, uSelFill, sel);
float g = dot(col, vec3(0.299, 0.587, 0.114));
col = mix(col, vec3(g) * 0.9 + 0.08, dim * 0.75);
alpha *= mix(1.0, 0.45, dim);
alpha *= mix(1.0, 1.0 + 0.1 * uEmphasis, rv);
diffuseColor = vec4(col, clamp(alpha, 0.0, 1.0));`,
      );
  };
  mat.customProgramCacheKey = () => 'terrenos-lots-v2';

  const fills = new THREE.Mesh(merged, mat);
  fills.name = 'lot-fills';
  fills.receiveShadow = true;
  fills.renderOrder = 2;

  // Contornos brancos finos (demarcação), 1 draw call.
  const linePos: number[] = [];
  for (const lot of lots) {
    const pts = densify(lot.boundary!, opts.cell ? Math.max(3, opts.cell * 0.5) : 3, true);
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      linePos.push(ax, heightAt(ax, ay) + outlineLift, -ay, bx, heightAt(bx, by) + outlineLift, -by);
    }
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
  const outlineMat = new THREE.LineBasicMaterial({ color: '#F6F3EC', transparent: true, opacity: 0.8, depthWrite: false });
  const outlines = new THREE.LineSegments(lg, outlineMat);
  outlines.name = 'lot-outlines';
  outlines.renderOrder = 3;

  // Destaque do lote selecionado: contorno âmbar espesso + anel sutil.
  const selMat = new THREE.MeshBasicMaterial({ color: '#E0A85A', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const ringMat = new THREE.MeshBasicMaterial({ color: '#E0A85A', transparent: true, opacity: 0.38, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const selGroup = new THREE.Group();
  selGroup.name = 'selection';
  selGroup.renderOrder = 4;

  const group = new THREE.Group();
  group.name = 'lots';
  group.add(fills, outlines, selGroup);

  let lastStatuses: Record<string, LotStatus> | undefined;
  let growMax = 60;

  return {
    group,
    fills,
    lots,
    indexOf,
    setState({ selectedId, hoveredId, visibleIds, statuses }) {
      if (statuses) lastStatuses = statuses;
      for (let i = 0; i < N; i++) {
        const l = lots[i];
        const status = lastStatuses?.[l.id] ?? l.status;
        stateData[i * 4] = STATUS_INDEX[status];
        stateData[i * 4 + 1] = l.id === selectedId ? 255 : 0;
        stateData[i * 4 + 2] = l.id === hoveredId ? 255 : 0;
        stateData[i * 4 + 3] = visibleIds && !visibleIds.has(l.id) ? 255 : 0;
      }
      stateTex.needsUpdate = true;
    },
    setReveal(v) {
      uniforms.uReveal.value = v;
    },
    setEmphasis(v) {
      uniforms.uEmphasis.value = v;
    },
    setTime(t) {
      uniforms.uTime.value = t;
    },
    setGrow(g) {
      uniforms.uGrowR.value = g >= 0.999 ? 1e6 : Math.max(0.01, g) * growMax * 1.15;
    },
    setSelectedFill(a) {
      uniforms.uSelFill.value = a;
    },
    lotIdFromFace(faceIndex) {
      const idx = merged.index!.getX(faceIndex * 3);
      const li = Math.round((merged.getAttribute('aLot') as THREE.BufferAttribute).getX(idx));
      return lots[li]?.id ?? null;
    },
    setSelectionOutline(lot) {
      for (const c of [...selGroup.children]) {
        selGroup.remove(c);
        (c as THREE.Mesh).geometry.dispose();
      }
      if (!lot?.boundary) return;
      const step = opts.cell ? Math.max(2, opts.cell * 0.5) : 2;
      const outline = new THREE.Mesh(ribbonGeometry(lot.boundary, outlineWidth, outlineLift + 0.06, { closed: true, step }), selMat);
      const [cx, cy] = lot.centroid;
      let rMax = 0;
      for (const [x, y] of lot.boundary) rMax = Math.max(rMax, Math.hypot(x - cx, y - cy));
      const R = opts.concept ? rMax * 1.12 : Math.max(lot.frontageM ?? 20, lot.depthM ?? 30) * 0.95;
      growMax = rMax;
      uniforms.uGrowC.value.set(cx, -cy);
      uniforms.uGrowEdge.value = Math.max(2.5, rMax * 0.12);
      outline.renderOrder = 4;
      selGroup.add(outline);
      // anel de seleção só no condomínio (lotes pequenos e regulares). Em terrenos livres e
      // propriedades grandes um círculo não tem relação com a divisa: basta o contorno.
      if (!opts.concept) {
        const ringPts: [number, number][] = [];
        for (let i = 0; i < 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          ringPts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
        }
        const ring = new THREE.Mesh(ribbonGeometry(ringPts, outlineWidth * 0.65, outlineLift + 0.08, { closed: true, step: Math.max(3, R / 20) }), ringMat);
        ring.renderOrder = 4;
        selGroup.add(ring);
      }
    },
    dispose() {
      merged.dispose();
      lg.dispose();
      mat.dispose();
      outlineMat.dispose();
      selMat.dispose();
      ringMat.dispose();
      stateTex.dispose();
      for (const c of selGroup.children) (c as THREE.Mesh).geometry.dispose();
    },
  };
}

/** Une geometrias indexadas com os mesmos atributos (sem depender de addons). */
export function mergeIndexed(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const names = Object.keys(geos[0].attributes);
  const out = new THREE.BufferGeometry();
  const total = geos.reduce((s, g) => s + g.getAttribute('position').count, 0);
  for (const name of names) {
    const item = geos[0].getAttribute(name).itemSize;
    const arr = new Float32Array(total * item);
    let off = 0;
    for (const g of geos) {
      const a = g.getAttribute(name) as THREE.BufferAttribute;
      arr.set(a.array as Float32Array, off);
      off += a.count * item;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, item));
  }
  const idxTotal = geos.reduce((s, g) => s + (g.index ? g.index.count : 0), 0);
  const idx = new Uint32Array(idxTotal);
  let io = 0;
  let vo = 0;
  for (const g of geos) {
    const ia = g.index!;
    for (let i = 0; i < ia.count; i++) idx[io++] = ia.getX(i) + vo;
    vo += g.getAttribute('position').count;
  }
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
