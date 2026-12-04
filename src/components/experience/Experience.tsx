'use client';
// Orquestra a página da jornada: um store, um runtime 3D opcional e as
// camadas editoriais/comerciais que funcionam com ou sem WebGL.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getRepository } from '@/adapters/repository';
import { STATUS_LABEL } from '@/domain/lots';
import { parcelTitle, verticalById } from '@/domain/verticals';
import { lotParam, resumeHref } from '@/domain/study';
import { transition } from '@/features/journey/machine';
import { JOURNEYS, sceneAt } from '@/features/journey/shots';
import { createStore, initialUiState, loadFavorites, saveFavorites, type UiState } from '@/features/selection/store';
import type { Runtime } from '@/spatial/runtime';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { ExperienceContext, type ExperienceApi } from './context';
import { Stage } from './Stage';
import { Scenes } from './Scenes';
import { LotSheet } from './LotSheet';
import { LotBrowser } from './LotBrowser';
import { CompareDialog, CompareTray } from './Compare';
import { Announcer, ChapterNav, HeaderActions, InquiryDialog, ModeBar, Notice } from './Overlays';

const FREE = new Set<UiState['journey']>(['enteringExplore', 'explore', 'leavingExplore']);
const TOUR = new Set<UiState['journey']>(['enteringTour', 'tour', 'leavingTour']);
const FLAT = new Set<UiState['spatial']>(['unsupported', 'declined', 'error', 'lost']);

export function Experience({ slug }: { slug: string }) {
  const study = useMemo(() => getRepository().studyBySlug(slug)!, [slug]);
  const vertical = verticalById(study.development.vertical);
  const journey = JOURNEYS[vertical.id];
  const lotById = useMemo(() => new Map(study.lots.map((l) => [l.id, l])), [study]);
  const [store] = useState(() => createStore({ ...initialUiState(study.scenarios[0].id), scene: journey.scenes[0].id }));
  const runtimeRef = useRef<Runtime | null>(null);
  const journeyRef = useRef<HTMLElement>(null);
  const metrics = useRef({ top: 0, span: 1 });
  const [notice, setNotice] = useState<string | null>(null);
  const [qa, setQa] = useState(false);

  const measure = useCallback(() => {
    const el = journeyRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    metrics.current = { top: r.top + window.scrollY, span: Math.max(1, r.height - window.innerHeight) };
  }, []);

  const api = useMemo<ExperienceApi>(() => {
    const a: ExperienceApi = {
      study,
      vertical,
      journey,
      title: (lot) => parcelTitle(lot, vertical.id),
      resume: (lotId, scenarioId) => resumeHref(study, lotId, scenarioId),
      store,
      lotById,
      qa: false,
      runtime: () => runtimeRef.current,
      getProgress() {
        const m = metrics.current;
        return Math.min(1, Math.max(0, (window.scrollY - m.top) / m.span));
      },
      goTo(p) {
        const m = metrics.current;
        const reduce = store.getState().reducedMotion;
        window.scrollTo({ top: m.top + Math.min(1, Math.max(0, p)) * m.span, behavior: reduce ? 'auto' : 'smooth' });
      },
      selectLot(id, opts = {}) {
        const { open = true, focus3d = true } = opts;
        if (id === null) {
          store.setState({ selectedLotId: null, detailOpen: false });
          return;
        }
        const lot = lotById.get(id);
        if (!lot || lot.publication !== 'published') return;
        store.setState((s) => ({ selectedLotId: id, detailOpen: open || s.detailOpen, hoveredLotId: null }));
        if (focus3d && store.getState().journey === 'explore') runtimeRef.current?.focusLot(id);
      },
      announce(text) {
        store.setState({ announcement: '' });
        requestAnimationFrame(() => store.setState({ announcement: text }));
      },
      openInquiry(lotId) {
        if (lotId) a.selectLot(lotId, { open: false });
        store.setState({ inquiryOpen: true });
      },
    };
    return a;
  }, [study, vertical, journey, store, lotById]);
  api.qa = qa;

  // medidas da jornada (fonte do progresso)
  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (journeyRef.current) ro.observe(journeyRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  // estado inicial do navegador: favoritos, movimento reduzido, deep link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQa(params.has('qa'));
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const forceReduce = params.get('motion') === 'reduce';
    const syncMotion = () => store.setState({ reducedMotion: forceReduce || mq.matches });
    syncMotion();
    mq.addEventListener('change', syncMotion);
    store.setState({ favorites: loadFavorites() });

    // deep link: ?lote= (condomínio) ou ?terreno= (terrenos livres); ?cenario= restaura o cenário
    const n = vertical.nouns;
    const cen = params.get('cenario');
    if (cen && study.scenarios.some((s) => s.id === cen)) store.setState({ scenarioId: cen });
    const deep = params.get(lotParam(vertical.id)) ?? params.get('lote') ?? params.get('terreno');
    if (deep) {
      const lot = lotById.get(deep);
      const Noun = n.one.charAt(0).toUpperCase() + n.one.slice(1);
      if (!lot) setNotice(`${Noun} “${deep.slice(0, 40)}” não ${n.feminine ? 'encontrada' : 'encontrado'} neste estudo. Escolha ${n.feminine ? 'outra' : 'outro'} no mapa ou na lista.`);
      else if (lot.publication !== 'published') setNotice(`${parcelTitle(lot, vertical.id)} foi ${n.feminine ? 'retirada' : 'retirado'} do estudo e não está mais ${n.feminine ? 'publicada' : 'publicado'}. Escolha ${n.feminine ? 'outra' : 'outro'} no mapa ou na lista.`);
      else api.selectLot(lot.id, { open: true });
    }
    document.documentElement.classList.add('has-experience');
    return () => {
      mq.removeEventListener('change', syncMotion);
      document.documentElement.classList.remove('has-experience');
    };
  }, [api, lotById, store, study, vertical]);

  // efeitos colaterais do estado: classes, URL, favoritos, anúncios
  useEffect(() => {
    let prev = store.getState();
    const html = document.documentElement;
    const unsub = store.subscribe(() => {
      const s = store.getState();
      if (s.journey !== prev.journey) {
        const free = FREE.has(s.journey);
        const tour = TOUR.has(s.journey);
        html.classList.toggle('is-exploring', free);
        html.classList.toggle('is-touring', tour);
        html.classList.toggle('is-locked', free || tour);
      }
      if (s.spatial !== prev.spatial) {
        // sem cena 3D, o texto volta ao fluxo normal da página (mapa e controles sempre alcançáveis)
        html.classList.toggle('is-flat', FLAT.has(s.spatial));
      }
      if ((s.spatial === 'lost' || s.spatial === 'error') && s.spatial !== prev.spatial) {
        const j = transition(s.journey, 'fail');
        if (j) store.setState({ journey: j });
      }
      if (s.favorites !== prev.favorites) saveFavorites(s.favorites);
      if (s.selectedLotId !== prev.selectedLotId || s.scenarioId !== prev.scenarioId) {
        // URL de retomada: terreno e cenário, sem dado pessoal
        const u = new URL(window.location.href);
        const key = lotParam(vertical.id);
        if (s.selectedLotId) u.searchParams.set(key, s.selectedLotId);
        else u.searchParams.delete(key);
        if (s.scenarioId !== study.scenarios[0].id) u.searchParams.set('cenario', s.scenarioId);
        else u.searchParams.delete('cenario');
        window.history.replaceState(window.history.state, '', u);
      }
      if (s.selectedLotId !== prev.selectedLotId) {
        const lot = s.selectedLotId ? lotById.get(s.selectedLotId) : null;
        const fem = vertical.nouns.feminine;
        if (lot) api.announce(`${parcelTitle(lot, vertical.id)} ${fem ? 'selecionada' : 'selecionado'}. ${lot.status === 'unknown' ? 'Situação não informada (estudo conceitual).' : `${STATUS_LABEL[lot.status]}.`}`);
      }
      prev = s;
    });
    html.classList.toggle('is-flat', FLAT.has(prev.spatial));
    return () => {
      unsub();
      html.classList.remove('is-exploring', 'is-touring', 'is-locked', 'is-flat');
    };
  }, [api, lotById, store, study, vertical]);

  // cena ativa do texto: troca sincronizada ao progresso da rolagem (sem texto passando sob o cabeçalho)
  useEffect(() => {
    const sections = new Map<string, HTMLElement>();
    document.querySelectorAll<HTMLElement>('section[data-scene]').forEach((el) => sections.set(el.dataset.scene!, el));
    let current = '';
    let raf = 0;
    const update = () => {
      raf = 0;
      const id = sceneAt(journey, api.getProgress()).id;
      if (id === current) return;
      sections.get(current)?.classList.remove('is-active');
      sections.get(id)?.classList.add('is-active', 'is-visible');
      // a conversa fica em fluxo normal: cabeçalho ganha fundo e o selo sai de cima do formulário
      document.documentElement.classList.toggle('is-flow', id === 'conversation');
      current = id;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    // Tab em um texto de outra cena leva a jornada até ela
    const onFocus = (e: FocusEvent) => {
      // modo plano (sem 3D): as cenas estão em fluxo normal e o foco já rola até o elemento.
      // Saltar para a posição da cena no layout fixo moveria a página entre o mousedown e o click.
      if (document.documentElement.classList.contains('is-flat')) return;
      const sec = (e.target as HTMLElement).closest<HTMLElement>('section[data-scene]');
      if (!sec || sec.classList.contains('is-active')) return;
      const def = journey.scenes.find((x) => x.id === sec.dataset.scene);
      if (!def) return;
      const m = metrics.current;
      window.scrollTo({ top: m.top + (def.range[0] + (def.range[1] - def.range[0]) * 0.3) * m.span, behavior: 'auto' });
      update();
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    document.addEventListener('focusin', onFocus);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('focusin', onFocus);
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('is-flow');
    };
  }, [api, journey]);

  // teclado global: ESC fecha a camada mais recente; setas no tour
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = store.getState();
      if (e.key === 'Escape') {
        if (s.detailOpen) store.setState({ detailOpen: false });
        else if (s.browserOpen) store.setState({ browserOpen: false });
        else if (s.journey === 'explore') runtimeRef.current?.leaveExplore();
        else if (s.journey === 'tour') runtimeRef.current?.leaveTour();
        else return;
        e.preventDefault();
      } else if (s.journey === 'tour' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        const t = e.target as HTMLElement;
        if (t.closest('input, textarea, select')) return;
        runtimeRef.current?.tourGo(s.tourStop + (e.key === 'ArrowRight' ? 1 : -1));
        e.preventDefault();
      }
    };
    // links com data-action continuam funcionando sem JS (vão para a página do estudo)
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
      if (!el || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const action = el.dataset.action;
      if (action === 'open-browser') {
        e.preventDefault();
        store.setState({ browserOpen: true });
      } else if (action === 'open-inquiry') {
        e.preventDefault();
        store.setState({ inquiryOpen: true });
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [store]);

  return (
    <ExperienceContext.Provider value={api}>
      <SiteHeader actions={<HeaderActions />} />
      <Stage runtimeRef={runtimeRef} />
      <main id="conteudo" ref={journeyRef} className="journey" data-vertical={vertical.id} tabIndex={-1}>
        <Scenes />
      </main>
      <SiteFooter />
      <ChapterNav />
      <ModeBar />
      <CompareTray />
      <LotBrowser />
      <LotSheet />
      <CompareDialog />
      <InquiryDialog />
      {notice && <Notice text={notice} onClose={() => setNotice(null)} />}
      <Announcer />
      <p className="concept-flag" aria-hidden="true">
        Estudo conceitual · geometria e dados fictícios
      </p>
    </ExperienceContext.Provider>
  );
}
