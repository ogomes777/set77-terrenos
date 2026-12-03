// Registro de cenas da jornada guiada — espelha docs/briefing/direcao/CAMERA_REGISTRY.json.
// Percentuais = progresso da jornada (não tempo). Poses ficam em src/spatial/camera/keyframes.ts.
export type SceneId = 'territory' | 'arrival' | 'daily-life' | 'masterplan' | 'choose' | 'imagine' | 'enter' | 'conversation';

export interface SceneDef {
  id: SceneId;
  anchor: string; // id da seção HTML
  label: string;
  range: [number, number];
  pickable: boolean; // lotes selecionáveis por toque/clique no 3D nesta cena
}

export const SCENES: SceneDef[] = [
  { id: 'territory', anchor: 'territorio', label: 'Território', range: [0, 0.12], pickable: false },
  { id: 'arrival', anchor: 'chegada', label: 'Chegada', range: [0.12, 0.25], pickable: false },
  { id: 'daily-life', anchor: 'cotidiano', label: 'Vida cotidiana', range: [0.25, 0.4], pickable: false },
  { id: 'masterplan', anchor: 'masterplan', label: 'Masterplan', range: [0.4, 0.53], pickable: true },
  { id: 'choose', anchor: 'escolher', label: 'Escolher', range: [0.53, 0.65], pickable: true },
  { id: 'imagine', anchor: 'imaginar', label: 'Imaginar', range: [0.65, 0.8], pickable: true },
  { id: 'enter', anchor: 'entrar', label: 'Entrar', range: [0.8, 0.9], pickable: false },
  { id: 'conversation', anchor: 'conversar', label: 'Conversar', range: [0.9, 1], pickable: false },
];

export function sceneAt(p: number): SceneDef {
  const c = Math.min(1, Math.max(0, p));
  return SCENES.find((s) => c >= s.range[0] && c < s.range[1]) ?? SCENES[SCENES.length - 1];
}

/** Progresso local 0..1 dentro da cena. */
export function localProgress(p: number, s: SceneDef): number {
  return Math.min(1, Math.max(0, (p - s.range[0]) / (s.range[1] - s.range[0])));
}

/** Altura total de rolagem da jornada, em vh, distribuída pelas faixas. */
export const JOURNEY_VH = 1100;
export const sceneHeightVh = (s: SceneDef) => Math.round((s.range[1] - s.range[0]) * JOURNEY_VH);

/** Faixa em que a construção cresce no lote (cena Imaginar). */
export const CONSTRUCTION_RANGE: [number, number] = [0.665, 0.76];
/** Faixa em que a cobertura da casa se abre para revelar a planta (cena Entrar). */
export const CUTAWAY_RANGE: [number, number] = [0.8, 0.915];
