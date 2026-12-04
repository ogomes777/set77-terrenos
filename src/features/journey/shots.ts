// Registro de cenas das jornadas guiadas — uma por vertente (direcao/DIRECAO_V0.2.md).
// Percentuais = progresso da jornada (não tempo). Poses ficam nos kits de mundo (src/spatial/worlds).
import type { Vertical } from '@/domain/types';

export type SceneId = string;

export interface SceneDef {
  id: SceneId;
  anchor: string; // id da seção HTML
  label: string;
  range: [number, number];
  pickable: boolean; // terrenos selecionáveis por toque/clique no 3D nesta cena
}

export interface JourneyDef {
  vertical: Vertical;
  scenes: SceneDef[];
  /** Faixa em que a construção cresce no terreno (contorno → arame → volume). */
  construction: [number, number];
  /** Faixa em que a cobertura se abre e revela a planta. */
  cutaway: [number, number];
  /** Faixa em que a camada de terrenos (situação/contornos) aparece. */
  reveal: [number, number];
  /** Altura total de rolagem, em vh, distribuída pelas faixas. */
  vh: number;
  /** Paradas do tour da construção (mesma ordem das âncoras do kit de mundo). */
  tourLabels: string[];
  /** Cena em que a seleção é feita (atalhos “escolher outro terreno”). */
  chooseScene: SceneId;
}

const S = (id: string, anchor: string, label: string, a: number, b: number, pickable = false): SceneDef => ({ id, anchor, label, range: [a, b], pickable });

export const JOURNEYS: Record<Vertical, JourneyDef> = {
  condominium: {
    vertical: 'condominium',
    scenes: [
      S('territory', 'territorio', 'Território', 0, 0.12),
      S('arrival', 'chegada', 'Chegada', 0.12, 0.25),
      S('daily-life', 'cotidiano', 'Lazer', 0.25, 0.4),
      S('masterplan', 'masterplan', 'Masterplan', 0.4, 0.53, true),
      S('choose', 'escolher', 'Escolher', 0.53, 0.65, true),
      S('imagine', 'imaginar', 'Imaginar', 0.65, 0.8, true),
      S('enter', 'entrar', 'Entrar', 0.8, 0.9),
      S('conversation', 'conversar', 'Conversar', 0.9, 1),
    ],
    construction: [0.665, 0.76],
    cutaway: [0.8, 0.915],
    reveal: [0.405, 0.5],
    vh: 1100,
    tourLabels: ['Fachada', 'Planta', 'Estar', 'Quintal'],
    chooseScene: 'choose',
  },
  nature: {
    vertical: 'nature',
    scenes: [
      S('landscape', 'paisagem', 'Paisagem', 0, 0.12),
      S('horizon', 'horizonte', 'Horizonte', 0.12, 0.22),
      S('access', 'acesso', 'Acesso', 0.22, 0.34),
      S('plots', 'terrenos', 'Terrenos', 0.34, 0.48, true),
      S('relief', 'relevo', 'Relevo', 0.48, 0.58, true),
      S('implant', 'implantacao', 'Implantação', 0.58, 0.75, true),
      S('porch', 'varanda', 'Varanda', 0.75, 0.89),
      S('conversation', 'conversar', 'Conversar', 0.89, 1),
    ],
    construction: [0.6, 0.715],
    cutaway: [0.775, 0.884],
    reveal: [0.31, 0.39],
    vh: 1050,
    tourLabels: ['Fachada', 'Planta', 'Estar', 'Varanda'],
    chooseScene: 'plots',
  },
  industrial: {
    vertical: 'industrial',
    scenes: [
      S('context', 'contexto', 'Contexto', 0, 0.13),
      S('access', 'acesso', 'Acesso', 0.13, 0.25),
      S('frontage', 'frente', 'Frente', 0.25, 0.36),
      S('perimeter', 'perimetro', 'Perímetro', 0.36, 0.5, true),
      S('implant', 'implantacao', 'Implantação', 0.5, 0.66, true),
      S('circulation', 'circulacao', 'Circulação', 0.66, 0.78),
      S('overview', 'visao-geral', 'Visão geral', 0.78, 0.89),
      S('conversation', 'conversar', 'Conversar', 0.89, 1),
    ],
    construction: [0.52, 0.63],
    cutaway: [0.805, 0.875],
    reveal: [0.2, 0.3],
    vh: 1050,
    tourLabels: ['Fachada', 'Docas', 'Interior', 'Pátio'],
    chooseScene: 'perimeter',
  },
  estates: {
    vertical: 'estates',
    scenes: [
      S('territory', 'territorio', 'Território', 0, 0.12),
      S('limits', 'limites', 'Limites', 0.12, 0.26, true),
      S('sectors', 'setores', 'Setores', 0.26, 0.4, true),
      S('access', 'acesso', 'Acesso', 0.4, 0.52),
      S('implant', 'implantacao', 'Implantação', 0.52, 0.68, true),
      S('architecture', 'arquitetura', 'Arquitetura', 0.68, 0.82),
      S('surroundings', 'entorno', 'Entorno', 0.82, 0.9),
      S('conversation', 'conversar', 'Conversar', 0.9, 1),
    ],
    construction: [0.54, 0.65],
    cutaway: [0.705, 0.812],
    reveal: [0.08, 0.17],
    vh: 1100,
    tourLabels: ['Fachada', 'Planta', 'Estar', 'Varanda'],
    chooseScene: 'limits',
  },
};

export function sceneAt(j: JourneyDef, p: number): SceneDef {
  const c = Math.min(1, Math.max(0, p));
  return j.scenes.find((s) => c >= s.range[0] && c < s.range[1]) ?? j.scenes[j.scenes.length - 1];
}

export const sceneById = (j: JourneyDef, id: SceneId) => j.scenes.find((s) => s.id === id) ?? null;

/** Progresso local 0..1 dentro da cena. */
export function localProgress(p: number, s: SceneDef): number {
  return Math.min(1, Math.max(0, (p - s.range[0]) / (s.range[1] - s.range[0])));
}

export const sceneHeightVh = (j: JourneyDef, s: SceneDef) => Math.round((s.range[1] - s.range[0]) * j.vh);

/** Progresso em que a construção está completa e parada (atalho “ver construção”). */
export const buildDoneProgress = (j: JourneyDef) => Math.min(j.construction[1] + 0.03, sceneAt(j, j.construction[1]).range[1] - 0.01);
