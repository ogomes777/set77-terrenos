// SelectionStore + estado discreto da experiência. Framework-agnóstico:
// React assina via useSyncExternalStore; o runtime 3D assina direto,
// sem setState global por frame (o frame contínuo vive fora do React).
import { EMPTY_FILTERS, type LotFilters } from '@/domain/lots';
import type { JourneyState } from '@/features/journey/machine';
import type { SceneId } from '@/features/journey/shots';

export type SpatialStatus = 'pending' | 'loading' | 'ready' | 'unsupported' | 'error' | 'lost' | 'declined';
export type QualityTier = 'full' | 'balanced' | 'static';
export type ConstructionMode = 'auto' | 'on' | 'off';

export interface UiState {
  selectedLotId: string | null;
  hoveredLotId: string | null;
  detailOpen: boolean;
  filters: LotFilters;
  favorites: string[];
  compare: string[];
  scenarioId: string;
  constructionMode: ConstructionMode;
  journey: JourneyState;
  scene: SceneId;
  spatial: SpatialStatus;
  spatialMessage: string | null;
  loadStep: { done: number; total: number; label: string };
  quality: QualityTier;
  reducedMotion: boolean;
  timeOfDay: 'day' | 'night';
  browserOpen: boolean;
  inquiryOpen: boolean;
  compareOpen: boolean;
  amenityFocus: string | null;
  tourStop: number;
  mapView: '3d' | '2d';
  announcement: string;
}

type Listener = () => void;

export interface Store<T> {
  getState(): T;
  setState(patch: Partial<T> | ((s: T) => Partial<T>)): void;
  subscribe(l: Listener): () => void;
}

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<Listener>();
  return {
    getState: () => state,
    setState(patch) {
      const p = typeof patch === 'function' ? patch(state) : patch;
      let changed = false;
      for (const k in p) {
        if (!Object.is((state as Record<string, unknown>)[k], (p as Record<string, unknown>)[k])) {
          changed = true;
          break;
        }
      }
      if (!changed) return;
      state = { ...state, ...p };
      listeners.forEach((l) => l());
    },
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export const MAX_COMPARE = 3;
const FAV_KEY = 'terrenos:favoritos:v1'; // somente IDs de lote; nenhum dado pessoal

export function loadFavorites(): string[] {
  try {
    const raw = globalThis.localStorage?.getItem(FAV_KEY);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 200) : [];
  } catch {
    return [];
  }
}
export function saveFavorites(ids: string[]) {
  try {
    globalThis.localStorage?.setItem(FAV_KEY, JSON.stringify(ids));
  } catch {
    /* armazenamento indisponível: favorito segue só na sessão */
  }
}

export function initialUiState(defaultScenario: string): UiState {
  return {
    selectedLotId: null,
    hoveredLotId: null,
    detailOpen: false,
    filters: EMPTY_FILTERS,
    favorites: [],
    compare: [],
    scenarioId: defaultScenario,
    constructionMode: 'auto',
    journey: 'boot',
    scene: 'territory',
    spatial: 'pending',
    spatialMessage: null,
    loadStep: { done: 0, total: 0, label: '' },
    quality: 'balanced',
    reducedMotion: false,
    timeOfDay: 'day',
    browserOpen: false,
    inquiryOpen: false,
    compareOpen: false,
    amenityFocus: null,
    tourStop: 0,
    mapView: '3d',
    announcement: '',
  };
}

// ---------- ações puras (testáveis) ----------
export function toggleCompare(list: string[], id: string): { list: string[]; rejected: boolean } {
  if (list.includes(id)) return { list: list.filter((x) => x !== id), rejected: false };
  if (list.length >= MAX_COMPARE) return { list, rejected: true };
  return { list: [...list, id], rejected: false };
}

export function toggleFavorite(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}
