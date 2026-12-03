// Amostra de situação: cor + textura (a cor nunca é o único indicador).
import { STATUS_COLOR } from '@/domain/lots';
import type { LotStatus } from '@/domain/types';

const BG: Record<LotStatus, string> = {
  available: STATUS_COLOR.available,
  held: `radial-gradient(rgba(23,37,31,.5) 1px, transparent 1.5px) 0 0/5px 5px, ${STATUS_COLOR.held}`,
  reserved: `repeating-linear-gradient(45deg, rgba(23,37,31,.45) 0 1.5px, transparent 1.5px 5px), ${STATUS_COLOR.reserved}`,
  sold: `repeating-linear-gradient(-45deg, rgba(243,240,233,.35) 0 1px, transparent 1px 3px), ${STATUS_COLOR.sold}`,
  unavailable: `repeating-linear-gradient(45deg, rgba(23,37,31,.35) 0 1px, transparent 1px 6px), repeating-linear-gradient(-45deg, rgba(23,37,31,.35) 0 1px, transparent 1px 6px), ${STATUS_COLOR.unavailable}`,
  unknown: `repeating-linear-gradient(-45deg, rgba(23,37,31,.25) 0 1px, transparent 1px 4px), ${STATUS_COLOR.unknown}`,
};

export function Swatch({ status }: { status: LotStatus }) {
  return <span className="swatch" style={{ background: BG[status] }} aria-hidden="true" />;
}
