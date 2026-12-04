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
  // piscinas do condomínio: lâmina translúcida sobre fundo de pastilha
  poolWater: THREE.MeshStandardMaterial;
  poolTile: THREE.MeshStandardMaterial;
  laneMark: THREE.MeshStandardMaterial;
  laneRope: THREE.MeshStandardMaterial;
  // kit das tipologias de terreno livre (chalé, casa de fazenda, mansão, galpões, sede)
  stone: THREE.MeshStandardMaterial;
  tile: THREE.MeshStandardMaterial;
  metalRoof: THREE.MeshStandardMaterial;
  plaster: THREE.MeshStandardMaterial;
  timber: THREE.MeshStandardMaterial;
  cladding: THREE.MeshStandardMaterial;
  claddingDark: THREE.MeshStandardMaterial;
  dock: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  rack: THREE.MeshStandardMaterial;
  yard: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  fence: THREE.MeshStandardMaterial;
  canopy: THREE.MeshStandardMaterial;
  paint: THREE.MeshStandardMaterial;
  truck: THREE.MeshStandardMaterial;
  skylight: THREE.MeshStandardMaterial;
  shutter: THREE.MeshStandardMaterial;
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
    poolWater: std({ color: '#4FA9B4', roughness: 0.06, envMapIntensity: 1.2, transparent: true, opacity: 0.72, depthWrite: false }),
    poolTile: std({ color: '#9FD3D6', roughness: 0.5 }),
    laneMark: std({ color: '#2F5D7A', roughness: 0.6 }),
    laneRope: std({ color: '#E8E2D2', roughness: 0.6 }),
    stone: std({ color: '#9A9283', roughness: 0.96 }),
    tile: std({ color: '#9C5A40', roughness: 0.82 }),
    metalRoof: std({ color: '#A7ADAE', roughness: 0.42, metalness: 0.55 }),
    plaster: std({ color: '#EEE8DC', roughness: 0.92 }),
    timber: std({ color: '#6B4E37', roughness: 0.78 }),
    cladding: std({ color: '#D6D9D7', roughness: 0.55, metalness: 0.25 }),
    claddingDark: std({ color: '#7D868A', roughness: 0.5, metalness: 0.3 }),
    dock: std({ color: '#3D4346', roughness: 0.6, metalness: 0.2 }),
    steel: std({ color: '#5E6468', roughness: 0.45, metalness: 0.6 }),
    rack: std({ color: '#C8783B', roughness: 0.6, metalness: 0.2 }),
    yard: std({ color: '#C7C2B6', roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }),
    soil: std({ color: '#A88D69', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }),
    fence: std({ color: '#8C7B63', roughness: 0.9 }),
    canopy: std({ color: '#6F8455', roughness: 0.95 }),
    paint: std({ color: '#F1EFE8', roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 }),
    truck: std({ color: '#E6E3DC', roughness: 0.6, metalness: 0.1 }),
    skylight: std({ color: '#D8E6E4', roughness: 0.2, transparent: true, opacity: 0.55, depthWrite: false }),
    shutter: std({ color: '#4F6151', roughness: 0.7 }),
  };
}
