import { isMasterplan, type Study } from '@/domain/types';
import { createCondoWorld } from './condo';
import { createLandWorld } from './land';
import { CONDO_STEPS, LAND_STEPS, type WorldBuildCtx, type WorldKit } from './types';

export type { WorldKit, WorldFrame } from './types';

export const worldSteps = (study: Study) => (isMasterplan(study) ? CONDO_STEPS : LAND_STEPS);

/** Um mundo por página, escolhido pelo tipo do estudo (condomínio ou terreno livre). */
export function createWorld(study: Study, ctx: WorldBuildCtx): Promise<WorldKit> {
  return isMasterplan(study) ? createCondoWorld(study, ctx) : createLandWorld(study, ctx);
}
