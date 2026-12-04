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
  /** Gênero do nome do estudo (“a Fazenda 01”, “o Polo 01”), para a concordância nos textos. */
  feminine?: boolean;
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
  /** Nome curto do terreno (vertentes sem quadra/lote). Fictício no demo. */
  label?: string;
  /** Ponto de implantação CONCEITUAL (terrenos livres): platô, frente da casa e tamanho do platô. */
  implant?: { x: number; y: number; facing: Vec2; pad: { w: number; d: number } };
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
  /** Tipologia do kit de construção (casa térrea, chalé, galpão…). Ausente = id do cenário. */
  typology?: string;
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

/** Estrada, água e setores de um terreno livre (natureza, industrial, grandes áreas). Tudo conceitual. */
export interface LandRoad {
  id: string;
  kind: 'highway' | 'paved' | 'dirt' | 'internal';
  width: number;
  points: Vec2[];
}
export interface LandWater {
  id: string;
  kind: 'lake' | 'pond';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number;
}
export type SectorUse = 'sede' | 'pasto' | 'mata' | 'lago' | 'apoio' | 'pomar' | 'patio' | 'reserva';
export interface Sector {
  id: string;
  lotId: string;
  use: SectorUse;
  label: string;
  ring: Vec2[];
}
export interface LandSite {
  /** Perfil do relevo conceitual (função de altura própria por vertente). */
  profile: 'serra' | 'plain' | 'rolling';
  /** Extensão do estudo em planta (m): limites de órbita, grade fina e mapa 2D. */
  extent: { x0: number; y0: number; x1: number; y1: number };
  roads: LandRoad[];
  water: LandWater[];
  /** Recuos DEMONSTRATIVOS usados no envelope da implantação. */
  setbackRule: { front: number; side: number; back: number; source: string | null; note: string };
  /** Pontos de referência do estudo (portão, mirante…), nunca serviços reais. */
  landmarks: { id: string; label: string; x: number; y: number }[];
  /** Núcleo urbano genérico ao fundo (industrial): só leitura de contexto, sem nome nem distância. */
  town?: { cx: number; cy: number; r: number } | null;
  /** Parâmetros do perfil de relevo (eixo do vale, amplitude…), compartilhados com o gerador. */
  relief: Record<string, number>;
}

/** Estudo de terreno livre: sem quadra, rua de condomínio ou equipamento. */
export interface LandStudy {
  schema: string;
  disclaimer: string;
  development: Development;
  land: LandSite;
  lots: Lot[];
  buildings: Building[];
  scenarios: ConstructionScenario[];
  sectors: Sector[];
}

/** Estudo navegável: condomínio (masterplan) ou terreno livre. */
export type Study = Masterplan | LandStudy;
export const isMasterplan = (s: Study): s is Masterplan => 'site' in s;
export const isLandStudy = (s: Study): s is LandStudy => 'land' in s;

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
