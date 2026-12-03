import type { Vertical } from './types';

export interface VerticalInfo {
  id: Vertical;
  slug: string;
  title: string;
  door: string; // texto curto da porta editorial
  question: string;
  journey: string[];
  fieldsToValidate: string[];
  state: 'demo-available' | 'in-study';
  stateLabel: string;
  accent: string;
}

// Conteúdo derivado de docs/briefing/produto/VERTENTES.md. Nenhuma área real
// está publicada; as três vertentes em estudo não fingem produto concluído.
export const VERTICALS: VerticalInfo[] = [
  {
    id: 'condominium',
    slug: 'condominio',
    title: 'Condomínio',
    door: 'Ruas, lazer e o lote certo para construir.',
    question: 'Como seria viver aqui e qual lote escolher?',
    journey: ['Portaria', 'Lazer', 'Quadras', 'Lote', 'Casa'],
    fieldsToValidate: ['Quadra e lote', 'Infraestrutura', 'Regras de construção', 'Áreas comuns'],
    state: 'demo-available',
    stateLabel: 'Estudo 01 navegável · dados fictícios',
    accent: '#C8A36A',
  },
  {
    id: 'nature',
    slug: 'natureza',
    title: 'Natureza e serras',
    door: 'Relevo, horizonte e acesso antes de tudo.',
    question: 'Como o terreno se relaciona com a paisagem e o acesso?',
    journey: ['Vista aérea', 'Relevo', 'Acesso', 'Implantação'],
    fieldsToValidate: ['Polígono', 'Declividade', 'Acesso', 'Água', 'Restrições com fonte'],
    state: 'in-study',
    stateLabel: 'Em estudo · nenhuma área publicada',
    accent: '#8FA38A',
  },
  {
    id: 'industrial',
    slug: 'industrial',
    title: 'Áreas industriais',
    door: 'Frente de acesso, logística e ocupação.',
    question: 'Como a área atende uma operação?',
    journey: ['Contexto territorial', 'Acesso', 'Frente', 'Ocupação'],
    fieldsToValidate: ['Zoneamento', 'Acessos', 'Infraestrutura', 'Logística documentada'],
    state: 'in-study',
    stateLabel: 'Em estudo · nenhuma área publicada',
    accent: '#9AA3A6',
  },
  {
    id: 'estates',
    slug: 'grandes-areas',
    title: 'Grandes áreas',
    door: 'Limites e escala de uma propriedade inteira.',
    question: 'Qual é o limite e a escala da propriedade?',
    journey: ['Território', 'Perímetro', 'Setores', 'Detalhe'],
    fieldsToValidate: ['Área oficial em m²/ha', 'Unidade regional (alqueire) com fator documentado', 'Perímetro', 'Uso declarado'],
    state: 'in-study',
    stateLabel: 'Em estudo · nenhuma área publicada',
    accent: '#B6AA96',
  },
];

export const verticalBySlug = (slug: string) => VERTICALS.find((v) => v.slug === slug) ?? null;
export const verticalById = (id: Vertical) => VERTICALS.find((v) => v.id === id)!;
