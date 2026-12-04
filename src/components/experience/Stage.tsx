'use client';
// Palco: canvas fixo, pôster e camada de POIs. O runtime 3D é importado sob
// demanda depois do primeiro paint; sem WebGL (ou com economia de dados) a
// jornada segue com pôster, mapa 2D e lista.
import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { buildMarkers } from '@/features/journey/pois';
import { transition } from '@/features/journey/machine';
import type { QualityTier } from '@/features/selection/store';
import type { Runtime } from '@/spatial/runtime';
import { useExperience, useUi } from './context';

function webgl2Available(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function pickQuality(params: URLSearchParams): QualityTier {
  const q = params.get('q');
  if (q === 'full' || q === 'balanced' || q === 'static') return q;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency ?? 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  if (coarse || cores <= 4 || mem <= 4 || window.innerWidth < 900) return 'balanced';
  return 'full';
}

declare global {
  interface Window {
    __TERRENOS_QA__?: Record<string, unknown>;
    /** QA na landing: um registro por vertente; __TERRENOS_QA__ aponta para o da vertente na tela. */
    __TERRENOS_QA_SEGMENTS__?: Record<string, Record<string, unknown>>;
  }
}

export function Stage({ runtimeRef, stageRef, warm = true }: { runtimeRef: MutableRefObject<Runtime | null>; stageRef?: MutableRefObject<HTMLDivElement | null>; warm?: boolean }) {
  const api = useExperience();
  const { store, study } = api;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const poiRef = useRef<HTMLDivElement>(null);
  const [bootKey, setBootKey] = useState(0);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const spatial = useUi((s) => s.spatial);
  const journey = useUi((s) => s.journey);
  const pois = useRef(buildMarkers(study)).current;

  // decide se a cena 3D pode carregar
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('nowebgl') || !webgl2Available()) {
      store.setState({ spatial: 'unsupported', journey: 'fallback', spatialMessage: 'Este navegador não oferece WebGL 2. Mapa, lista e fichas continuam disponíveis.' });
      setAllowed(false);
      return;
    }
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (saveData && !params.has('force3d')) {
      store.setState({ spatial: 'declined', spatialMessage: 'Economia de dados ativa: a cena 3D só carrega se você pedir.' });
      setAllowed(false);
      return;
    }
    setAllowed(true);
  }, [store]);

  useEffect(() => {
    if (!allowed) return;
    // na landing, o 3D de uma vertente só é montado quando ela se aproxima da tela
    if (!warm) {
      const sp = store.getState().spatial;
      if (sp === 'ready' || sp === 'loading') store.setState({ spatial: 'pending', loadStep: { done: 0, total: 0, label: '' } });
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ac = new AbortController();
    const params = new URLSearchParams(window.location.search);
    const qa = params.has('qa');
    // adiado: deixa o conteúdo editorial pintar primeiro e evita montar duas vezes no StrictMode
    const timer = window.setTimeout(async () => {
      store.setState({ spatial: 'loading', spatialMessage: null });
      try {
        const mod = await import('@/spatial/runtime');
        if (ac.signal.aborted) return;
        const rt = await mod.createRuntime({
          canvas,
          study,
          store,
          getProgress: api.getProgress,
          poiLayer: poiRef.current,
          quality: pickQuality(params),
          adaptive: !params.has('q'),
          qa,
          signal: ac.signal,
          onFirstFrame: () => {
            const s = store.getState();
            let j = transition(s.journey, 'loaded') ?? s.journey;
            j = transition(j, 'start') ?? j;
            store.setState({ spatial: 'ready', journey: j });
          },
        });
        if (ac.signal.aborted) {
          rt.dispose();
          return;
        }
        runtimeRef.current = rt;
        rt.setActive(api.isVisible());
        if (qa) {
          const entry = {
            store,
            info: () => rt.info(),
            progress: api.getProgress,
            goTo: api.goTo,
            runtime: rt,
            vertical: study.development.vertical,
          };
          window.__TERRENOS_QA_SEGMENTS__ = { ...window.__TERRENOS_QA_SEGMENTS__, [study.development.vertical]: entry };
          if (api.isActive()) window.__TERRENOS_QA__ = entry;
        }
      } catch (err) {
        if (ac.signal.aborted) return;
        console.error('[terrenos] cena 3D indisponível', err);
        store.setState({ spatial: 'error', journey: 'fallback', spatialMessage: 'Não foi possível montar a cena 3D. Mapa, lista e fichas continuam disponíveis.' });
      }
    }, 120);
    return () => {
      window.clearTimeout(timer);
      ac.abort();
      runtimeRef.current?.dispose();
      runtimeRef.current = null;
      const v = study.development.vertical;
      if (window.__TERRENOS_QA_SEGMENTS__?.[v]) {
        if (window.__TERRENOS_QA__ === window.__TERRENOS_QA_SEGMENTS__[v]) delete window.__TERRENOS_QA__;
        delete window.__TERRENOS_QA_SEGMENTS__[v];
      }
    };
  }, [allowed, bootKey, study, store, api, runtimeRef, warm]);

  const reboot = () => {
    store.setState({ spatial: 'pending', journey: 'boot', spatialMessage: null });
    setAllowed(true);
    setBootKey((k) => k + 1);
  };

  // o pedido de (re)carregar vem do aviso acessível fora do palco decorativo
  useEffect(() => {
    const onReload = () => reboot();
    window.addEventListener('terrenos:reload3d', onReload);
    return () => window.removeEventListener('terrenos:reload3d', onReload);
  });

  const ready = spatial === 'ready';
  return (
    <div ref={stageRef} className={`stage${ready ? ' is-ready' : ''}`} aria-hidden="true" data-spatial={spatial} data-journey={journey} data-vertical={study.development.vertical}>
      <div className="stage-poster" />
      {/* um canvas novo a cada montagem: o anterior perde o contexto ao desmontar o 3D */}
      <canvas key={`${bootKey}-${warm ? 'w' : 'c'}`} ref={canvasRef} />
      <div className="stage-vignette" />
      <div className="poi-layer" ref={poiRef}>
        {pois.map((p) =>
          p.kind === 'parcel' ? (
            <div className="poi poi-parcel" data-poi={p.id} data-lot={p.lotId} key={p.id}>
              <button type="button" className="parcel-tag" tabIndex={-1} aria-label={p.label} onClick={() => p.lotId && api.selectLot(p.lotId, { open: true })}>
                <b>{p.label}</b>
                {p.sub && <span>{p.sub}</span>}
              </button>
            </div>
          ) : (
            <div className={`poi${p.kind === 'landmark' ? ' poi-landmark' : ''}`} data-poi={p.id} key={p.id}>
              <button type="button" className="poi-dot" tabIndex={-1} aria-label={p.label} onClick={() => runtimeRef.current?.focusPoi(p.id)}>
                <PoiGlyph group={p.group} />
              </button>
              <span className="poi-label">{p.label}</span>
            </div>
          ),
        )}
      </div>
    </div>
  );
}

export function PoiGlyph({ group }: { group: string }) {
  const common = { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  switch (group) {
    case 'chegada':
      return (
        <svg {...common}>
          <path d="M8 1.8l5 2v4.4c0 3-2.2 5.1-5 6-2.8-.9-5-3-5-6V3.8z" />
        </svg>
      );
    case 'esportes':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6" />
          <path d="M2 8h12M8 2c2 2 2 10 0 12M8 2c-2 2-2 10 0 12" />
        </svg>
      );
    case 'agua':
      return (
        <svg {...common}>
          <path d="M1.5 6c1.6-1.2 3-1.2 4.4 0s2.8 1.2 4.2 0 2.8-1.2 4.4 0M1.5 10.5c1.6-1.2 3-1.2 4.4 0s2.8 1.2 4.2 0 2.8-1.2 4.4 0" />
        </svg>
      );
    case 'encontros':
      return (
        <svg {...common}>
          <path d="M2 13l4-10 4 10M3.6 9h4.8M11 6h3M12.5 4.5v3" />
        </svg>
      );
    case 'bemestar':
      return (
        <svg {...common}>
          <path d="M2 8h12M4 5.5v5M12 5.5v5M2.2 6.8v2.4M13.8 6.8v2.4" />
        </svg>
      );
    case 'landmark':
      return (
        <svg {...common}>
          <path d="M8 14.5s4.5-4.2 4.5-8a4.5 4.5 0 10-9 0c0 3.8 4.5 8 4.5 8z" />
          <circle cx="8" cy="6.5" r="1.6" />
        </svg>
      );
    case 'infancia':
      return (
        <svg {...common}>
          <path d="M3 14V5l5-3 5 3v9M3 9h10M8 9v5" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M2.5 6.5h11l-1 7h-9zM5 6.5l1-4M11 6.5l-1-4" />
        </svg>
      );
  }
}
