import type { AmenityGroup, Lot, LotStatus } from './types';

/** Rótulos sempre em texto; a cor nunca é o único indicador. */
export const STATUS_LABEL: Record<LotStatus, string> = {
  available: 'Disponível',
  held: 'Bloqueio temporário',
  reserved: 'Reservado',
  sold: 'Vendido',
  unavailable: 'Indisponível',
  unknown: 'Status não confirmado',
};

/** Padrão visual associado (mapa SVG e shader 3D usam a mesma convenção). */
export const STATUS_PATTERN: Record<LotStatus, 'solid' | 'diagonal' | 'dense' | 'cross' | 'dots' | 'none'> = {
  available: 'solid',
  held: 'dots',
  reserved: 'diagonal',
  sold: 'dense',
  unavailable: 'cross',
  unknown: 'none',
};

export const STATUS_ORDER: LotStatus[] = ['available', 'reserved', 'sold', 'unavailable', 'unknown'];

export const STATUS_COLOR: Record<LotStatus, string> = {
  available: '#A9B98C',
  held: '#C8A36A',
  reserved: '#B6AA96',
  sold: '#6D796E',
  unavailable: '#8E8E86',
  unknown: '#DAD6CC',
};

export const GROUP_LABEL: Record<AmenityGroup, string> = {
  chegada: 'Chegada e segurança',
  esportes: 'Esportes',
  agua: 'Água',
  encontros: 'Encontros',
  bemestar: 'Bem-estar',
  infancia: 'Infância',
  cotidiano: 'Cotidiano',
};

export const GROUP_ORDER: AmenityGroup[] = ['chegada', 'esportes', 'agua', 'encontros', 'bemestar', 'infancia', 'cotidiano'];

const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** m² até 1 ha; acima, hectares (1 ha = 10.000 m², exato). Alqueire nunca é convertido sem fator documentado. */
export function formatArea(m2: number | null): string {
  if (m2 == null) return 'Área não informada';
  if (m2 >= 10000) return `${nf2.format(m2 / 10000)} ha`;
  return `${nf0.format(m2)} m²`;
}
/** Sempre em m² (fichas e tabelas trazem as duas unidades). */
export function formatAreaM2(m2: number | null): string {
  return m2 == null ? 'Área não informada' : `${nf0.format(m2)} m²`;
}
export function formatMeters(m: number | null): string {
  return m == null ? 'não informado' : `${nf1.format(m)} m`;
}
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
}

/** Nunca mostrar preço desconhecido como zero. Demo: texto explícito de estudo. */
export function priceLabel(lot: Lot, concept: boolean): string {
  if (lot.priceCents == null) return concept ? 'Valor não definido — estudo conceitual' : 'Condições sob consulta';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: lot.currency }).format(lot.priceCents / 100);
}

/** Título do lote de condomínio. Para qualquer vertente use parcelTitle (domain/verticals). */
export function lotTitle(lot: Lot): string {
  const n = String(lot.number).padStart(2, '0');
  return lot.block ? `Quadra ${lot.block} · Lote ${n}` : `Lote ${lot.code}`;
}

/** Faixas de área por estudo: derivadas das áreas publicadas (terços), sem números fixos do condomínio. */
export function areaBandsFor(lots: Lot[]): { id: string; label: string; min: number | null; max: number | null }[] {
  const areas = lots.filter((l) => l.publication === 'published' && l.areaM2 != null).map((l) => l.areaM2!).sort((a, b) => a - b);
  if (areas.length < 6) return [{ id: 'all', label: 'Qualquer área', min: null, max: null }];
  return AREA_BANDS;
}

export function isSelectable(lot: Lot): boolean {
  return lot.publication === 'published';
}

// ---------------- Filtros ----------------
export interface LotFilters {
  statuses: LotStatus[]; // vazio = todos
  minArea: number | null;
  maxArea: number | null;
  block: string | null;
  query: string;
}

export const EMPTY_FILTERS: LotFilters = { statuses: [], minArea: null, maxArea: null, block: null, query: '' };

export function normalizeQuery(q: string): string {
  return q.trim().toUpperCase().replace(/\s+/g, '').replace(/^QUADRA/, '').replace(/LOTE/, '-').replace(/--+/g, '-');
}

export function matchesQuery(lot: Lot, query: string): boolean {
  const q = normalizeQuery(query);
  if (!q) return true;
  const code = lot.code.toUpperCase(); // ex.: B-07
  const compact = code.replace('-', ''); // B07
  const qc = q.replace('-', '');
  if (code === q || compact === qc) return true;
  // "B7" deve encontrar B-07
  const m = /^([A-Z])-?0*(\d+)$/.exec(q);
  if (m && lot.block === m[1] && lot.number === Number(m[2])) return true;
  // prefixo de quadra: "B" lista toda a quadra (só onde há quadra)
  if (/^[A-Z]$/.test(q) && lot.block) return lot.block === q;
  if (code.startsWith(q) || compact.startsWith(qc)) return true;
  // terrenos sem quadra: busca também pelo nome do terreno (“mirante”, “frente central”)
  if (lot.label) {
    const name = lot.label
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/\s+/g, '');
    const qn = q.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (qn.length >= 2 && name.includes(qn)) return true;
  }
  return false;
}

export function applyFilters(lots: Lot[], f: LotFilters): Lot[] {
  return lots.filter((l) => {
    if (!isSelectable(l)) return false;
    if (f.statuses.length && !f.statuses.includes(l.status)) return false;
    if (f.minArea != null && (l.areaM2 == null || l.areaM2 < f.minArea)) return false;
    if (f.maxArea != null && (l.areaM2 == null || l.areaM2 > f.maxArea)) return false;
    if (f.block && l.block !== f.block) return false;
    if (f.query && !matchesQuery(l, f.query)) return false;
    return true;
  });
}

export function filtersActive(f: LotFilters): boolean {
  return f.statuses.length > 0 || f.minArea != null || f.maxArea != null || f.block != null || f.query.trim() !== '';
}

export const AREA_BANDS: { id: string; label: string; min: number | null; max: number | null }[] = [
  { id: 'all', label: 'Qualquer área', min: null, max: null },
  { id: 'lt600', label: 'Até 599 m²', min: null, max: 599 },
  { id: '600-650', label: '600 a 650 m²', min: 600, max: 650 },
  { id: 'gt650', label: 'Acima de 650 m²', min: 651, max: null },
];
