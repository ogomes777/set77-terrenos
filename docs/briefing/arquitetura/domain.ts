// Contrato de referência; adaptar ao projeto real. Não representa backend implementado.
export type Vertical = 'condominium' | 'nature' | 'industrial' | 'estates';
export type LotStatus = 'available' | 'held' | 'reserved' | 'sold' | 'unavailable' | 'unknown';
export type Provenance = { source: string; revision: string; verifiedAt: string | null; concept: boolean };
export interface Development {
  id: string; slug: string; title: string; vertical: Vertical;
  concept: boolean; amenities: Amenity[]; lotIds: string[];
  geometry: { uri: string | null; crs: string | null; origin: [number,number,number] | null; unit: 'm' };
  provenance: Provenance;
}
export interface Amenity { id: string; title: string; status: 'planned' | 'built' | 'unknown'; position: [number,number,number] | null }
export interface Lot {
  id: string; developmentId: string; block: string | null; code: string;
  areaM2: number | null; priceCents: number | null; currency: 'BRL';
  status: LotStatus; version: number; updatedAt: string;
  boundary: [number,number][] | null; geometryId: string | null;
  scenarioIds: string[]; provenance: Provenance;
}
export interface ConstructionScenario {
  id: string; title: string; modelUri: string | null; footprintM2: number | null;
  conceptual: boolean; compatibleLotIds: string[]; restrictionsSource: string | null;
}
export type PublicLot = Lot; // Não acrescentar comprador, contrato ou dados internos a este DTO.
export interface InquiryInput {
  developmentId: string; lotId: string | null; scenarioId: string | null;
  name: string; replyTo: string; message: string; noticeVersion: string;
  source: { channel: string; campaign?: string }; idempotencyKey: string;
}
export type InquiryResult = { mode:'demo'; status:'preparedLocally'; summary:string } | { mode:'live'; status:'received'; id:string };
