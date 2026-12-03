import type { AmenityGroup, Masterplan } from '@/domain/types';

export interface Poi {
  id: string;
  group: AmenityGroup;
  label: string;
  amenityIds: string[];
  /** Planta (m). */
  x: number;
  y: number;
  /** Altura do marcador acima do terreno (m). */
  lift: number;
}

/** POIs por grupo de equipamentos: úteis, sem poluir o filme (aparecem no lazer e no explorar). */
export function buildPois(plan: Masterplan): Poi[] {
  const byId = (id: string) => plan.amenities.find((a) => a.id === id)!;
  const center = (ids: string[]) => {
    const fs = ids.map((i) => byId(i).footprint);
    return { x: fs.reduce((s, f) => s + f.cx, 0) / fs.length, y: fs.reduce((s, f) => s + f.cy, 0) / fs.length };
  };
  const make = (id: string, group: AmenityGroup, label: string, amenityIds: string[], lift = 9): Poi => ({ id, group, label, amenityIds, ...center(amenityIds), lift });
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
