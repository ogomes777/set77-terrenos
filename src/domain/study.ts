// Utilitários de estudo (condomínio ou terreno livre) usados por páginas, ficha,
// lista, mapa e atendimento. Um único caminho por ID de terreno em todas as camadas.
import { isMasterplan, type Lot, type Study, type Vertical } from './types';
import { verticalById } from './verticals';

export function setbackOf(study: Study) {
  return isMasterplan(study) ? study.site.setbackRule : study.land.setbackRule;
}

/** Quadras existem só no condomínio. */
export function blocksOf(study: Study): { id: string; label: string }[] {
  return isMasterplan(study) ? study.blocks : [];
}

/** Âncora da vertente na landing contínua (todas na página inicial, uma depois da outra). */
export function experienceHash(vertical: Vertical): string {
  return vertical === 'condominium' ? '' : `#${verticalById(vertical).slug}`;
}

/** Onde a vertente aparece: na página inicial, na altura dela. */
export function experiencePath(vertical: Vertical): string {
  return `/${experienceHash(vertical)}`;
}

/** Parâmetro de deep link do terreno na jornada. */
export const lotParam = (vertical: Vertical) => (vertical === 'condominium' ? 'lote' : 'terreno');

/** Link de retomada da jornada com o terreno e o cenário (sem dado pessoal). */
export function resumeHref(study: Study, lotId: string | null, scenarioId: string | null): string {
  const v = study.development.vertical;
  const q = new URLSearchParams();
  if (lotId) q.set(lotParam(v), lotId);
  if (scenarioId) q.set('cenario', scenarioId);
  const qs = q.toString();
  return `/${qs ? `?${qs}` : ''}${experienceHash(v)}`;
}

export const studyHref = (study: Study) => `/empreendimentos/${study.development.slug}`;
const segmentOf = (study: Study) => verticalById(study.development.vertical).segment;
/** Ficha estática: /empreendimentos/<estudo>/<lotes|terrenos|areas|propriedades>/<id>. */
export const lotHref = (study: Study, lotId: string) => `${studyHref(study)}/${segmentOf(study)}/${lotId}`;
/** Lista da página estática do estudo, com a âncora da vertente. */
export const collectionHref = (study: Study) => `${studyHref(study)}#${segmentOf(study)}`;

export const publishedLots = (study: Study): Lot[] => study.lots.filter((l) => l.publication === 'published');
