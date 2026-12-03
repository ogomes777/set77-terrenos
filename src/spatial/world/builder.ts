import * as THREE from 'three';
import { mergeIndexed } from './lots-layer';

/**
 * Agrupa geometrias por material e funde cada grupo numa única malha:
 * poucos draw calls mesmo com dezenas de volumes de blockout.
 */
export class Buckets {
  private m = new Map<string, THREE.BufferGeometry[]>();

  add(key: string, g: THREE.BufferGeometry, matrix?: THREE.Matrix4) {
    let geo = g.index ? g : indexify(g);
    if (geo.getAttribute('uv')) geo.deleteAttribute('uv');
    if (!geo.getAttribute('normal')) geo.computeVertexNormals();
    for (const name of Object.keys(geo.attributes)) if (name !== 'position' && name !== 'normal') geo.deleteAttribute(name);
    if (matrix) geo = geo.applyMatrix4(matrix);
    const list = this.m.get(key) ?? [];
    list.push(geo);
    this.m.set(key, list);
  }

  build(materials: Record<string, THREE.Material>, opts: { cast?: boolean; receive?: boolean; name?: string } = {}) {
    const group = new THREE.Group();
    if (opts.name) group.name = opts.name;
    for (const [key, list] of this.m) {
      const merged = mergeIndexed(list);
      list.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(merged, materials[key]);
      mesh.name = `${opts.name ?? 'bucket'}:${key}`;
      mesh.castShadow = !!opts.cast && !(materials[key] as THREE.MeshStandardMaterial).transparent;
      mesh.receiveShadow = opts.receive ?? true;
      group.add(mesh);
    }
    this.m.clear();
    return group;
  }
}

function indexify(g: THREE.BufferGeometry) {
  const n = g.getAttribute('position').count;
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  return g;
}

/** Caixa centrada em (x, y, z) da cena. */
export const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** Caixa em coordenadas de planta: base em y0, centro (cx, cy) planta, largura w (leste) e profundidade d (norte). */
export const planBox = (cx: number, cy: number, w: number, d: number, h: number, y0: number, rotY = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rotY) g.rotateY(rotY);
  return g.translate(cx, y0 + h / 2, -cy);
};

export function disposeObject(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
  });
}
