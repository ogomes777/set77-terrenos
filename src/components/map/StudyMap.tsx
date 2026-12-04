// Mapa 2D de qualquer estudo: masterplan (condomínio) ou terreno livre. Mesmos IDs do 3D.
import { isMasterplan, type Study } from '@/domain/types';
import { MasterplanSvg } from './MasterplanSvg';
import { LandMapSvg } from './LandMapSvg';

interface Props {
  study: Study;
  selectedId?: string | null;
  visibleIds?: Set<string> | null;
  onSelect?: (id: string) => void;
  title?: string;
  compact?: boolean;
}

export function StudyMap({ study, ...rest }: Props) {
  return isMasterplan(study) ? <MasterplanSvg plan={study} {...rest} /> : <LandMapSvg study={study} {...rest} />;
}
