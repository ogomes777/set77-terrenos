import * as THREE from 'three';
import type { Key, Pose } from './keyframes';

export const clonePose = (p: Pose): Pose => ({ eye: p.eye.clone(), target: p.target.clone(), fov: p.fov, shiftX: p.shiftX, shiftY: p.shiftY });
export const emptyPose = (): Pose => ({ eye: new THREE.Vector3(), target: new THREE.Vector3(), fov: 40, shiftX: 0, shiftY: 0 });

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

export function lerpPose(a: Pose, b: Pose, t: number, out: Pose): Pose {
  out.eye.lerpVectors(a.eye, b.eye, t);
  out.target.lerpVectors(a.target, b.target, t);
  out.fov = a.fov + (b.fov - a.fov) * t;
  out.shiftX = a.shiftX + (b.shiftX - a.shiftX) * t;
  out.shiftY = a.shiftY + (b.shiftY - a.shiftY) * t;
  return out;
}

/**
 * JourneyDirector — progresso contínuo → pose. Spline centrípeta de posição e
 * alvo; easing que desacelera perto de cada pose (pausa longa na escolha) sem
 * parar a cada seção. Sem roll. Mesmo progresso = mesma pose (ida e volta).
 */
export class Director {
  private keys: Key[] = [];
  private eyeCurve: THREE.CatmullRomCurve3 | null = null;
  private targetCurve: THREE.CatmullRomCurve3 | null = null;

  setKeys(keys: Key[]) {
    this.keys = keys;
    this.eyeCurve = new THREE.CatmullRomCurve3(keys.map((k) => k.eye), false, 'centripetal');
    this.targetCurve = new THREE.CatmullRomCurve3(keys.map((k) => k.target), false, 'centripetal');
  }

  get keyCount() {
    return this.keys.length;
  }

  /** Progresso da pose de "repouso" da cena (usado por reduced-motion). */
  holdProgressFor(scene: string, p: number): number {
    const ks = this.keys.filter((k) => k.scene === scene);
    if (!ks.length) return p;
    let best = ks[0];
    for (const k of ks) if (Math.abs(k.p - p) < Math.abs(best.p - p)) best = k;
    return best.p;
  }

  sample(p: number, out: Pose): Pose {
    const K = this.keys;
    const n = K.length;
    if (!n || !this.eyeCurve || !this.targetCurve) return out;
    let i = 0;
    if (p <= K[0].p) i = 0;
    else if (p >= K[n - 1].p) i = n - 1;
    else while (i < n - 1 && K[i + 1].p <= p) i++;
    let u: number;
    let a = K[i], b = K[Math.min(n - 1, i + 1)];
    if (i >= n - 1 || p <= K[0].p) {
      u = p <= K[0].p ? 0 : 1;
      a = b = p <= K[0].p ? K[0] : K[n - 1];
      out.fov = a.fov;
      out.shiftX = a.shiftX;
      out.shiftY = a.shiftY;
      this.eyeCurve.getPoint(u, out.eye);
      this.targetCurve.getPoint(u, out.target);
      return out;
    }
    const t = (p - a.p) / (b.p - a.p);
    const e = 0.55 * smoother(t) + 0.45 * t;
    u = (i + e) / (n - 1);
    this.eyeCurve.getPoint(u, out.eye);
    this.targetCurve.getPoint(u, out.target);
    out.fov = a.fov + (b.fov - a.fov) * e;
    out.shiftX = a.shiftX + (b.shiftX - a.shiftX) * e;
    out.shiftY = a.shiftY + (b.shiftY - a.shiftY) * e;
    return out;
  }
}

/** Transição de handoff (guiado ⇄ livre ⇄ tour) com ponto elevado para não atravessar volumes. */
export class Transition {
  private curve: THREE.CatmullRomCurve3;
  private from: Pose;
  private to: Pose;
  private t = 0;
  constructor(from: Pose, to: Pose, private duration: number, lift: number) {
    this.from = clonePose(from);
    this.to = clonePose(to);
    const mid = from.eye.clone().lerp(to.eye, 0.5);
    mid.y = Math.max(from.eye.y, to.eye.y) + lift;
    const pts = lift > 0.5 ? [from.eye.clone(), from.eye.clone().add(new THREE.Vector3(0, lift * 0.8, 0)), mid, to.eye.clone()] : [from.eye.clone(), to.eye.clone()];
    this.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  }
  get done() {
    return this.t >= 1;
  }
  step(dt: number, out: Pose): Pose {
    this.t = Math.min(1, this.t + dt / this.duration);
    const e = this.t < 0.5 ? 4 * this.t ** 3 : 1 - (-2 * this.t + 2) ** 3 / 2;
    this.curve.getPoint(e, out.eye);
    out.target.lerpVectors(this.from.target, this.to.target, e);
    out.fov = this.from.fov + (this.to.fov - this.from.fov) * e;
    out.shiftX = this.from.shiftX + (this.to.shiftX - this.from.shiftX) * e;
    out.shiftY = this.from.shiftY + (this.to.shiftY - this.from.shiftY) * e;
    return out;
  }
  finish(out: Pose) {
    this.t = 1;
    out.eye.copy(this.to.eye);
    out.target.copy(this.to.target);
    out.fov = this.to.fov;
    out.shiftX = this.to.shiftX;
    out.shiftY = this.to.shiftY;
    return out;
  }
}
