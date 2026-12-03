// Máquina de estados da jornada (arquitetura/ESTADOS.md).
// boot → ready → cinematic → enteringExplore → explore → leavingExplore → cinematic
// Tour é um modo análogo ao explore, com o mesmo contrato de handoff.
export type JourneyState =
  | 'boot'
  | 'ready'
  | 'cinematic'
  | 'enteringExplore'
  | 'explore'
  | 'leavingExplore'
  | 'enteringTour'
  | 'tour'
  | 'leavingTour'
  | 'fallback';

export type JourneyEvent =
  | 'loaded'
  | 'start'
  | 'enterExplore'
  | 'exploreReady'
  | 'leaveExplore'
  | 'returned'
  | 'enterTour'
  | 'tourReady'
  | 'leaveTour'
  | 'fail';

const T: Partial<Record<JourneyState, Partial<Record<JourneyEvent, JourneyState>>>> = {
  boot: { loaded: 'ready', fail: 'fallback' },
  ready: { start: 'cinematic', fail: 'fallback' },
  cinematic: { enterExplore: 'enteringExplore', enterTour: 'enteringTour', fail: 'fallback' },
  enteringExplore: { exploreReady: 'explore', leaveExplore: 'leavingExplore', fail: 'fallback' },
  explore: { leaveExplore: 'leavingExplore', fail: 'fallback' },
  leavingExplore: { returned: 'cinematic', fail: 'fallback' },
  enteringTour: { tourReady: 'tour', leaveTour: 'leavingTour', fail: 'fallback' },
  tour: { leaveTour: 'leavingTour', fail: 'fallback' },
  leavingTour: { returned: 'cinematic', fail: 'fallback' },
  fallback: {},
};

export function transition(state: JourneyState, event: JourneyEvent): JourneyState | null {
  return T[state]?.[event] ?? null;
}

export type CameraOwner = 'director' | 'transition' | 'orbit' | 'tour' | 'none';

/** Dono único da câmera para cada estado. Nunca dois controladores ativos. */
export function cameraOwnerFor(state: JourneyState): CameraOwner {
  switch (state) {
    case 'cinematic':
    case 'ready':
      return 'director';
    case 'enteringExplore':
    case 'leavingExplore':
    case 'enteringTour':
    case 'leavingTour':
      return 'transition';
    case 'explore':
      return 'orbit';
    case 'tour':
      return 'tour';
    default:
      return 'none';
  }
}

export const isFreeMode = (s: JourneyState) => s === 'explore' || s === 'enteringExplore' || s === 'leavingExplore';
export const isTourMode = (s: JourneyState) => s === 'tour' || s === 'enteringTour' || s === 'leavingTour';
