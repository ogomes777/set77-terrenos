import * as THREE from 'three';
import type { Lot, Masterplan } from '@/domain/types';
import { heightAt } from '../terrain-height';
import type { MaterialSet } from '../palette';
import { box } from './builder';
import { addVolume, finishBuild, newParts, type HouseBuild, type HouseFrame, type Part, type Vol } from './building-kit';

export type { HouseBuild, HouseFrame } from './building-kit';
export { syncHouseLighting } from './building-kit';

// Casas de BLOCKOUT conceitual: volumetria coerente com o envelope demonstrativo
// do lote (recuos fictícios). Não é projeto arquitetônico nem aprovação.

export function footprintFor(scenarioId: string, lot: Lot, setback: { front: number; side: number; back: number }) {
  const ew = (lot.frontageM ?? 20) - 2 * setback.side;
  const ed = (lot.depthM ?? 30) - setback.front - setback.back;
  if (scenarioId === 'sc-terrea') return { w: Math.min(ew, 15), d: Math.min(ed, 14), ew, ed };
  if (scenarioId === 'sc-dois-pavimentos') return { w: Math.min(ew, 12.5), d: Math.min(ed, 12), ew, ed };
  return { w: Math.min(ew, 15.5), d: Math.min(ed, 15), ew, ed };
}

export function houseFrame(lot: Lot, plan: Masterplan, w: number, d: number): HouseFrame {
  const sb = plan.site.setbackRule;
  const [fx, fy] = lot.frontDir;
  const ox = lot.frontMid[0] - fx * sb.front;
  const oy = lot.frontMid[1] - fy * sb.front;
  // nível do piso: maior cota sob a projeção + plinto
  const ux = -fy, uy = fx;
  let hMax = -Infinity;
  for (const s of [0, 0.5, 1]) {
    for (const t of [-0.5, 0, 0.5]) {
      hMax = Math.max(hMax, heightAt(ox - fx * d * s + ux * w * t, oy - fy * d * s + uy * w * t));
    }
  }
  const origin = new THREE.Vector3(ox, hMax + 0.45, -oy);
  const zAxis = new THREE.Vector3(fx, 0, -fy).normalize();
  const xAxis = new THREE.Vector3(zAxis.z, 0, -zAxis.x);
  const matrix = new THREE.Matrix4().makeBasis(xAxis, new THREE.Vector3(0, 1, 0), zAxis).setPosition(origin);
  return { origin, xAxis, zAxis, matrix, w, d };
}

function layout(scenarioId: string, w: number, d: number) {
  const vols: Vol[] = [];
  const furn: { mat: keyof MaterialSet; x: number; z: number; w: number; d: number; h: number; y?: number; part?: Part }[] = [];
  const extras: { mat: keyof MaterialSet; g: THREE.BufferGeometry; part: Part }[] = [];
  const H = 3.3;
  if (scenarioId === 'sc-dois-pavimentos') {
    vols.push({ x0: -w / 2, x1: w / 2, z0: -d, z1: 0, y0: 0, h: H, front: 'door', back: 'glass', left: 'solid', right: 'half', part: 'base', floorMat: true });
    const ud = d * 0.74;
    vols.push({ x0: -w / 2, x1: w / 2, z0: -ud + 1.6, z1: 1.6, y0: H, h: 3.1, front: 'slat', back: 'glass', left: 'solid', right: 'solid', part: 'upper', floorMat: true });
    extras.push({ mat: 'concrete', g: box(w + 0.9, 0.4, ud + 0.9, 0, H + 3.1 + 0.2, -ud / 2 + 1.6), part: 'roof' });
    extras.push({ mat: 'concrete', g: box(w + 0.2, 0.3, d + 0.2, 0, H + 0.05, -d / 2), part: 'upper' });
    // estar, jantar, cozinha
    furn.push({ mat: 'fabric', x: w * 0.18, z: -d * 0.62, w: 3.4, d: 0.95, h: 0.8 });
    furn.push({ mat: 'wood', x: w * 0.18, z: -d * 0.42, w: 1.4, d: 0.8, h: 0.4 });
    furn.push({ mat: 'concrete', x: -w * 0.26, z: -d * 0.66, w: 2.8, d: 1.0, h: 0.95 });
    furn.push({ mat: 'wood', x: -w * 0.26, z: -d * 0.3, w: 2.2, d: 1.0, h: 0.76 });
    furn.push({ mat: 'furniture', x: -w / 2 + 0.4, z: -d * 0.62, w: 0.65, d: 4.2, h: 0.95 });
    furn.push({ mat: 'frame', x: -w / 2 + 1.0, z: -1.6, w: 1.1, d: 3.2, h: 3.2 });
    furn.push({ mat: 'furniture', x: w * 0.22, z: -d * 0.22 + 1.6, w: 1.8, d: 2.1, h: 0.55, y: H + 0.3, part: 'upper' });
    furn.push({ mat: 'furniture', x: -w * 0.22, z: -d * 0.22 + 1.6, w: 1.6, d: 2.0, h: 0.55, y: H + 0.3, part: 'upper' });
    furn.push({ mat: 'concrete', x: 0, z: -ud * 0.5 + 1.6, w: 0.15, d: ud - 0.4, h: 2.9, y: H + 0.2, part: 'upper' });
  } else if (scenarioId === 'sc-terrea') {
    const fd = 5.8;
    vols.push({ x0: -w / 2, x1: w / 2, z0: -fd, z1: 0, y0: 0, h: H, front: 'slat', back: 'open', left: 'solid', right: 'door', part: 'base', floorMat: true });
    vols.push({ x0: -w / 2, x1: w / 2 - 4.2, z0: -d, z1: -fd, y0: 0, h: H, front: 'open', back: 'glass', left: 'solid', right: 'glass', part: 'base', floorMat: true });
    extras.push({ mat: 'concrete', g: box(w + 2.6, 0.45, d + 2.4, 0, H + 0.22, -d / 2 + 0.1), part: 'roof' });
    // piscina de raia no quintal
    extras.push({ mat: 'deck', g: box(11, 0.3, 5, -w / 2 + 6.2, 0.0, -d - 4.2), part: 'base' });
    extras.push({ mat: 'water', g: box(9, 0.06, 2.8, -w / 2 + 6.2, 0.18, -d - 4.2), part: 'base' });
    furn.push({ mat: 'fabric', x: -w * 0.05, z: -d * 0.72, w: 3.6, d: 0.95, h: 0.8 });
    furn.push({ mat: 'wood', x: -w * 0.05, z: -d * 0.55, w: 1.5, d: 0.8, h: 0.4 });
    furn.push({ mat: 'concrete', x: -w * 0.32, z: -d * 0.5, w: 1.0, d: 3.0, h: 0.95 });
    furn.push({ mat: 'wood', x: w * 0.12, z: -d * 0.5, w: 2.4, d: 1.0, h: 0.76 });
    furn.push({ mat: 'concrete', x: -w * 0.12, z: -fd * 0.5, w: 0.15, d: fd - 0.4, h: 3.0 });
    furn.push({ mat: 'concrete', x: w * 0.18, z: -fd * 0.5, w: 0.15, d: fd - 0.4, h: 3.0 });
    furn.push({ mat: 'furniture', x: -w * 0.32, z: -fd * 0.55, w: 1.8, d: 2.1, h: 0.55 });
    furn.push({ mat: 'furniture', x: w * 0.03, z: -fd * 0.55, w: 1.6, d: 2.0, h: 0.55 });
    for (let i = 0; i < 4; i++) furn.push({ mat: 'furniture', x: -w / 2 + 2.2 + i * 2.4, z: -d - 7.2, w: 0.75, d: 1.9, h: 0.35 });
  } else {
    const fd = 5.5;
    const lw = 5.6;
    vols.push({ x0: -w / 2, x1: w / 2, z0: -fd, z1: 0, y0: 0, h: H, front: 'door', back: 'glass', left: 'solid', right: 'solid', part: 'base', floorMat: true });
    vols.push({ x0: -w / 2, x1: -w / 2 + lw, z0: -d, z1: -fd, y0: 0, h: H, front: 'open', back: 'solid', left: 'solid', right: 'glass', part: 'base', floorMat: true });
    extras.push({ mat: 'wood', g: box(w + 1.6, 0.4, fd + 1.6, 0, H + 0.2, -fd / 2), part: 'roof' });
    extras.push({ mat: 'wood', g: box(lw + 1.6, 0.4, d - fd + 0.8, -w / 2 + lw / 2, H + 0.2, -fd - (d - fd) / 2 - 0.4), part: 'roof' });
    // pátio com deck e espelho d'água
    extras.push({ mat: 'deck', g: box(w - lw - 1.0, 0.18, d - fd - 1.0, lw / 2 + 0.2, 0.0, -fd - (d - fd) / 2), part: 'base' });
    extras.push({ mat: 'water', g: box(3.2, 0.05, d - fd - 4.5, w / 2 - 2.6, 0.1, -fd - (d - fd) / 2), part: 'base' });
    furn.push({ mat: 'fabric', x: w * 0.15, z: -fd * 0.4, w: 3.2, d: 0.95, h: 0.8 });
    furn.push({ mat: 'wood', x: -w * 0.18, z: -fd * 0.5, w: 2.4, d: 1.0, h: 0.76 });
    furn.push({ mat: 'concrete', x: -w / 2 + lw / 2, z: -fd - 2.4, w: 2.6, d: 1.0, h: 0.95 });
    furn.push({ mat: 'furniture', x: -w / 2 + lw / 2, z: -d + 2.0, w: 1.8, d: 2.1, h: 0.55 });
  }
  return { vols, furn, extras };
}

export function buildHouse(
  lot: Lot,
  plan: Masterplan,
  scenarioId: string,
  M: MaterialSet,
  opts: { preview: boolean },
): HouseBuild {
  const fp = footprintFor(scenarioId, lot, plan.site.setbackRule);
  const frame = houseFrame(lot, plan, fp.w, fp.d);
  const { vols, furn, extras } = layout(scenarioId, fp.w, fp.d);
  const parts = newParts();

  // plinto e acesso de veículos
  parts.base.add('concreteDark', box(fp.w + 0.8, 0.9, fp.d + 0.8, 0, -0.45, -fp.d / 2));
  parts.base.add('sidewalk', box(3.2, 0.12, plan.site.setbackRule.front + 0.6, fp.w / 2 - 2.0, -0.4, plan.site.setbackRule.front / 2));

  for (const v of vols) addVolume(parts, v);
  for (const f of furn) parts[f.part ?? 'base'].add(f.mat, box(f.w, f.h, f.d, f.x, (f.y ?? 0.06) + f.h / 2, f.z));
  for (const e of extras) parts[e.part].add(e.mat, e.g);

  // envelope demonstrativo (recuos) — contorno âmbar no chão, só na prévia
  const sb = plan.site.setbackRule;
  const [fx, fy] = lot.frontDir;
  const ux = -fy, uy = fx; // ao longo da frente
  const ox = lot.frontMid[0] - fx * sb.front, oy = lot.frontMid[1] - fy * sb.front;
  const ew = fp.ew, ed = fp.ed;
  const ring: [number, number][] = [
    [ox - (ux * ew) / 2, oy - (uy * ew) / 2],
    [ox + (ux * ew) / 2, oy + (uy * ew) / 2],
    [ox + (ux * ew) / 2 - fx * ed, oy + (uy * ew) / 2 - fy * ed],
    [ox - (ux * ew) / 2 - fx * ed, oy - (uy * ew) / 2 - fy * ed],
  ];

  return finishBuild({
    parts,
    frame,
    M,
    preview: opts.preview,
    scenarioId,
    lotId: lot.id,
    envelope: { ring, width: 0.35, lift: 0.3 },
    anchors: {
      facade: { eye: [fp.w * 0.32, 1.75, 13], target: [-fp.w * 0.05, 2.6, -fp.d * 0.45] },
      plan: { eye: [fp.w * 0.2, 16, 5.5], target: [0, 0, -fp.d * 0.5] },
      // estar: olho dentro do volume social (longe de divisórias), mirando vidro e quintal
      living:
        scenarioId === 'sc-patio'
          ? { eye: [fp.w * 0.3, 1.6, -1.6], target: [-fp.w * 0.1, 1.5, -fp.d - 6] }
          : scenarioId === 'sc-terrea'
            ? { eye: [fp.w / 2 - 5.6, 1.6, -5.8 - 1.1], target: [-fp.w * 0.32, 1.35, -fp.d - 7] }
            : { eye: [fp.w * 0.3, 1.6, -fp.d * 0.25], target: [-fp.w * 0.05, 1.45, -fp.d - 8] },
      terrace: { eye: [-fp.w * 0.42, 1.65, -fp.d - 9.5], target: [fp.w * 0.12, 2.1, -fp.d * 0.45] },
    },
    box: { center: [0, 3.5, -fp.d / 2], size: [fp.w + 3, 8, fp.d + 3] },
  });
}

