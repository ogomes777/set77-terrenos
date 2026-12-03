import { describe, expect, it } from 'vitest';
import { DEMO_MASTERPLAN as plan } from '@/adapters/demo/repository';
import { getInventory, getRepository } from '@/adapters/repository';
import { distToPolyline, pointInPolygon, polygonArea } from '@/domain/geometry';

describe('dataset demonstrativo (contrato de domínio)', () => {
  it('é marcado como conceitual e sem preço inventado', () => {
    expect(plan.development.concept).toBe(true);
    expect(plan.disclaimer).toMatch(/fictícios/);
    for (const l of plan.lots) {
      expect(l.priceCents).toBeNull();
      expect(l.provenance.concept).toBe(true);
      expect(l.provenance.verifiedAt).toBeNull();
    }
  });

  it('IDs e códigos de lote são únicos e o development lista todos', () => {
    const ids = new Set(plan.lots.map((l) => l.id));
    const codes = new Set(plan.lots.map((l) => l.code));
    expect(ids.size).toBe(plan.lots.length);
    expect(codes.size).toBe(plan.lots.length);
    expect(new Set(plan.development.lotIds)).toEqual(ids);
  });

  it('lote em destaque existe, está publicado e disponível', () => {
    const f = plan.lots.find((l) => l.id === plan.development.featuredLotId);
    expect(f?.publication).toBe('published');
    expect(f?.status).toBe('available');
  });

  it('polígonos: área coerente, sem sobreposição e fora das vias', () => {
    const streets = plan.streets.filter((s) => s.kind !== 'rural');
    for (const l of plan.lots) {
      expect(l.boundary && l.boundary.length >= 4).toBe(true);
      const a = polygonArea(l.boundary!);
      expect(Math.abs(a - (l.areaM2 ?? 0)) / a).toBeLessThan(0.02);
      expect(pointInPolygon(l.centroid, l.boundary!)).toBe(true);
      for (const o of plan.lots) if (o.id !== l.id) expect(pointInPolygon(l.centroid, o.boundary!)).toBe(false);
      for (const s of streets) expect(distToPolyline(l.centroid, s.points, !!s.closed)).toBeGreaterThan(s.width / 2);
    }
  });

  it('casas existentes e cenários referenciam lotes válidos', () => {
    expect(plan.buildings).toHaveLength(3);
    const ids = new Set(plan.lots.map((l) => l.id));
    for (const b of plan.buildings) {
      expect(ids.has(b.lotId)).toBe(true);
      expect(plan.scenarios.some((s) => s.id === b.scenarioId)).toBe(true);
      expect(plan.lots.find((l) => l.id === b.lotId)?.buildingId).toBe(b.id);
    }
    for (const s of plan.scenarios) {
      expect(s.conceptual).toBe(true);
      for (const id of s.compatibleLotIds) expect(ids.has(id)).toBe(true);
    }
  });

  it('contém a lista completa de equipamentos do briefing', () => {
    const t = plan.amenities.map((a) => a.id);
    for (const id of ['portaria', 'society', 'futsal', 'volei', 'beach-tenis', 'playground', 'piscina-olimpica-1', 'piscina-olimpica-2', 'piscina-infantil', 'salao-festas', 'academia']) expect(t).toContain(id);
    expect(plan.amenities.filter((a) => a.id.startsWith('conveniencia'))).toHaveLength(3);
    expect(plan.amenities.filter((a) => a.id.startsWith('piscina-olimpica'))).toHaveLength(2);
  });

  it('repositório e estoque demo respondem pelo mesmo ID', async () => {
    const repo = getRepository();
    expect(repo.masterplanBySlug('estudo-01')?.development.id).toBe('e01');
    expect(repo.masterplanBySlug('nao-existe')).toBeNull();
    expect(repo.lotById(plan.development.featuredLotId)?.lot.id).toBe(plan.development.featuredLotId);
    const snap = await getInventory().snapshot('e01');
    expect(snap.kind).toBe('fresh');
    if (snap.kind === 'fresh') {
      const withdrawn = plan.lots.filter((l) => l.publication !== 'published');
      expect(withdrawn.length).toBeGreaterThan(0);
      for (const w of withdrawn) expect(snap.data.statuses[w.id]).toBeUndefined();
    }
    expect((await getInventory().snapshot('xx')).kind).toBe('error');
  });
});
