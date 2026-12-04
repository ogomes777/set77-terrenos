import type * as THREE from 'three';
import type { Lot } from '@/domain/types';
import type { JourneyDef, SceneDef } from '@/features/journey/shots';
import type { JourneyState } from '@/features/journey/machine';
import type { QualityTier } from '@/features/selection/store';
import type { Poi } from '@/features/journey/pois';
import type { MaterialSet } from '../palette';
import type { LotsLayer } from '../world/lots-layer';
import type { HouseBuild } from '../world/building-kit';
import type { Key, Pose } from '../camera/keyframes';

// Contrato entre o runtime (renderer, câmera única, seleção, estado) e o mundo de
// cada vertente (relevo, entorno, terrenos, construção, poses e camadas de leitura).

export interface WorldBuildCtx {
  scene: THREE.Scene;
  M: MaterialSet;
  tier: QualityTier;
  journey: JourneyDef;
  /** Avança a etapa de carregamento i (0 = primeira etapa do mundo). */
  step(i: number): Promise<void>;
}

export interface WorldFrame {
  ts: number;
  scene: SceneDef;
  /** Progresso 0..1 dentro da cena atual (jornada guiada). */
  local: number;
  free: boolean;
  journey: JourneyState;
  focus: Lot;
  /** Algum terreno selecionado explicitamente (não só o destaque). */
  selected: boolean;
  house: HouseBuild | null;
  growth: number;
  cut: number;
  elapsed: number;
  dt: number;
  reducedMotion: boolean;
  camera: THREE.PerspectiveCamera;
}

export interface WorldKit {
  lots: LotsLayer;
  existing: HouseBuild[];
  markers: Poi[];
  vegCounts: { near: number; far: number };
  setVegDensity(f: number): void;
  /** Construção conceitual (prévia) do cenário no terreno; null se incompatível. */
  makeBuild(lot: Lot, scenarioId: string): HouseBuild | null;
  keys(lot: Lot, house: HouseBuild | null, portrait: boolean): Key[];
  explorePose(lot: Lot | null): Pose;
  /** Limites do modo explorar. */
  orbit: { minDistance: number; maxDistance: number; clamp(target: THREE.Vector3): void };
  /** Centro da sombra do sol para o terreno em foco e meia largura do volume de sombra. */
  shadowFor(lot: Lot): { center: THREE.Vector3; half: number };
  fogScale: number;
  far: number;
  /** O terreno em foco aparece destacado mesmo sem seleção explícita (jornadas de terreno livre). */
  highlightFocus: boolean;
  /** Troca de terreno em foco (platô, curvas, nome no chão). */
  onFocus(lot: Lot): void;
  /** Camadas por cena; devolve true se algo mudou e pede novo quadro. */
  update(f: WorldFrame): boolean;
  /** Animação contínua visível (tráfego): mantém o render ativo. */
  animating(f: WorldFrame): boolean;
  dispose(): void;
}

export const CONDO_STEPS = ['Relevo', 'Vias e equipamentos', 'Lotes', 'Casas do cenário', 'Vegetação', 'Materiais'];
export const LAND_STEPS = ['Relevo', 'Estradas e água', 'Terrenos', 'Vegetação', 'Camadas do estudo', 'Materiais'];

/** Retrato: recuo e FOV maiores, sem deslocamento lateral (CAMERA_REGISTRY). */
export function portraitize(keys: Key[], shiftFor: (scene: string) => number) {
  for (const key of keys) {
    const dir = key.eye.clone().sub(key.target);
    const dist = dir.length();
    if (dist > 40) {
      key.eye.copy(key.target).add(dir.multiplyScalar(1.28));
      key.eye.y += dist * 0.08;
      key.fov = Math.min(56, key.fov + 16);
    } else key.fov = Math.min(68, key.fov + 14);
    key.shiftX = 0;
    key.shiftY = shiftFor(key.scene);
  }
  return keys;
}
