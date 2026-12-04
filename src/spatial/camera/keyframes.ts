import * as THREE from 'three';
import type { Lot, Masterplan } from '@/domain/types';
import { heightAt } from '../terrain-height';
import type { HouseBuild } from '../world/houses';

export interface Pose {
  eye: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
  /** Fração da largura/altura em que o assunto é deslocado (direita/baixo) para abrir campo ao texto. */
  shiftX: number;
  shiftY: number;
}

export interface Key extends Pose {
  p: number;
  scene: string;
}

const P = (x: number, y: number, h: number) => new THREE.Vector3(x, heightAt(x, y) + h, -y);

/**
 * Poses da jornada guiada. Mesma geografia do começo ao fim; a câmera aproxima
 * o MESMO lugar (território → portaria → lazer → masterplan → lote → casa → horizonte).
 * Retrato usa pose independente (mais recuo/FOV), conforme CAMERA_REGISTRY.
 */
export function buildKeys(plan: Masterplan, lot: Lot, house: HouseBuild | null, portrait: boolean): Key[] {
  const [cx, cy] = lot.centroid;
  const [fx, fy] = lot.frontDir;
  const ux = -fy, uy = fx;
  const k = (p: number, scene: string, eye: THREE.Vector3, target: THREE.Vector3, fov: number, shiftX = 0.12, shiftY = 0): Key => ({ p, scene, eye, target, fov, shiftX, shiftY });

  const lotH = heightAt(cx, cy);
  const lotT = new THREE.Vector3(cx, lotH + 1, -cy);
  const front = (along: number, side: number, h: number) => new THREE.Vector3(cx + fx * along + ux * side, lotH + h, -(cy + fy * along + uy * side));

  const keys: Key[] = [
    k(0.0, 'territory', P(-560, -1050, 360), P(-20, 240, 30), 32, 0.14),
    k(0.1, 'territory', P(-430, -830, 265), P(0, 120, 12), 33, 0.12),
    k(0.185, 'arrival', P(96, -342, 58), P(0, -205, 7), 36, 0.1),
    k(0.24, 'arrival', P(44, -262, 26), P(0, -150, 3), 38, 0.06),
    k(0.3, 'daily-life', P(122, -160, 30), P(20, -72, 0), 40, 0.1),
    k(0.375, 'daily-life', P(-152, -124, 30), P(-48, -56, 0), 40, 0.12),
    k(0.465, 'masterplan', P(30, -370, 560), P(0, 70, 0), 38, 0.1),
    k(0.59, 'choose', new THREE.Vector3(cx + 70, lotH + 150, -(cy - 150)), lotT.clone(), 36, 0.12),
    k(0.69, 'imagine', front(34, 26, 26), lotT.clone().setY(lotH + 3), 38, 0.12),
    k(0.775, 'imagine', front(28, -18, 12), lotT.clone().setY(lotH + 3.5), 40, 0.1),
  ];
  if (house) {
    const a = house.anchors;
    keys.push(k(0.84, 'enter', a.plan.eye.clone(), a.plan.target.clone(), 44, 0.1));
    keys.push(k(0.885, 'enter', a.living.eye.clone(), a.living.target.clone(), 56, 0.08));
    keys.push(k(0.92, 'conversation', a.plan.eye.clone().add(new THREE.Vector3(0, 22, 0)), lotT.clone().add(new THREE.Vector3(0, 30, -260)), 44, 0.1));
  } else {
    keys.push(k(0.86, 'enter', front(14, 4, 2.0), lotT.clone().setY(lotH + 2.2), 46, 0.08));
  }
  keys.push(k(0.97, 'conversation', P(-300, -470, 170), P(120, 900, 140), 36, 0.14));

  if (portrait) {
    for (const key of keys) {
      const dir = key.eye.clone().sub(key.target);
      const dist = dir.length();
      if (dist > 40) {
        key.eye.copy(key.target).add(dir.multiplyScalar(1.28)).add(new THREE.Vector3(0, dist * 0.08, 0));
        key.fov = Math.min(56, key.fov + 16);
      } else key.fov = Math.min(68, key.fov + 14);
      key.shiftX = 0;
      // no retrato o texto de 'escolher' (busca, filtros, destaque) e de 'imaginar' (cenários) é alto: o lote desce para não ficar sob o cartão
      key.shiftY = key.scene === 'enter' ? 0.04 : key.scene === 'choose' ? 0.28 : key.scene === 'imagine' ? 0.22 : 0.1;
    }
  }
  return keys;
}

/** Pose estável do masterplan para entrar no modo explorar. */
export function explorePose(lot: Lot | null): Pose {
  if (lot) {
    const [cx, cy] = lot.centroid;
    const h = heightAt(cx, cy);
    return { eye: new THREE.Vector3(cx + 60, h + 120, -(cy - 120)), target: new THREE.Vector3(cx, h, -cy), fov: 40, shiftX: 0, shiftY: 0 };
  }
  return { eye: P(20, -330, 430), target: P(0, 40, 0), fov: 40, shiftX: 0, shiftY: 0 };
}
