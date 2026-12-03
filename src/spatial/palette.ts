import * as THREE from 'three';

// Tokens da direção de arte traduzidos em materiais de blockout.
// Natureza fria e suave, interiores âmbar; nada de branco estourado ou água plástica.
export const C = {
  paper: new THREE.Color('#F3F0E9'),
  ink: new THREE.Color('#17251F'),
  mineral: new THREE.Color('#6D796E'),
  stone: new THREE.Color('#B6AA96'),
  amber: new THREE.Color('#C8A36A'),
  concrete: new THREE.Color('#E6E0D4'),
  concreteDark: new THREE.Color('#BDB5A6'),
  asphalt: new THREE.Color('#5B5F5C'),
  sidewalk: new THREE.Color('#CFC7B7'),
  grassSite: new THREE.Color('#8E9A6C'),
  wood: new THREE.Color('#8B6A4C'),
  frame: new THREE.Color('#2C302D'),
  water: new THREE.Color('#3F8A8F'),
  interiorWarm: new THREE.Color('#F2C27A'),
};

export interface MaterialSet {
  concrete: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  frame: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  interiorFloor: THREE.MeshStandardMaterial;
  interiorCeiling: THREE.MeshStandardMaterial;
  furniture: THREE.MeshStandardMaterial;
  fabric: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  deck: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  median: THREE.MeshStandardMaterial;
  sand: THREE.MeshStandardMaterial;
  wall: THREE.MeshStandardMaterial;
  lamp: THREE.MeshStandardMaterial;
}

export function createMaterials(): MaterialSet {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const offset = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  return {
    concrete: std({ color: C.concrete, roughness: 0.85 }),
    concreteDark: std({ color: C.concreteDark, roughness: 0.9 }),
    wood: std({ color: C.wood, roughness: 0.7 }),
    frame: std({ color: C.frame, roughness: 0.55, metalness: 0.2 }),
    glass: std({ color: '#A9BDBC', roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.32, depthWrite: false, envMapIntensity: 1.6 }),
    interiorFloor: std({ color: '#B68A5E', roughness: 0.6, emissive: new THREE.Color('#7A5026'), emissiveIntensity: 0.25 }),
    interiorCeiling: std({ color: '#F4E6CC', roughness: 0.9, emissive: C.interiorWarm, emissiveIntensity: 0.55 }),
    furniture: std({ color: '#D9CDB8', roughness: 0.8, emissive: new THREE.Color('#5A4126'), emissiveIntensity: 0.15 }),
    fabric: std({ color: '#7E8679', roughness: 0.95 }),
    water: std({ color: C.water, roughness: 0.04, metalness: 0.0, envMapIntensity: 1.3, transparent: true, opacity: 0.94 }),
    deck: std({ color: '#D8CFBF', roughness: 0.85, ...offset }),
    asphalt: std({ color: C.asphalt, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }),
    sidewalk: std({ color: C.sidewalk, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }),
    median: std({ color: '#7F8F5E', roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }),
    sand: std({ color: '#D9C9A6', roughness: 1, ...offset }),
    wall: std({ color: '#D7D0C2', roughness: 0.95 }),
    lamp: std({ color: '#FFE2B0', emissive: new THREE.Color('#FFC777'), emissiveIntensity: 0.0, roughness: 0.5 }),
  };
}
