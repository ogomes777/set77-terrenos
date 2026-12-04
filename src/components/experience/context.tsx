'use client';
// Contexto da experiência: um store por página, o runtime 3D (quando existir)
// e ações compartilhadas por mapa, lista, 3D, ficha e contato — sempre por ID.
import { createContext, useContext, useSyncExternalStore } from 'react';
import type { Lot, Study } from '@/domain/types';
import type { VerticalInfo } from '@/domain/verticals';
import type { JourneyDef } from '@/features/journey/shots';
import type { Store, UiState } from '@/features/selection/store';
import type { Runtime } from '@/spatial/runtime';

export interface ExperienceApi {
  study: Study;
  vertical: VerticalInfo;
  journey: JourneyDef;
  /** Título do terreno conforme a vertente (quadra/lote só no condomínio). */
  title(lot: Lot): string;
  /** Link de retomada da jornada (terreno + cenário). */
  resume(lotId: string | null, scenarioId: string | null): string;
  store: Store<UiState>;
  lotById: Map<string, Lot>;
  runtime: () => Runtime | null;
  /** Seleciona por ID (mesmo caminho para 3D, mapa, lista e deep link). */
  selectLot(id: string | null, opts?: { open?: boolean; announce?: boolean; focus3d?: boolean }): void;
  announce(text: string): void;
  /** Progresso 0..1 da jornada a partir da rolagem (fonte única para o diretor). */
  getProgress(): number;
  /** Rola até um progresso da jornada (respeita reduced-motion). */
  goTo(progress: number): void;
  openInquiry(lotId?: string | null): void;
  qa: boolean;
}

export const ExperienceContext = createContext<ExperienceApi | null>(null);

export function useExperience(): ExperienceApi {
  const v = useContext(ExperienceContext);
  if (!v) throw new Error('useExperience fora de <Experience>');
  return v;
}

/** Assina um recorte do estado. O seletor deve devolver valor estável (primitivo ou referência do store). */
export function useUi<T>(selector: (s: UiState) => T): T {
  const { store } = useExperience();
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getState()),
    () => selector(store.getState()),
  );
}
