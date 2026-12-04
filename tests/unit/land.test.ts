import { describe, expect, it } from 'vitest';
import { getRepository } from '@/adapters/repository';
import { isLandStudy, type LandStudy } from '@/domain/types';
import { distToPolyline, pointInPolygon, polygonArea } from '@/domain/geometry';
import { applyFilters, EMPTY_FILTERS, formatArea, matchesQuery } from '@/domain/lots';
import { parcelTitle, VERTICALS } from '@/domain/verticals';
import { blocksOf, lotHref, resumeHref } from '@/domain/study';
import { buildMarkers } from '@/features/journey/pois';
import { buildSummary } from '@/features/inquiry/service';
import { JOURNEYS } from '@/features/journey/shots';

const repo = getRepository();
const lands = repo.allStudies().filter(isLandStudy) as LandStudy[];

describe('estudos de terreno livre (natureza, industrial, grandes áreas)', () => {
  it('cada vertente tem um estudo navegável com o slug declarado', () => {
    for (const v of VERTICALS) {
      const st = repo.studyBySlug(v.studySlug);
      expect(st, v.slug).not.toBeNull();
      expect(st!.development.vertical).toBe(v.id);
    }
    expect(lands.map((s) => s.development.vertical).sort()).toEqual(['estates', 'industrial', 'nature']);
  });

  it('sem quadra, sem estoque, sem preço; tudo marcado como conceitual', () => {
    for (const st of lands) {
      expect(st.development.concept).toBe(true);
      expect(st.disclaimer).toMatch(/fictícios/);
      expect(blocksOf(st)).toEqual([]);
      for (const l of st.lots) {
        expect(l.block).toBeNull();
        expect(l.priceCents).toBeNull();
        expect(l.status).toBe('unknown');
        expect(l.provenance.concept).toBe(true);
        expect(l.provenance.verifiedAt).toBeNull();
      }
      for (const s of st.scenarios) expect(s.conceptual).toBe(true);
    }
  });

  it('IDs únicos, destaque publicado, development lista todos os terrenos', () => {
    const all = new Set<string>();
    for (const st of [...lands, ...repo.allMasterplans()]) {
      for (const l of st.lots) {
        expect(all.has(l.id), l.id).toBe(false);
        all.add(l.id);
        expect(repo.lotById(l.id)?.study.development.id).toBe(st.development.id);
      }
      expect(new Set(st.development.lotIds)).toEqual(new Set(st.lots.map((l) => l.id)));
      expect(st.lots.find((l) => l.id === st.development.featuredLotId)?.publication).toBe('published');
    }
  });

  it('geometria coerente: área do polígono, sem sobreposição, implantação dentro do terreno e fora das estradas', () => {
    for (const st of lands) {
      for (const l of st.lots) {
        const a = polygonArea(l.boundary!);
        expect(Math.abs(a - l.areaM2!) / a).toBeLessThan(0.02);
        expect(pointInPolygon(l.centroid, l.boundary!)).toBe(true);
        for (const o of st.lots) if (o.id !== l.id) expect(pointInPolygon(l.centroid, o.boundary!)).toBe(false);
        const im = l.implant!;
        expect(im).toBeTruthy();
        expect(pointInPolygon([im.x, im.y], l.boundary!)).toBe(true);
        expect(Math.hypot(im.facing[0], im.facing[1])).toBeCloseTo(1, 3);
        for (const r of st.land.roads.filter((r) => r.kind !== 'internal' && !r.id.startsWith('acesso-')))
          expect(distToPolyline([im.x, im.y], r.points), `${l.id} × ${r.id}`).toBeGreaterThan(r.width / 2 + Math.min(im.pad.w, im.pad.d) / 2);
        for (const s of st.scenarios) expect(s.compatibleLotIds).toContain(l.id);
      }
    }
  });

  it('setores (grandes áreas) pertencem às propriedades e ficam dentro delas', () => {
    const fz = lands.find((s) => s.development.vertical === 'estates')!;
    expect(fz.sectors.length).toBeGreaterThan(0);
    for (const s of fz.sectors) {
      const lot = fz.lots.find((l) => l.id === s.lotId)!;
      expect(lot).toBeTruthy();
      const cx = s.ring.reduce((t, p) => t + p[0], 0) / s.ring.length;
      const cy = s.ring.reduce((t, p) => t + p[1], 0) / s.ring.length;
      expect(pointInPolygon([cx, cy], lot.boundary!), s.id).toBe(true);
    }
    // natureza e industrial não recebem setorização de propriedade
    for (const st of lands.filter((s) => s.development.vertical !== 'estates')) expect(st.sectors).toHaveLength(0);
  });

  it('título sem quadra/lote, busca por código e por nome, área em hectares a partir de 1 ha', () => {
    const serra = repo.studyBySlug('serra-01')!;
    const t3 = serra.lots.find((l) => l.code === 'T3')!;
    expect(parcelTitle(t3, 'nature')).toBe('Terreno T3 · Mirante');
    expect(matchesQuery(t3, 't3')).toBe(true);
    expect(matchesQuery(t3, 'mirante')).toBe(true);
    expect(matchesQuery(t3, 'T')).toBe(true); // prefixo de código
    expect(matchesQuery(t3, 'B')).toBe(false); // letra de quadra não vale sem quadra
    expect(applyFilters(serra.lots, { ...EMPTY_FILTERS, query: 'zz' })).toHaveLength(0);
    const polo = repo.studyBySlug('polo-01')!;
    expect(parcelTitle(polo.lots[0], 'industrial')).toMatch(/^Área A1/);
    expect(formatArea(9999)).toBe('9.999 m²');
    expect(formatArea(10000)).toBe('1,00 ha');
    expect(formatArea(1509510)).toBe('150,95 ha');
  });

  it('link de retomada e resumo do interesse carregam vertente, estudo, ID e cenário', () => {
    const polo = repo.studyBySlug('polo-01')!;
    const a2 = polo.lots.find((l) => l.code === 'A2')!;
    const link = resumeHref(polo, a2.id, 'sc-galpao-adm');
    expect(link).toBe('/terrenos/industrial?terreno=pl1-a2&cenario=sc-galpao-adm');
    expect(lotHref(polo, a2.id)).toBe('/empreendimentos/polo-01/areas/pl1-a2');
    // quadra/lote só no condomínio, também na URL da ficha estática
    expect(lotHref(repo.studyBySlug('fazenda-01')!, 'fz1-p2')).toBe('/empreendimentos/fazenda-01/propriedades/fz1-p2');
    expect(lotHref(repo.studyBySlug('serra-01')!, 'sr1-t2')).toBe('/empreendimentos/serra-01/terrenos/sr1-t2');
    const condo = repo.allMasterplans()[0];
    expect(resumeHref(condo, condo.development.featuredLotId, null)).toBe(`/?lote=${condo.development.featuredLotId}`);
    const summary = buildSummary({ vertical: 'industrial', development: polo.development, lot: a2, scenario: polo.scenarios[1], link });
    expect(summary).toMatch(/Área A2/);
    expect(summary).toMatch(/pl1-a2/);
    expect(summary).toMatch(/Áreas industriais/);
    expect(summary).toMatch(/Galpão com administrativo|galp/i);
    expect(summary).toMatch(/terreno=pl1-a2/);
    expect(summary).not.toMatch(/R\$|reserv|dispon[ií]vel/i);
    expect(summary).toMatch(/^Tenho interesse no Polo 01/);
    // concordância com o nome do estudo: “na Fazenda 01”, “na Serra 01”
    for (const slug of ['fazenda-01', 'serra-01']) {
      const st = repo.studyBySlug(slug)!;
      const s = buildSummary({ vertical: st.development.vertical, development: st.development, lot: st.lots[0], scenario: null, link: '/' });
      expect(s).toMatch(new RegExp(`^Tenho interesse na ${st.development.shortTitle}`));
    }
  });

  it('marcadores: terrenos e referências do estudo, sem equipamentos de condomínio', () => {
    for (const st of lands) {
      const mk = buildMarkers(st);
      expect(mk.some((m) => m.kind === 'amenity')).toBe(false);
      const parcels = mk.filter((m) => m.kind === 'parcel');
      expect(parcels.map((m) => m.lotId).sort()).toEqual(st.lots.map((l) => l.id).sort());
      const J = JOURNEYS[st.development.vertical];
      for (const m of mk) for (const sc of m.scenes) expect(J.scenes.some((s) => s.id === sc), `${m.id}/${sc}`).toBe(true);
    }
  });
});
