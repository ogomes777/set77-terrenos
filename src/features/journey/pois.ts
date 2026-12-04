import type { AmenityGroup, Masterplan, Study } from '@/domain/types';
import { isMasterplan } from '@/domain/types';
import { formatArea } from '@/domain/lots';

// Marcadores HTML projetados pelo runtime (uma fonte para o DOM e para a cena 3D).
// Equipamentos do condomínio, terrenos numerados e pontos de referência dos estudos livres.

export type MarkerKind = 'amenity' | 'parcel' | 'landmark';

export interface Poi {
  id: string;
  kind: MarkerKind;
  group: AmenityGroup | 'parcel' | 'landmark';
  label: string;
  /** Linha secundária (área do terreno). */
  sub?: string;
  amenityIds: string[];
  /** Terreno correspondente (marcador de terreno: clique seleciona). */
  lotId?: string;
  /** Planta (m). */
  x: number;
  y: number;
  /** Altura do marcador acima do terreno (m). */
  lift: number;
  /** Cenas da jornada em que aparece (além do modo explorar). */
  scenes: string[];
}

/** POIs por grupo de equipamentos: úteis, sem poluir o filme (aparecem no lazer e no explorar). */
export function buildPois(plan: Masterplan): Poi[] {
  const byId = (id: string) => plan.amenities.find((a) => a.id === id)!;
  const center = (ids: string[]) => {
    const fs = ids.map((i) => byId(i).footprint);
    return { x: fs.reduce((s, f) => s + f.cx, 0) / fs.length, y: fs.reduce((s, f) => s + f.cy, 0) / fs.length };
  };
  const make = (id: string, group: AmenityGroup, label: string, amenityIds: string[], lift = 9): Poi => ({ id, kind: 'amenity', group, label, amenityIds, ...center(amenityIds), lift, scenes: ['daily-life'] });
  return [
    make('poi-chegada', 'chegada', 'Portaria e segurança', ['portaria'], 11),
    make('poi-esportes', 'esportes', 'Society, futsal, vôlei e beach tênis', ['society', 'futsal', 'volei', 'beach-tenis']),
    make('poi-agua', 'agua', 'Duas piscinas olímpicas e uma infantil', ['piscina-olimpica-1', 'piscina-olimpica-2', 'piscina-infantil'], 6),
    make('poi-encontros', 'encontros', 'Espaço de festas', ['salao-festas']),
    make('poi-bemestar', 'bemestar', 'Academia', ['academia']),
    make('poi-infancia', 'infancia', 'Playground', ['playground'], 6),
    make('poi-conv-1', 'cotidiano', 'Conveniência 24h · Portaria', ['conveniencia-1'], 8),
    make('poi-conv-2', 'cotidiano', 'Conveniência 24h · Oeste', ['conveniencia-2'], 8),
    make('poi-conv-3', 'cotidiano', 'Conveniência 24h · Leste', ['conveniencia-3'], 8),
  ];
}

const PARCEL_SCENES: Record<string, string[]> = {
  nature: ['plots'],
  industrial: ['perimeter'],
  estates: ['limits', 'sectors'],
};

/** Marcadores do estudo: equipamentos (condomínio) ou terrenos e referências (terrenos livres). */
export function buildMarkers(study: Study): Poi[] {
  if (isMasterplan(study)) return buildPois(study);
  const v = study.development.vertical;
  const lift = v === 'estates' ? 34 : v === 'industrial' ? 22 : 16;
  const parcels: Poi[] = study.lots
    .filter((l) => l.publication === 'published')
    .map((l) => ({
      id: `mk-${l.id}`,
      kind: 'parcel',
      group: 'parcel',
      label: l.label ? `${l.code} · ${l.label}` : l.code,
      sub: l.areaM2 != null ? formatArea(l.areaM2) : undefined,
      amenityIds: [],
      lotId: l.id,
      x: l.centroid[0],
      y: l.centroid[1],
      lift,
      scenes: PARCEL_SCENES[v] ?? [],
    }));
  const landmarks: Poi[] = study.land.landmarks.map((m) => ({
    id: `mk-${m.id}`,
    kind: 'landmark',
    group: 'landmark',
    label: m.label,
    amenityIds: [],
    x: m.x,
    y: m.y,
    lift: v === 'estates' ? 14 : 10,
    scenes: ['access'],
  }));
  return [...parcels, ...landmarks];
}
