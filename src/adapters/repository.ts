import type { DataState, Lot, LotStatus, Masterplan, Study } from '@/domain/types';
import { demoRepository, demoInventory } from './demo/repository';
import { SITE } from '@/config/site';

/** Leitura do cadastro (conteúdo publicado). Não conhece Three.js. */
export interface PropertyRepository {
  /** Estudo navegável de qualquer vertente (condomínio ou terreno livre). */
  studyBySlug(slug: string): Study | null;
  allStudies(): Study[];
  masterplanBySlug(slug: string): Masterplan | null;
  allMasterplans(): Masterplan[];
  /** Mesmo ID em mapa, lista, ficha, 3D e URL. */
  lotById(id: string): { lot: Lot; study: Study } | null;
}

export interface InventorySnapshot {
  developmentId: string;
  revision: string;
  updatedAt: string;
  statuses: Record<string, { status: LotStatus; version: number }>;
}

/** Estoque oficial. No demo, devolve o snapshot fictício empacotado. */
export interface InventoryAdapter {
  snapshot(developmentId: string): Promise<DataState<InventorySnapshot>>;
}

export function getRepository(): PropertyRepository {
  if (SITE.dataMode !== 'demo') throw new Error('Fonte oficial de dados não configurada (P2).');
  return demoRepository;
}

export function getInventory(): InventoryAdapter {
  if (SITE.dataMode !== 'demo') throw new Error('Estoque oficial não configurado (P2).');
  return demoInventory;
}
