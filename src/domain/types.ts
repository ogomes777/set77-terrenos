// Contratos de domínio — derivados de docs/briefing/arquitetura/domain.ts.
// Extensões documentadas (LOGBOOK): publication, statusNote, frontageM/depthM,
// centroid/frontMid/frontDir (geometria derivada do mesmo polígono),
// buildingId, Amenity.group/footprint, InquiryInput.vertical/developmentId nulo
// (interesse por vertente sem empreendimento publicado).

export type Vertical = 'condominium' | 'nature' | 'industrial' | 'estates';
export type LotStatus = 'available' | 'held' | 'reserved' | 'sold' | 'unavailable' | 'unknown';
export type Publication = 'published' | 'withdrawn';
export type Provenance = { source: string; revision: string; verifiedAt: string | null; concept: boolean };
export type Vec2 = [number, number];

export type AmenityGroup = 'chegada' | 'esportes' | 'agua' | 'encontros' | 'bemestar' | 'infancia' | 'cotidiano';

export interface Amenity {
  id: string;
  title: string;
  group: AmenityGroup;
  status: 'planned' | 'built' | 'unknown';
  /** Retângulo em planta (m). */
  footprint: { cx: number; cy: number; w: number; d: number; rot: number };
  /** Posição na cena 3D (X = x, Y = 0 relativo ao terreno, Z = -y). */
  position: [number, number, number] | null;
  note?: string;
}

export interface Development {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  vertical: Vertical;
  concept: boolean;
  lotIds: string[];
  geometry: { uri: string | null; crs: string | null; origin: [number, number, number] | null; unit: 'm'; frame: string };
  provenance: Provenance;
  featuredLotId: string;
}

export interface Lot {
  id: string;
  developmentId: string;
  block: string | null;
  code: string;
  number: number;
  areaM2: number | null;
  frontageM: number | null;
  depthM: number | null;
  priceCents: number | null;
  currency: 'BRL';
  status: LotStatus;
  statusNote: string | null;
  version: number;
  updatedAt: string;
  publication: Publication;
  boundary: Vec2[] | null;
  centroid: Vec2;
  frontMid: Vec2;
  /** Unitário, do lote para a rua. */
  frontDir: Vec2;
  geometryId: string | null;
  scenarioIds: string[];
  buildingId: string | null;
  provenance: Provenance;
}

export interface ConstructionScenario {
  id: string;
  title: string;
  summary: string;
  floors: number;
  modelUri: string | null;
  /** Área de referência medida no lote em destaque; varia por lote. */
  footprintM2: number | null;
  builtAreaM2: number | null;
  conceptual: boolean;
  compatibleLotIds: string[];
  restrictionsSource: string | null;
}

export interface Street {
  id: string;
  kind: 'access' | 'boulevard' | 'local' | 'rural';
  width: number;
  median?: number;
  closed?: boolean;
  points: Vec2[];
}

export interface Building {
  id: string;
  label: string;
  lotId: string;
  scenarioId: string;
  status: 'concept-existing';
}

export interface Masterplan {
  schema: string;
  disclaimer: string;
  development: Development;
  site: {
    boundary: Vec2[];
    gate: Vec2;
    core: { x0: number; y0: number; x1: number; y1: number };
    lake: { cx: number; cy: number; rx: number; ry: number };
    greenBelts: { id: string; x0: number; y0: number; x1: number; y1: number }[];
    setbackRule: { front: number; side: number; back: number; source: string | null; note: string };
  };
  streets: Street[];
  roundabouts: { id: string; x: number; y: number; r: number }[];
  blocks: { id: string; label: string }[];
  lots: Lot[];
  buildings: Building[];
  scenarios: ConstructionScenario[];
  amenities: Amenity[];
}

export type PublicLot = Lot; // Não acrescentar comprador, contrato ou dados internos a este DTO.

export interface InquiryInput {
  vertical: Vertical;
  developmentId: string | null;
  lotId: string | null;
  scenarioId: string | null;
  name: string;
  replyTo: string;
  message: string;
  noticeVersion: string;
  source: { channel: string; campaign?: string };
  idempotencyKey: string;
}

export type InquiryResult =
  | { mode: 'demo'; status: 'preparedLocally'; summary: string }
  | { mode: 'live'; status: 'received'; id: string };

export type DataState<T> =
  | { kind: 'loading' }
  | { kind: 'fresh'; data: T; revision: string; updatedAt: string }
  | { kind: 'empty'; revision: string }
  | { kind: 'error'; message: string }
  | { kind: 'stale'; data: T; revision: string; updatedAt: string; reason: string };
