import type { Lot, Vertical } from './types';

export interface Nouns {
  /** “lote”, “terreno”, “área”, “propriedade” */
  one: string;
  many: string;
  /** artigo + substantivo: “o lote”, “a área” */
  the: string;
  /** “este lote”, “esta área” */
  this: string;
  feminine: boolean;
}

export interface VerticalInfo {
  id: Vertical;
  slug: string;
  title: string;
  /** Texto curto da porta editorial. */
  door: string;
  /** Uma frase editorial que abre a página da vertente. */
  promise: string;
  /** Slug do estudo navegável desta vertente (dados fictícios em data/demo). */
  studySlug: string;
  nouns: Nouns;
  /** Segmento da URL da ficha estática e âncora da lista: “lotes” só no condomínio. */
  segment: string;
  accent: string;
}

const N = (one: string, many: string, feminine: boolean): Nouns => ({
  one,
  many,
  feminine,
  the: `${feminine ? 'a' : 'o'} ${one}`,
  this: `${feminine ? 'esta' : 'este'} ${one}`,
});

// Quatro vertentes, quatro jornadas navegáveis (direcao/DIRECAO_V0.2.md). Todas sobre estudos
// conceituais com dados fictícios: nenhuma área real está publicada.
export const VERTICALS: VerticalInfo[] = [
  {
    id: 'condominium',
    slug: 'condominio',
    title: 'Condomínio',
    door: 'Portaria, lazer e o lote certo para construir.',
    promise: 'Da portaria ao lote, e do lote à casa.',
    studySlug: 'estudo-01',
    nouns: N('lote', 'lotes', false),
    segment: 'lotes',
    accent: '#C8A36A',
  },
  {
    id: 'nature',
    slug: 'natureza',
    title: 'Natureza e serras',
    door: 'Relevo, horizonte e uma casa que olha o vale.',
    promise: 'Antes do terreno, a paisagem.',
    studySlug: 'serra-01',
    nouns: N('terreno', 'terrenos', false),
    segment: 'terrenos',
    accent: '#8FA38A',
  },
  {
    id: 'industrial',
    slug: 'industrial',
    title: 'Áreas industriais',
    door: 'Acesso, frente e uma ocupação em escala.',
    promise: 'Uma área se lê pelo que está em volta.',
    studySlug: 'polo-01',
    nouns: N('área', 'áreas', true),
    segment: 'areas',
    accent: '#9AA3A6',
  },
  {
    id: 'estates',
    slug: 'grandes-areas',
    title: 'Grandes áreas',
    door: 'Limites, setores e a escala de uma propriedade inteira.',
    promise: 'Uma propriedade inteira, do limite à sede.',
    studySlug: 'fazenda-01',
    nouns: N('propriedade', 'propriedades', true),
    segment: 'propriedades',
    accent: '#B6AA96',
  },
];

export const verticalBySlug = (slug: string) => VERTICALS.find((v) => v.slug === slug) ?? null;
export const verticalById = (id: Vertical) => VERTICALS.find((v) => v.id === id)!;
export const nounsFor = (id: Vertical) => verticalById(id).nouns;

/** Título do terreno por vertente: quadra/lote só no condomínio. */
export function parcelTitle(lot: Lot, vertical: Vertical): string {
  if (vertical === 'condominium' || lot.block) {
    const n = String(lot.number).padStart(2, '0');
    return lot.block ? `Quadra ${lot.block} · Lote ${n}` : `Lote ${lot.code}`;
  }
  const noun = nounsFor(vertical).one;
  const head = `${noun.charAt(0).toUpperCase()}${noun.slice(1)} ${lot.code}`;
  return lot.label ? `${head} · ${lot.label}` : head;
}
