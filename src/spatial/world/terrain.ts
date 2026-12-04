import * as THREE from 'three';
import { fbm, heightAt, noise2, smoothstep } from '../terrain-height';

/** Mata/vegetação densa (0..1): mesma função para cor do relevo e árvores instanciadas. */
export function forestDensity(x: number, y: number): number {
  const n = fbm(x / 260 + 11.3, y / 260 - 5.1, 4) * 0.5 + 0.5;
  const r = Math.hypot(x * 0.92, (y - 35) * 1.05);
  const ring = smoothstep(300, 420, r); // fora do condomínio
  return Math.min(1, Math.max(0, (n - 0.42) * 2.4)) * ring;
}

export function insideSite(x: number, y: number, pad = 0): boolean {
  const hx = 305 + pad, hy = 250 + pad, cy = 35, rr = 60;
  const dx = Math.abs(x) - (hx - rr);
  const dy = Math.abs(y - cy) - (hy - rr);
  if (dx <= 0 || dy <= 0) return Math.abs(x) <= hx && Math.abs(y - cy) <= hy;
  return dx * dx + dy * dy <= rr * rr;
}

const cLawn = new THREE.Color('#828F60');
const cLawn2 = new THREE.Color('#939A6B');
const cPasture = new THREE.Color('#9A9A6E');
const cDry = new THREE.Color('#ADA27A');
const cForest = new THREE.Color('#3F4E3A');
const cForest2 = new THREE.Color('#4B5A42');
const cRock = new THREE.Color('#988D7E');
const cShore = new THREE.Color('#6F7A5C');

function groundColor(x: number, y: number, h: number, slope: number, out: THREE.Color) {
  if (insideSite(x, y)) {
    const v = noise2(x / 38, y / 38) * 0.5 + 0.5;
    out.copy(cLawn).lerp(cLawn2, v * 0.6);
    return out;
  }
  const n = noise2(x / 140, y / 140) * 0.5 + 0.5;
  out.copy(cPasture).lerp(cDry, smoothstep(0.35, 0.8, n) * 0.7);
  const f = forestDensity(x, y);
  out.lerp(n > 0.5 ? cForest : cForest2, smoothstep(0.1, 0.45, f));
  // serras: mata nas encostas, rocha onde é íngreme
  const alt = smoothstep(60, 260, h);
  out.lerp(cForest, alt * 0.7);
  out.lerp(cRock, smoothstep(0.55, 0.85, slope) * 0.85);
  // margem do lago
  const ex = (x + 266) / 24, ey = (y + 40) / 50;
  const e = Math.sqrt(ex * ex + ey * ey);
  if (e < 1.5) out.lerp(cShore, 1 - smoothstep(1.0, 1.5, e));
  return out;
}

type ColorFn = (x: number, y: number, h: number, slope: number, out: THREE.Color) => THREE.Color;

function grid(x0: number, y0: number, x1: number, y1: number, step: number, colorAt: ColorFn, sinkInside?: { x0: number; y0: number; x1: number; y1: number }) {
  const nx = Math.round((x1 - x0) / step);
  const ny = Math.round((y1 - y0) / step);
  const count = (nx + 1) * (ny + 1);
  const pos = new Float32Array(count * 3);
  let k = 0;
  for (let j = 0; j <= ny; j++) {
    const y = y0 + j * step;
    for (let i = 0; i <= nx; i++) {
      const x = x0 + i * step;
      let h = heightAt(x, y);
      if (sinkInside && x > sinkInside.x0 && x < sinkInside.x1 && y > sinkInside.y0 && y < sinkInside.y1) h -= 3;
      pos[k++] = x;
      pos[k++] = h;
      pos[k++] = -y;
    }
  }
  const idx = new Uint32Array(nx * ny * 6);
  k = 0;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      const b = a + 1;
      const c = a + (nx + 1);
      const d = c + 1;
      // linha y cresce → z decresce; mantém normal +Y
      idx[k++] = a; idx[k++] = b; idx[k++] = c;
      idx[k++] = b; idx[k++] = d; idx[k++] = c;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  const nrm = g.getAttribute('normal') as THREE.BufferAttribute;
  const col = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let v = 0; v < count; v++) {
    const x = pos[v * 3], h = pos[v * 3 + 1], y = -pos[v * 3 + 2];
    const slope = 1 - nrm.getY(v);
    colorAt(x, y, h, Math.min(1, slope * 3.2), c);
    col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export const INNER = { x0: -480, y0: -420, x1: 480, y1: 480 };

/** Grade fina (perto do estudo) + grade larga (entorno), cor por vértice. */
export interface TerrainSpec {
  inner: { x0: number; y0: number; x1: number; y1: number };
  innerStep: number;
  outerHalf: number;
  outerStep: number;
  colorAt: ColorFn;
}

export const CONDO_TERRAIN = (quality: 'full' | 'balanced' | 'static'): TerrainSpec => ({
  inner: INNER,
  innerStep: quality === 'full' ? 4 : 5,
  outerHalf: 3000,
  outerStep: 30,
  colorAt: groundColor,
});

export interface TerrainBuild {
  group: THREE.Group;
  material: THREE.MeshStandardMaterial;
  inner: THREE.Mesh;
  spec: TerrainSpec;
  /** Recalcula alturas, normais e cor da grade fina numa janela (platô de implantação). */
  updateWindow(x0: number, y0: number, x1: number, y1: number): void;
}

export function buildTerrain(quality: 'full' | 'balanced' | 'static', spec: TerrainSpec = CONDO_TERRAIN(quality)): TerrainBuild {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, metalness: 0 });
  // Microvariação procedural (grama/solo) em espaço de mundo: dá matéria ao chão
  // de perto sem textura baixada. Ruído de valor barato, 2 oitavas + faixas de corte.
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWPos;
float tHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float tNoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(tHash(i), tHash(i+vec2(1,0)), f.x), mix(tHash(i+vec2(0,1)), tHash(i+vec2(1,1)), f.x), f.y); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  vec2 q = vWPos.xz;
  float n = tNoise(q / 2.6) * 0.55 + tNoise(q / 9.0) * 0.45;
  float m = tNoise(q / 37.0) * 0.6 + tNoise(q / 120.0) * 0.4;
  float stripes = 0.5 + 0.5 * sin(q.x * 0.31 + tNoise(q / 40.0) * 2.0);
  float lawn = step(vWPos.y, 400.0);
  diffuseColor.rgb *= mix(0.9, 1.06, n) * mix(0.94, 1.05, m) * mix(1.0, mix(0.975, 1.02, stripes), lawn);
}`,
      );
  };
  mat.customProgramCacheKey = () => 'terrenos-terrain-v2';
  const I = spec.inner;
  const innerGeo = grid(I.x0, I.y0, I.x1, I.y1, spec.innerStep, spec.colorAt);
  const inner = new THREE.Mesh(innerGeo, mat);
  inner.receiveShadow = true;
  inner.name = 'terrain-inner';
  const H = spec.outerHalf;
  const outer = new THREE.Mesh(grid(-H, -H, H, H, spec.outerStep, spec.colorAt, I), mat);
  outer.receiveShadow = true;
  outer.name = 'terrain-outer';
  const group = new THREE.Group();
  group.name = 'terrain';
  group.add(inner, outer);

  const nx = Math.round((I.x1 - I.x0) / spec.innerStep);
  const pos = innerGeo.getAttribute('position') as THREE.BufferAttribute;
  const nrm = innerGeo.getAttribute('normal') as THREE.BufferAttribute;
  const col = innerGeo.getAttribute('color') as THREE.BufferAttribute;
  const c = new THREE.Color();
  const n = new THREE.Vector3();
  return {
    group,
    material: mat,
    inner,
    spec,
    updateWindow(x0, y0, x1, y1) {
      const st = spec.innerStep;
      const i0 = Math.max(0, Math.floor((x0 - I.x0) / st));
      const i1 = Math.min(nx, Math.ceil((x1 - I.x0) / st));
      const ny = Math.round((I.y1 - I.y0) / st);
      const j0 = Math.max(0, Math.floor((y0 - I.y0) / st));
      const j1 = Math.min(ny, Math.ceil((y1 - I.y0) / st));
      if (i0 > i1 || j0 > j1) return;
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const v = j * (nx + 1) + i;
          const x = I.x0 + i * st, y = I.y0 + j * st;
          const h = heightAt(x, y);
          pos.setY(v, h);
          const e = st * 0.5;
          n.set(heightAt(x - e, y) - heightAt(x + e, y), 2 * e, -(heightAt(x, y - e) - heightAt(x, y + e))).normalize();
          nrm.setXYZ(v, n.x, n.y, n.z);
          spec.colorAt(x, y, h, Math.min(1, (1 - n.y) * 3.2), c);
          col.setXYZ(v, c.r, c.g, c.b);
        }
      }
      pos.needsUpdate = true;
      nrm.needsUpdate = true;
      col.needsUpdate = true;
      innerGeo.computeBoundingSphere();
    },
  };
}
