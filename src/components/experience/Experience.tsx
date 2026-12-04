'use client';
// Orquestra a página da jornada: um store, um runtime 3D opcional e as
// camadas editoriais/comerciais que funcionam com ou sem WebGL.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getRepository } from '@/adapters/repository';
import { STATUS_LABEL } from '@/domain/lots';
import { parcelTitle, verticalById, type VerticalInfo } from '@/domain/verticals';
import { lotParam, resumeHref } from '@/domain/study';
import { transition } from '@/features/journey/machine';
import { JOURNEYS, sceneAt } from '@/features/journey/shots';
import { createStore, initialUiState, loadFavorites, saveFavorites, type UiState } from '@/features/selection/store';
import type { Runtime } from '@/spatial/runtime';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { ExperienceContext, type ExperienceApi, type SegmentInfo } from './context';
import { Stage } from './Stage';
import { Scenes } from './Scenes';
import { LotSheet } from './LotSheet';
import { LotBrowser } from './LotBrowser';
import { CompareDialog, CompareTray } from './Compare';
import { Announcer, ChapterNav, HeaderActions, InquiryDialog, ModeBar, Notice } from './Overlays';

const FREE = new Set<UiState['journey']>(['enteringExplore', 'explore', 'leavingExplore']);
const TOUR = new Set<UiState['journey']>(['enteringTour', 'tour', 'leavingTour']);
const FLAT = new Set<UiState['spatial']>(['unsupported', 'declined', 'error', 'lost']);

/** Uma vertente dentro da landing contínua: posição, a seguinte e onde ficam as ações do cabeçalho. */
export interface SegmentProps {
  index: number;
  count: number;
  next: VerticalInfo | null;
  headerSlot: HTMLElement | null;
}

/** Distância (em alturas de tela) para montar o 3D de uma vertente antes de ela chegar, e para desmontar depois. */
const WARM_IN = 2.5;
const WARM_OUT = 4;

export function Experience({ slug, segment }: { slug: string; segment?: SegmentProps }) {
  const study = useMemo(() => getRepository().studyBySlug(slug)!, [slug]);
  const vertical = verticalById(study.development.vertical);
  const journey = JOURNEYS[vertical.id];
  const lotById = useMemo(() => new Map(study.lots.map((l) => [l.id, l])), [study]);
  const [store] = useState(() => createStore({ ...initialUiState(study.scenarios[0].id), scene: journey.scenes[0].id }));
  const runtimeRef = useRef<Runtime | null>(null);
  const journeyRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const lead = !segment || segment.index === 0;
  // a vertente ativa é a que está no meio da tela; a primeira começa ativa (texto antes da hidratação)
  const [active, setActive] = useState(lead);
  const [warm, setWarm] = useState(lead);
  const activeRef = useRef(lead);
  const visibleRef = useRef(lead);
  const segInfo = useMemo<SegmentInfo | null>(() => (segment ? { index: segment.index, count: segment.count, next: segment.next } : null), [segment]);
  const prefix = lead ? '' : `${vertical.slug}-`;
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
      // a conversa só existe no fim da página: os ids dela não levam prefixo
      aid: (anchor) => (anchor.startsWith('conversar') || anchor === 'interesse' ? anchor : prefix + anchor),
      segment: segInfo,
      isActive: () => activeRef.current,
      isVisible: () => visibleRef.current,
    };
    return a;
  }, [study, vertical, journey, store, lotById, prefix, segInfo]);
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
    store.setState({ favorites: loadFavorites().filter((id) => lotById.has(id)) });

    // deep link: ?lote= (condomínio) ou ?terreno= (terrenos livres); ?cenario= restaura o cenário
    const n = vertical.nouns;
    const cen = params.get('cenario');
    if (cen && study.scenarios.some((s) => s.id === cen)) store.setState({ scenarioId: cen });
    const deep = params.get(lotParam(vertical.id)) ?? params.get('lote') ?? params.get('terreno');
    if (deep && (!segment || lotById.has(deep))) {
      const lot = lotById.get(deep);
      const Noun = n.one.charAt(0).toUpperCase() + n.one.slice(1);
      // na landing, abrir o terreno de outra vertente desce a página até ela
      if (segment && !lead && lot?.publication === 'published') {
        const choose = journey.scenes.find((x) => x.id === journey.chooseScene)!;
        requestAnimationFrame(() => {
          measure();
          const m = metrics.current;
          window.scrollTo({ top: m.top + (choose.range[0] + (choose.range[1] - choose.range[0]) * 0.3) * m.span, behavior: 'auto' });
        });
      }
      if (!lot) setNotice(`${Noun} “${deep.slice(0, 40)}” não ${n.feminine ? 'encontrada' : 'encontrado'} neste estudo. Escolha ${n.feminine ? 'outra' : 'outro'} no mapa ou na lista.`);
      else if (lot.publication !== 'published') setNotice(`${parcelTitle(lot, vertical.id)} foi ${n.feminine ? 'retirada' : 'retirado'} do estudo e não está mais ${n.feminine ? 'publicada' : 'publicado'}. Escolha ${n.feminine ? 'outra' : 'outro'} no mapa ou na lista.`);
      else api.selectLot(lot.id, { open: true });
    }
    document.documentElement.classList.add('has-experience');
    return () => {
      mq.removeEventListener('change', syncMotion);
      document.documentElement.classList.remove('has-experience');
    };
  }, [api, lotById, store, study, vertical, segment, lead, journey, measure]);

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
        journeyRef.current?.classList.toggle('is-flat', FLAT.has(s.spatial));
        if (activeRef.current) html.classList.toggle('is-flat', FLAT.has(s.spatial));
      }
      if ((s.spatial === 'lost' || s.spatial === 'error') && s.spatial !== prev.spatial) {
        const j = transition(s.journey, 'fail');
        if (j) store.setState({ journey: j });
      }
      // favoritos de todas as vertentes ficam na mesma chave: cada uma regrava só os seus
      if (s.favorites !== prev.favorites) saveFavorites([...loadFavorites().filter((id) => !lotById.has(id)), ...s.favorites]);
      if (activeRef.current && (s.selectedLotId !== prev.selectedLotId || s.scenarioId !== prev.scenarioId)) {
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
    journeyRef.current?.classList.toggle('is-flat', FLAT.has(prev.spatial));
    if (activeRef.current) html.classList.toggle('is-flat', FLAT.has(prev.spatial));
    return () => {
      unsub();
      html.classList.remove('is-exploring', 'is-touring', 'is-locked', 'is-flat');
    };
  }, [api, lotById, store, study, vertical]);

  // cena ativa do texto: troca sincronizada ao progresso da rolagem (sem texto passando sob o cabeçalho).
  // Na landing, a mesma passada decide se esta vertente está no meio da tela (texto, cabeçalho, URL),
  // a opacidade do palco (a paisagem seguinte entra por cima da anterior, sem corte) e quando montar o 3D.
  useEffect(() => {
    const root = journeyRef.current!;
    const sections = new Map<string, HTMLElement>();
    root.querySelectorAll<HTMLElement>('section[data-scene]').forEach((el) => sections.set(el.dataset.scene!, el));
    const html = document.documentElement;
    let current = '';
    let raf = 0;
    let warmNow = lead;
    let flowByMe = false;
    const update = () => {
      raf = 0;
      let on = true;
      if (segment) {
        const r = root.getBoundingClientRect();
        const h = window.innerHeight;
        on = r.top <= h * 0.5 && r.bottom > h * 0.5;
        // palco: a primeira vertente fica opaca; as seguintes entram por cima ao longo de uma altura de tela
        const opacity = lead ? 1 : Math.min(1, Math.max(0, 1 - r.top / h));
        const visible = opacity > 0 && r.bottom > 0;
        const st = stageRef.current;
        if (st) {
          st.style.opacity = String(opacity);
          st.style.visibility = visible ? 'visible' : 'hidden';
        }
        if (visible !== visibleRef.current) {
          visibleRef.current = visible;
          runtimeRef.current?.setActive(visible);
        }
        const dist = r.top > h ? (r.top - h) / h : r.bottom < 0 ? -r.bottom / h : 0;
        const w = warmNow ? dist < WARM_OUT : dist < WARM_IN;
        if (w !== warmNow) {
          warmNow = w;
          setWarm(w);
        }
        if (on !== activeRef.current) {
          activeRef.current = on;
          setActive(on);
          if (on) {
            html.classList.toggle('is-flat', root.classList.contains('is-flat'));
            const qa = window.__TERRENOS_QA_SEGMENTS__?.[vertical.id];
            if (qa) window.__TERRENOS_QA__ = qa;
          }
        }
      }
      const id = on ? sceneAt(journey, api.getProgress()).id : '';
      if (id === current) return;
      sections.get(current)?.classList.remove('is-active');
      if (id) sections.get(id)?.classList.add('is-active', 'is-visible');
      // a conversa fica em fluxo normal: cabeçalho ganha fundo e o selo sai de cima do formulário
      // (a passagem entre vertentes usa a faixa da conversa, mas fica na camada fixa)
      const flow = id === 'conversation' && !sections.get(id)?.classList.contains('scene-bridge');
      if (flow || flowByMe) html.classList.toggle('is-flow', flow);
      flowByMe = flow;
      current = id;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    // Tab em um texto de outra cena leva a jornada até ela
    const onFocus = (e: FocusEvent) => {
      // modo plano (sem 3D): as cenas estão em fluxo normal e o foco já rola até o elemento.
      // Saltar para a posição da cena no layout fixo moveria a página entre o mousedown e o click.
      if (root.classList.contains('is-flat')) return;
      const sec = (e.target as HTMLElement).closest<HTMLElement>('section[data-scene]');
      if (!sec || !root.contains(sec) || sec.classList.contains('is-active')) return;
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
      if (flowByMe) html.classList.remove('is-flow');
    };
  }, [api, journey, segment, lead, vertical]);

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
      // na landing, o cabeçalho e os atalhos falam com a vertente que está na tela
      if (!activeRef.current) return;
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

  const Root = segment ? 'div' : 'main';
  const headerActions = segment ? (active && segment.headerSlot ? createPortal(<HeaderActions />, segment.headerSlot) : null) : null;
  return (
    <ExperienceContext.Provider value={api}>
      {!segment && <SiteHeader actions={<HeaderActions />} />}
      {headerActions}
      <Stage runtimeRef={runtimeRef} stageRef={stageRef} warm={warm} />
      <Root
        id={segment ? vertical.slug : 'conteudo'}
        ref={journeyRef as React.Ref<HTMLDivElement>}
        className="journey"
        data-vertical={vertical.id}
        data-lead={lead ? '' : undefined}
        tabIndex={-1}
      >
        <Scenes />
      </Root>
      {!segment && <SiteFooter />}
      {active && <ChapterNav />}
      {active && <ModeBar />}
      {active && <CompareTray />}
      <LotBrowser />
      <LotSheet />
      <CompareDialog />
      <InquiryDialog />
      {notice && <Notice text={notice} onClose={() => setNotice(null)} />}
      <Announcer />
      {!segment && (
        <p className="concept-flag" aria-hidden="true">
          Estudo conceitual · geometria e dados fictícios
        </p>
      )}
    </ExperienceContext.Provider>
  );
}
