import { describe, expect, it, vi } from 'vitest';
import { MAX_COMPARE, createStore, initialUiState, toggleCompare, toggleFavorite } from '@/features/selection/store';
import { cameraOwnerFor, transition, type JourneyState } from '@/features/journey/machine';
import { JOURNEYS, buildDoneProgress, sceneAt } from '@/features/journey/shots';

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

describe('registro de cenas por vertente', () => {
  const all = Object.values(JOURNEYS);
  it('quatro jornadas, faixas contíguas de 0 a 1', () => {
    expect(all.map((j) => j.vertical).sort()).toEqual(['condominium', 'estates', 'industrial', 'nature']);
    for (const J of all) {
      const S = J.scenes;
      expect(S[0].range[0]).toBe(0);
      expect(S[S.length - 1].range[1]).toBe(1);
      for (let i = 1; i < S.length; i++) expect(S[i].range[0], `${J.vertical}/${S[i].id}`).toBe(S[i - 1].range[1]);
      expect(sceneAt(J, 0).id).toBe(S[0].id);
      expect(sceneAt(J, 1).id).toBe('conversation');
      expect(new Set(S.map((s) => s.anchor)).size).toBe(S.length);
    }
    expect(sceneAt(JOURNEYS.condominium, 0.6).id).toBe('choose');
  });
  it('condomínio mantém a v0.1: construção em Imaginar, corte em Entrar', () => {
    const J = JOURNEYS.condominium;
    expect(sceneAt(J, J.construction[0]).id).toBe('imagine');
    expect(sceneAt(J, J.construction[1]).id).toBe('imagine');
    expect(sceneAt(J, J.cutaway[0]).id).toBe('enter');
  });
  it('construção acontece inteira na cena de implantação dos terrenos livres', () => {
    for (const v of ['nature', 'industrial', 'estates'] as const) {
      const J = JOURNEYS[v];
      expect(sceneAt(J, J.construction[0]).id).toBe('implant');
      expect(sceneAt(J, J.construction[1]).id).toBe('implant');
      expect(sceneAt(J, buildDoneProgress(J)).id).toBe('implant');
      expect(J.cutaway[0]).toBeGreaterThan(J.construction[1]);
      // a seleção acontece antes da construção, numa cena que aceita toque no 3D
      const choose = J.scenes.find((s) => s.id === J.chooseScene)!;
      expect(choose.pickable).toBe(true);
      expect(choose.range[1]).toBeLessThanOrEqual(J.construction[0]);
      expect(J.tourLabels).toHaveLength(4);
    }
  });
  it('sem cenas de condomínio nas vertentes de terreno livre', () => {
    for (const v of ['nature', 'industrial', 'estates'] as const) {
      const ids = JOURNEYS[v].scenes.map((s) => s.id);
      for (const condoOnly of ['daily-life', 'masterplan', 'arrival']) expect(ids).not.toContain(condoOnly);
    }
  });
});
