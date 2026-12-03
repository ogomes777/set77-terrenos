import * as THREE from 'three';
import type { Lot, LotStatus, Masterplan } from '@/domain/types';
import { STATUS_COLOR } from '@/domain/lots';
import { densify, polygonGeometry, ribbonGeometry } from './drape';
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
  dispose(): void;
}

/**
 * Todos os lotes publicados em UMA malha (1 draw call) com textura de estado
 * por ID: status com padrão (não só cor), seleção, hover e filtro.
 */
export function buildLotsLayer(plan: Masterplan): LotsLayer {
  const lots = plan.lots.filter((l) => l.publication === 'published' && l.boundary);
  const indexOf = new Map(lots.map((l, i) => [l.id, i]));
  const gate = plan.site.gate;
  const maxD = Math.max(...lots.map((l) => Math.hypot(l.centroid[0] - gate[0], l.centroid[1] - gate[1])));

  const geos: THREE.BufferGeometry[] = [];
  lots.forEach((lot, i) => {
    const g = polygonGeometry(lot.boundary!, 0.09);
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
float rv = smoothstep(vOrder, vOrder + 0.12, uReveal * 1.14);
vec3 col = mix(uLawn, statusCol, rv);
float alpha = mix(0.34, a, rv);
col = mix(col, col * 1.18 + 0.04, hov * 0.8);
float pulse = 0.5 + 0.5 * sin(uTime * 2.2);
col = mix(col, uAmber, sel * (0.5 + 0.12 * pulse));
alpha = mix(alpha, 0.9, sel);
float g = dot(col, vec3(0.299, 0.587, 0.114));
col = mix(col, vec3(g) * 0.9 + 0.08, dim * 0.75);
alpha *= mix(1.0, 0.45, dim);
alpha *= mix(1.0, 1.0 + 0.1 * uEmphasis, rv);
diffuseColor = vec4(col, clamp(alpha, 0.0, 1.0));`,
      );
  };
  mat.customProgramCacheKey = () => 'terrenos-lots-v1';

  const fills = new THREE.Mesh(merged, mat);
  fills.name = 'lot-fills';
  fills.receiveShadow = true;
  fills.renderOrder = 2;

  // Contornos brancos finos (demarcação), 1 draw call.
  const linePos: number[] = [];
  for (const lot of lots) {
    const pts = densify(lot.boundary!, 3, true);
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      linePos.push(ax, heightAt(ax, ay) + 0.16, -ay, bx, heightAt(bx, by) + 0.16, -by);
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
      const outline = new THREE.Mesh(ribbonGeometry(lot.boundary, 0.85, 0.22, { closed: true, step: 2 }), selMat);
      const [cx, cy] = lot.centroid;
      const R = Math.max(lot.frontageM ?? 20, lot.depthM ?? 30) * 0.95;
      const ringPts: [number, number][] = [];
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        ringPts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]);
      }
      const ring = new THREE.Mesh(ribbonGeometry(ringPts, 0.55, 0.24, { closed: true, step: 3 }), ringMat);
      outline.renderOrder = 4;
      ring.renderOrder = 4;
      selGroup.add(outline, ring);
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
