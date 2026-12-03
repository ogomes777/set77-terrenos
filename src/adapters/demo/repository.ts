// Adapter de DEMONSTRAÇÃO. Dados fictícios em namespace separado (data/demo).
// Nunca usar como estoque real: produção lê fonte oficial com revisão.
import raw from '@data/demo/estudo-01.json';
import type { DataState, Masterplan } from '@/domain/types';
import type { InventoryAdapter, InventorySnapshot, PropertyRepository } from '../repository';

const estudo01 = raw as unknown as Masterplan;
const plans: Masterplan[] = [estudo01];

export const demoRepository: PropertyRepository = {
  masterplanBySlug: (slug) => plans.find((p) => p.development.slug === slug) ?? null,
  allMasterplans: () => plans,
  lotById(id) {
    for (const masterplan of plans) {
      const lot = masterplan.lots.find((l) => l.id === id);
      if (lot) return { lot, masterplan };
    }
    return null;
  },
};

export const demoInventory: InventoryAdapter = {
  async snapshot(developmentId): Promise<DataState<InventorySnapshot>> {
    const plan = plans.find((p) => p.development.id === developmentId);
    if (!plan) return { kind: 'error', message: 'Empreendimento não encontrado no dataset demonstrativo.' };
    const published = plan.lots.filter((l) => l.publication === 'published');
    if (!published.length) return { kind: 'empty', revision: plan.development.provenance.revision };
    const statuses: InventorySnapshot['statuses'] = {};
    for (const l of published) statuses[l.id] = { status: l.status, version: l.version };
    const updatedAt = published.reduce((m, l) => (l.updatedAt > m ? l.updatedAt : m), published[0].updatedAt);
    return {
      kind: 'fresh',
      data: { developmentId, revision: plan.development.provenance.revision, updatedAt, statuses },
      revision: plan.development.provenance.revision,
      updatedAt,
    };
  },
};

export const DEMO_MASTERPLAN = estudo01;
