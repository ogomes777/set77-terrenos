// Adapter de DEMONSTRAÇÃO. Dados fictícios em namespace separado (data/demo).
// Nunca usar como estoque real: produção lê fonte oficial com revisão.
import estudo01 from '@data/demo/estudo-01.json';
import serra01 from '@data/demo/serra-01.json';
import polo01 from '@data/demo/polo-01.json';
import fazenda01 from '@data/demo/fazenda-01.json';
import type { DataState, LandStudy, Masterplan, Study } from '@/domain/types';
import { isMasterplan } from '@/domain/types';
import type { InventoryAdapter, InventorySnapshot, PropertyRepository } from '../repository';

const condo = estudo01 as unknown as Masterplan;
const studies: Study[] = [condo, serra01 as unknown as LandStudy, polo01 as unknown as LandStudy, fazenda01 as unknown as LandStudy];

export const demoRepository: PropertyRepository = {
  studyBySlug: (slug) => studies.find((p) => p.development.slug === slug) ?? null,
  allStudies: () => studies,
  masterplanBySlug(slug) {
    const s = studies.find((p) => p.development.slug === slug);
    return s && isMasterplan(s) ? s : null;
  },
  allMasterplans: () => studies.filter(isMasterplan),
  lotById(id) {
    for (const study of studies) {
      const lot = study.lots.find((l) => l.id === id);
      if (lot) return { lot, study };
    }
    return null;
  },
};

export const demoInventory: InventoryAdapter = {
  async snapshot(developmentId): Promise<DataState<InventorySnapshot>> {
    const plan = studies.find((p) => p.development.id === developmentId);
    if (!plan) return { kind: 'error', message: 'Estudo não encontrado no dataset demonstrativo.' };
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

export const DEMO_MASTERPLAN = condo;
