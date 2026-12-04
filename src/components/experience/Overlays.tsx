'use client';
// Camadas pequenas da jornada: ações do cabeçalho, barra de modo (explorar/tour),
// carregamento, capítulos, aviso, região viva e diálogo de interesse.
import { useEffect, useMemo, useState } from 'react';
import { sceneAt, sceneById } from '@/features/journey/shots';
import { collectionHref } from '@/domain/study';
import { CloseButton, Dialog } from '@/components/ui/Dialog';
import { InquiryForm } from '@/components/inquiry/InquiryForm';
import { useExperience, useUi } from './context';

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function HeaderActions() {
  const { study, vertical, store } = useExperience();
  const spatial = useUi((s) => s.spatial);
  const night = useUi((s) => s.timeOfDay === 'night');
  const favCount = useUi((s) => s.favorites.length);
  return (
    <nav className="header-actions" aria-label="Principal">
      {spatial === 'ready' && (
        <button type="button" className="btn btn-quiet hide-sm" aria-pressed={night} onClick={() => store.setState({ timeOfDay: night ? 'day' : 'night' })}>
          {night ? 'Noite' : 'Dia'}
        </button>
      )}
      <a className="btn btn-quiet" href={collectionHref(study)} data-action="open-browser">
        {cap(vertical.nouns.many)}
        {favCount ? <span className="note"> · {favCount}♥</span> : null}
      </a>
      {/* abre o interesse com o contexto da vertente na tela; sem JS, desce até a conversa no fim da página */}
      <a className="btn btn-primary" href="#conversar" data-action="open-inquiry">
        Conversar
      </a>
    </nav>
  );
}

export function ModeBar() {
  const { runtime, store, journey: J, vertical, aid } = useExperience();
  const journey = useUi((s) => s.journey);
  const tourStop = useUi((s) => s.tourStop);
  const spatial = useUi((s) => s.spatial);
  const step = useUi((s) => s.loadStep);
  const msg = useUi((s) => s.spatialMessage);
  const [dismissed, setDismissed] = useState(false);

  if (spatial === 'loading' || (spatial === 'pending' && step.total)) {
    const pct = step.total ? Math.round((step.done / step.total) * 100) : 5;
    return (
      <div className="loader" role="status" aria-live="polite">
        <span>Montando o lugar · {step.label || 'preparando'}</span>
        <span className="bar" aria-hidden="true">
          <i style={{ width: `${pct}%` }} />
        </span>
      </div>
    );
  }
  if ((spatial === 'unsupported' || spatial === 'error' || spatial === 'lost' || spatial === 'declined') && msg && !dismissed) {
    return (
      <div className="loader" role="status">
        <span>{msg}</span>
        {(spatial === 'declined' || spatial === 'lost') && (
          <button type="button" className="btn" style={{ minHeight: 36 }} onClick={() => window.dispatchEvent(new Event('terrenos:reload3d'))}>
            {spatial === 'lost' ? 'Recarregar cena 3D' : 'Carregar cena 3D'}
          </button>
        )}
        <a className="btn btn-quiet" href={`#${aid(sceneById(J, J.vertical === 'condominium' ? 'masterplan' : J.chooseScene)?.anchor ?? 'conteudo')}`} style={{ minHeight: 36 }}>
          Ver mapa
        </a>
        <button type="button" className="btn btn-quiet" style={{ minHeight: 36 }} onClick={() => setDismissed(true)} aria-label="Dispensar aviso">
          ×
        </button>
      </div>
    );
  }
  if (journey === 'explore' || journey === 'enteringExplore' || journey === 'leavingExplore') {
    const busy = journey !== 'explore';
    return (
      <div className="modebar" role="toolbar" aria-label="Exploração livre" data-testid="explore-bar">
        <button type="button" className="btn btn-primary" onClick={() => runtime()?.leaveExplore()} disabled={journey === 'leavingExplore'}>
          Voltar à jornada
        </button>
        <button type="button" className="icon-btn" aria-label="Aproximar" onClick={() => runtime()?.zoom(0.75)} disabled={busy}>
          +
        </button>
        <button type="button" className="icon-btn" aria-label="Afastar" onClick={() => runtime()?.zoom(1.33)} disabled={busy}>
          −
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => runtime()?.resetExplore()} disabled={busy}>
          Recentrar
        </button>
        <button type="button" className="btn btn-quiet" onClick={() => store.setState({ browserOpen: true })}>
          {cap(vertical.nouns.many)}
        </button>
        <span className="hint">Arraste para girar · role ou pinça para aproximar · Esc volta</span>
      </div>
    );
  }
  if (journey === 'tour' || journey === 'enteringTour' || journey === 'leavingTour') {
    const busy = journey !== 'tour';
    return (
      <div className="modebar" role="toolbar" aria-label={vertical.id === 'industrial' ? 'Tour da instalação' : 'Tour da casa'} data-testid="tour-bar">
        <button type="button" className="icon-btn" aria-label="Ambiente anterior" onClick={() => runtime()?.tourGo(tourStop - 1)} disabled={busy}>
          ‹
        </button>
        <span className="hint" aria-live="polite" style={{ minWidth: 110, textAlign: 'center', fontWeight: 600, color: 'var(--ink)' }}>
          {J.tourLabels[tourStop]} · {tourStop + 1}/{J.tourLabels.length}
        </span>
        <button type="button" className="icon-btn" aria-label="Próximo ambiente" onClick={() => runtime()?.tourGo(tourStop + 1)} disabled={busy}>
          ›
        </button>
        <button type="button" className="btn btn-primary" onClick={() => runtime()?.leaveTour()} disabled={journey === 'leavingTour'}>
          Sair do tour
        </button>
      </div>
    );
  }
  return null;
}

export function ChapterNav() {
  const { getProgress, journey, aid, segment } = useExperience();
  const [current, setCurrent] = useState(journey.scenes[0].id);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setCurrent(sceneAt(journey, getProgress()).id);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [getProgress, journey]);
  return (
    <nav className="chapters" aria-label="Capítulos da jornada">
      {journey.scenes.map((s) => {
        // na landing, a última faixa das vertentes do meio é a passagem para a seguinte
        const bridge = s.id === 'conversation' && segment?.next;
        return (
        <a key={s.id} href={`#${aid(bridge ? 'a-seguir' : s.anchor)}`} aria-current={current === s.id ? 'step' : undefined}>
          <span>{bridge ? segment.next!.title : s.label}</span>
          <i aria-hidden="true" />
        </a>
        );
      })}
    </nav>
  );
}

export function Announcer() {
  const text = useUi((s) => s.announcement);
  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true" data-testid="announcer">
      {text}
    </div>
  );
}

export function Notice({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <div className="notice" role="alert" data-testid="notice">
      <span>{text}</span>
      <button type="button" className="btn" onClick={onClose}>
        Entendi
      </button>
    </div>
  );
}

export function InquiryDialog() {
  const { study, vertical, store, lotById, resume } = useExperience();
  const open = useUi((s) => s.inquiryOpen);
  const id = useUi((s) => s.selectedLotId);
  const scenarioId = useUi((s) => s.scenarioId);
  const lot = (id ? lotById.get(id) : null) ?? null;
  const ctx = useMemo(() => {
    const building = lot ? study.buildings.find((b) => b.lotId === lot.id) : null;
    const scenario = lot && !building ? study.scenarios.find((s) => s.id === scenarioId) ?? null : null;
    return {
      vertical: study.development.vertical,
      development: study.development,
      lot,
      scenario,
      link: resume(lot?.id ?? null, scenario?.id ?? null),
    };
  }, [study, lot, scenarioId, resume]);
  const close = () => store.setState({ inquiryOpen: false });
  return (
    <Dialog open={open} onClose={close} labelledBy="inquiry-dialog-title" testId="inquiry-dialog">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 12 }}>
        <p className="eyebrow" id="inquiry-dialog-title">
          Interesse com contexto
        </p>
        <CloseButton onClick={close} label="Fechar" />
      </div>
      <InquiryForm ctx={ctx} heading={lot ? `Conversar sobre ${vertical.nouns.this}` : 'Conversar sobre o estudo'} autoFocus />
    </Dialog>
  );
}
