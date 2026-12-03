import { describe, expect, it } from 'vitest';
import { DEMO_MASTERPLAN as plan } from '@/adapters/demo/repository';
import { AREA_BANDS, EMPTY_FILTERS, applyFilters, filtersActive, lotTitle, matchesQuery, priceLabel } from '@/domain/lots';

const lot = (code: string) => plan.lots.find((l) => l.code === code)!;

describe('busca e filtros', () => {
  it('encontra o lote por formas usuais de digitar', () => {
    const b7 = lot('B-07');
    for (const q of ['B-07', 'b-07', 'B07', 'b7', ' quadra b lote 07 ', 'B']) expect(matchesQuery(b7, q)).toBe(true);
    expect(matchesQuery(b7, 'C-07')).toBe(false);
    expect(matchesQuery(lot('B-01'), 'B7')).toBe(false);
  });

  it('nunca lista lote retirado', () => {
    const all = applyFilters(plan.lots, EMPTY_FILTERS);
    expect(all.every((l) => l.publication === 'published')).toBe(true);
    expect(all.length).toBe(plan.lots.length - plan.lots.filter((l) => l.publication !== 'published').length);
  });

  it('combina situação, área e quadra; vazio é estado válido', () => {
    const band = AREA_BANDS.find((b) => b.id === 'gt650')!;
    const r = applyFilters(plan.lots, { ...EMPTY_FILTERS, statuses: ['available'], minArea: band.min, maxArea: band.max });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((l) => l.status === 'available' && (l.areaM2 ?? 0) >= 651)).toBe(true);
    expect(applyFilters(plan.lots, { ...EMPTY_FILTERS, query: 'Z-99' })).toHaveLength(0);
    expect(filtersActive(EMPTY_FILTERS)).toBe(false);
    expect(filtersActive({ ...EMPTY_FILTERS, block: 'A' })).toBe(true);
  });

  it('faixas de área não se sobrepõem', () => {
    const [, a, b, c] = AREA_BANDS;
    expect(a.max! < b.min!).toBe(true);
    expect(b.max! < c.min!).toBe(true);
  });

  it('preço desconhecido nunca vira zero e título é legível', () => {
    const l = lot('B-07');
    expect(priceLabel(l, true)).toMatch(/não definido/);
    expect(priceLabel(l, false)).toBe('Condições sob consulta');
    expect(priceLabel(l, true)).not.toMatch(/0,00/);
    expect(lotTitle(l)).toBe('Quadra B · Lote 07');
  });
});
