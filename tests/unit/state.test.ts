import { describe, expect, it, vi } from 'vitest';
import { MAX_COMPARE, createStore, initialUiState, toggleCompare, toggleFavorite } from '@/features/selection/store';
import { cameraOwnerFor, transition, type JourneyState } from '@/features/journey/machine';
import { CONSTRUCTION_RANGE, CUTAWAY_RANGE, SCENES, sceneAt } from '@/features/journey/shots';

describe('store de seleção', () => {
  it('não notifica quando nada muda', () => {
    const s = createStore(initialUiState('sc-terrea'));
    const l = vi.fn();
    s.subscribe(l);
    s.setState({ selectedLotId: null });
    expect(l).not.toHaveBeenCalled();
    s.setState({ selectedLotId: 'e01-b07' });
    expect(l).toHaveBeenCalledTimes(1);
  });
  it('comparação limitada e favoritos alternam', () => {
    let list: string[] = [];
    for (const id of ['a', 'b', 'c']) list = toggleCompare(list, id).list;
    const r = toggleCompare(list, 'd');
    expect(r.rejected).toBe(true);
    expect(r.list).toHaveLength(MAX_COMPARE);
    expect(toggleCompare(list, 'a').list).toEqual(['b', 'c']);
    expect(toggleFavorite(toggleFavorite([], 'x'), 'x')).toEqual([]);
  });
});

describe('máquina da jornada', () => {
  it('caminho guiado ⇄ livre ⇄ tour com retorno explícito', () => {
    let s: JourneyState = 'boot';
    for (const e of ['loaded', 'start', 'enterExplore', 'exploreReady', 'leaveExplore', 'returned', 'enterTour', 'tourReady', 'leaveTour', 'returned'] as const) {
      const n = transition(s, e);
      expect(n, `${s} --${e}`).not.toBeNull();
      s = n!;
    }
    expect(s).toBe('cinematic');
    expect(transition('explore', 'enterTour')).toBeNull();
    expect(transition('boot', 'enterExplore')).toBeNull();
    expect(transition('fallback', 'start')).toBeNull();
  });
  it('um único dono de câmera por estado', () => {
    expect(cameraOwnerFor('cinematic')).toBe('director');
    expect(cameraOwnerFor('enteringExplore')).toBe('transition');
    expect(cameraOwnerFor('explore')).toBe('orbit');
    expect(cameraOwnerFor('tour')).toBe('tour');
    expect(cameraOwnerFor('fallback')).toBe('none');
  });
});

describe('registro de cenas', () => {
  it('faixas contíguas de 0 a 1', () => {
    expect(SCENES[0].range[0]).toBe(0);
    expect(SCENES[SCENES.length - 1].range[1]).toBe(1);
    for (let i = 1; i < SCENES.length; i++) expect(SCENES[i].range[0]).toBe(SCENES[i - 1].range[1]);
    expect(sceneAt(0).id).toBe('territory');
    expect(sceneAt(1).id).toBe('conversation');
    expect(sceneAt(0.6).id).toBe('choose');
  });
  it('construção acontece em Imaginar e o corte começa em Entrar', () => {
    expect(sceneAt(CONSTRUCTION_RANGE[0]).id).toBe('imagine');
    expect(sceneAt(CONSTRUCTION_RANGE[1]).id).toBe('imagine');
    expect(sceneAt(CUTAWAY_RANGE[0]).id).toBe('enter');
  });
});
