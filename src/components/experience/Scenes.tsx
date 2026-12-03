'use client';
// Texto editorial da jornada — oito cenas sobre o MESMO lugar. Todo o
// conteúdo é HTML real (funciona sem WebGL e sem JavaScript).
import Link from 'next/link';
import { useEffect, useMemo, useRef } from 'react';
import {
  AREA_BANDS,
  GROUP_LABEL,
  GROUP_ORDER,
  STATUS_LABEL,
  STATUS_ORDER,
  applyFilters,
  formatArea,
  lotTitle,
} from '@/domain/lots';
import type { AmenityGroup, LotStatus } from '@/domain/types';
import { VERTICALS } from '@/domain/verticals';
import { SCENES, sceneHeightVh, type SceneId } from '@/features/journey/shots';
import { MasterplanSvg } from '@/components/map/MasterplanSvg';
import { InquiryForm } from '@/components/inquiry/InquiryForm';
import { useExperience, useUi } from './context';
import { PoiGlyph } from './Stage';
import { Swatch } from './Swatch';

const scene = (id: SceneId) => SCENES.find((s) => s.id === id)!;

function Scene({ id, children, className }: { id: SceneId; children: React.ReactNode; className?: string }) {
  const s = scene(id);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) el.classList.add('is-visible');
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section
      ref={ref}
      id={s.anchor}
      className={`scene${className ? ` ${className}` : ''}`}
      data-scene={id}
      style={id === 'conversation' ? { minHeight: `${sceneHeightVh(s)}vh` } : { height: `${sceneHeightVh(s)}vh` }}
      aria-labelledby={`${s.anchor}-t`}
    >
      <div className="scene-inner">{children}</div>
    </section>
  );
}

export function Scenes() {
  const { plan, store, lotById, runtime, selectLot, goTo } = useExperience();
  const selectedId = useUi((s) => s.selectedLotId);
  const spatial = useUi((s) => s.spatial);
  const filters = useUi((s) => s.filters);
  const scenarioId = useUi((s) => s.scenarioId);
  const construction = useUi((s) => s.constructionMode);
  const mapView = useUi((s) => s.mapView);
  const journey = useUi((s) => s.journey);
  const ready = spatial === 'ready' && journey === 'cinematic';
  const focus = lotById.get(selectedId ?? '') ?? lotById.get(plan.development.featuredLotId)!;
  const focusBuilding = plan.buildings.find((b) => b.lotId === focus.id) ?? null;
  const visible = useMemo(() => new Set(applyFilters(plan.lots, filters).map((l) => l.id)), [plan, filters]);
  const counts = useMemo(() => {
    const c: Partial<Record<LotStatus, number>> = {};
    for (const l of plan.lots) if (l.publication === 'published') c[l.status] = (c[l.status] ?? 0) + 1;
    return c;
  }, [plan]);
  const published = plan.lots.filter((l) => l.publication === 'published');
  const areas = published.map((l) => l.areaM2 ?? 0);
  const scenario = plan.scenarios.find((s) => s.id === scenarioId) ?? plan.scenarios[0];
  const groups = useMemo(() => {
    const m = new Map<AmenityGroup, string[]>();
    for (const a of plan.amenities) m.set(a.group, [...(m.get(a.group) ?? []), a.title]);
    return m;
  }, [plan]);
  const showMap = mapView === '2d' || spatial !== 'ready';
  const inquiryCtx = useMemo(
    () => ({
      vertical: plan.development.vertical,
      development: plan.development,
      lot: focus,
      scenario: focusBuilding ? null : scenario,
      link: `/empreendimentos/${plan.development.slug}/lotes/${focus.id}`,
    }),
    [plan, focus, focusBuilding, scenario],
  );

  const enterExplore = () => runtime()?.enterExplore();

  return (
    <>
      {/* 01 — Território */}
      <Scene id="territory">
        <div className="copy">
          <p className="eyebrow reveal">Terrenos · estudo conceitual</p>
          <h1 id="territorio-t" className="display reveal">
            O próximo capítulo começa <em>no lugar.</em>
          </h1>
          <p className="lede reveal">Conheça um terreno pelo espaço: chegar, entender o entorno, escolher o lote e imaginar o que pode ser construído.</p>
          <nav className="doors reveal" aria-label="Vertentes">
            {VERTICALS.map((v) =>
              v.state === 'demo-available' ? (
                <a key={v.id} href="#chegada" className="door is-primary">
                  <strong>{v.title}</strong>
                  <span>{v.door}</span>
                  <small>Estudo 01 · role para entrar</small>
                </a>
              ) : (
                <Link key={v.id} href={`/terrenos/${v.slug}`} className="door">
                  <strong>{v.title}</strong>
                  <span>{v.door}</span>
                  <small>Em estudo</small>
                </Link>
              ),
            )}
          </nav>
        </div>
      </Scene>

      {/* 02 — Chegada */}
      <Scene id="arrival">
        <div className="copy">
          <p className="eyebrow reveal">02 · Chegada</p>
          <h2 id="chegada-t" className="display reveal">
            Uma entrada, <em>tudo em ordem.</em>
          </h2>
          <p className="lede reveal">Portaria com controle de acesso, boulevard arborizado e ruas que levam a cada quadra. A organização aparece antes dos detalhes.</p>
          <ul className="facts reveal">
            <li>
              <strong>{published.length}</strong>lotes
            </li>
            <li>
              <strong>{plan.blocks.length}</strong>quadras
            </li>
            <li>
              <strong>
                {Math.min(...areas)}–{Math.max(...areas)}
              </strong>
              m² por lote
            </li>
            <li>
              <strong>3</strong>conveniências 24h
            </li>
          </ul>
          <p className="note reveal" style={{ marginTop: 14 }}>
            Números do estudo conceitual — não representam um empreendimento real.
          </p>
        </div>
      </Scene>

      {/* 03 — Vida cotidiana */}
      <Scene id="daily-life">
        <div className="copy">
          <p className="eyebrow reveal">03 · Vida cotidiana</p>
          <h2 id="cotidiano-t" className="display reveal">
            O dia a dia <em>a poucos passos.</em>
          </h2>
          <ul className="groups reveal">
            {GROUP_ORDER.map((g) => (
              <li key={g}>
                <span className="poi-dot" style={{ margin: 0, width: 30, height: 30, boxShadow: 'none' }}>
                  <PoiGlyph group={g} />
                </span>
                <span>
                  <b>{GROUP_LABEL[g]}</b>
                  {g === 'agua' ? 'Duas piscinas olímpicas e uma infantil' : g === 'cotidiano' ? 'Três conveniências 24h' : (groups.get(g) ?? []).join(', ')}
                </span>
              </li>
            ))}
          </ul>
          {ready && (
            <div className="tools reveal">
              <button type="button" className="btn" onClick={enterExplore}>
                Explorar o lazer livremente
              </button>
            </div>
          )}
        </div>
      </Scene>

      {/* 04 — Masterplan */}
      <Scene id="masterplan">
        <div className="copy">
          <p className="eyebrow reveal">04 · Compreender</p>
          <h2 id="masterplan-t" className="display reveal">
            Cada lote <em>no seu lugar.</em>
          </h2>
          <p className="lede reveal">As ruas orientam a leitura; cor e textura mostram a situação de cada lote. Toque em um lote para abrir a ficha.</p>
          <ul className="legend reveal" aria-label="Legenda de situação dos lotes">
            {STATUS_ORDER.filter((st) => counts[st]).map((st) => (
              <li key={st}>
                <Swatch status={st} />
                <span>
                  {STATUS_LABEL[st]} <span className="note nowrap">· {counts[st]}</span>
                </span>
              </li>
            ))}
            <li>
              <span className="swatch" style={{ background: '#17251f', borderRadius: 999, width: 12, height: 12, marginInline: 7 }} aria-hidden="true" />
              Casa conceitual existente
            </li>
          </ul>
          <div className="tools reveal">
            <a className="btn btn-primary" href={`/empreendimentos/${plan.development.slug}#lotes`} data-action="open-browser">
              Ver lista de lotes
            </a>
            {ready && (
              <button type="button" className="btn" onClick={enterExplore}>
                Explorar livremente
              </button>
            )}
            {spatial === 'ready' && (
              <button type="button" className="btn btn-quiet" aria-pressed={mapView === '2d'} onClick={() => store.setState({ mapView: mapView === '2d' ? '3d' : '2d' })}>
                Mapa 2D
              </button>
            )}
          </div>
          <p className="note reveal" style={{ marginTop: 12 }}>
            Situações fictícias, para demonstrar a leitura do estoque.
          </p>
        </div>
        {showMap && (
          <div className="map2d reveal" data-testid="map2d">
            <MasterplanSvg plan={plan} selectedId={selectedId} visibleIds={visible} onSelect={(id) => selectLot(id, { open: true })} title={`Mapa 2D — ${plan.development.title}`} />
          </div>
        )}
      </Scene>

      {/* 05 — Escolher */}
      <Scene id="choose">
        <div className="copy">
          <p className="eyebrow reveal">05 · Escolher</p>
          <h2 id="escolher-t" className="display reveal">
            Escolha <em>com calma.</em>
          </h2>
          <p className="lede reveal">A câmera para no lote. Busque pelo código, filtre por situação ou área — a seleção é a mesma no mapa, na lista e no 3D.</p>
          <div className="tools reveal" role="search">
            <label className="search">
              <span className="sr-only">Buscar lote por código</span>
              <input
                type="search"
                placeholder="Buscar lote (ex.: B-07)"
                value={filters.query}
                onChange={(e) => store.setState({ filters: { ...filters, query: e.target.value } })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const hit = applyFilters(plan.lots, { ...filters, query: (e.target as HTMLInputElement).value });
                    if (hit.length === 1) selectLot(hit[0].id, { open: true });
                    else store.setState({ browserOpen: true });
                  }
                }}
              />
            </label>
            <button
              type="button"
              className="chip"
              aria-pressed={filters.statuses.length === 1 && filters.statuses[0] === 'available'}
              onClick={() => store.setState({ filters: { ...filters, statuses: filters.statuses.length === 1 && filters.statuses[0] === 'available' ? [] : ['available'] } })}
            >
              Só disponíveis
            </button>
            {AREA_BANDS.slice(1).map((b) => {
              const on = filters.minArea === b.min && filters.maxArea === b.max;
              return (
                <button key={b.id} type="button" className="chip hide-sm" aria-pressed={on} onClick={() => store.setState({ filters: { ...filters, minArea: on ? null : b.min, maxArea: on ? null : b.max } })}>
                  {b.label}
                </button>
              );
            })}
          </div>
          <p className="note reveal" aria-live="polite" style={{ marginTop: 10 }}>
            {visible.size} {visible.size === 1 ? 'lote corresponde' : 'lotes correspondem'} aos filtros.
            {visible.size === 0 && (
              <>
                {' '}
                <button type="button" className="btn btn-quiet" onClick={() => store.setState({ filters: { statuses: [], minArea: null, maxArea: null, block: null, query: '' } })}>
                  Limpar filtros
                </button>
              </>
            )}
          </p>
          <div className="featured reveal" data-testid="featured-lot" data-lot={focus.id}>
            <Swatch status={focus.status} />
            <p>
              <b>{selectedId ? 'Selecionado' : 'Em destaque'}:</b> {lotTitle(focus)} · {formatArea(focus.areaM2)} · {STATUS_LABEL[focus.status]}
            </p>
            <button type="button" className="btn" onClick={() => selectLot(focus.id, { open: true })} style={{ marginLeft: 'auto' }}>
              Abrir ficha
            </button>
          </div>
        </div>
      </Scene>

      {/* 06 — Imaginar */}
      <Scene id="imagine">
        <div className="copy">
          <p className="eyebrow reveal">06 · Imaginar</p>
          <h2 id="imaginar-t" className="display reveal">
            O terreno vazio, <em>e o que ele pode ser.</em>
          </h2>
          {focusBuilding ? (
            <p className="lede reveal">
              {lotTitle(focus)} já tem a {focusBuilding.label} no cenário. Escolha outro lote para comparar volumetrias.
            </p>
          ) : (
            <>
              <p className="lede reveal">Mesmo lote, três volumetrias possíveis. A casa cresce dentro do envelope demonstrativo — sem prometer projeto aprovado.</p>
              <fieldset className="scenarios reveal" style={{ border: 0, padding: 0, margin: '24px 0 0' }}>
                <legend className="sr-only">Cenário de construção</legend>
                {plan.scenarios.map((sc) => (
                  <label key={sc.id} className="scenario">
                    <input type="radio" name="scenario" value={sc.id} checked={sc.id === scenarioId} onChange={() => store.setState({ scenarioId: sc.id })} />
                    <span>
                      <b>{sc.title}</b>
                      <span>{sc.summary}</span>
                    </span>
                    <em>
                      {sc.floors} pav. · ~{sc.builtAreaM2} m²
                    </em>
                  </label>
                ))}
              </fieldset>
              {spatial === 'ready' && (
                <div className="tools reveal">
                  <button type="button" className="chip" aria-pressed={construction === 'off'} onClick={() => store.setState({ constructionMode: construction === 'off' ? 'auto' : 'off' })}>
                    Ver terreno vazio
                  </button>
                  <button type="button" className="chip" aria-pressed={construction === 'on'} onClick={() => store.setState({ constructionMode: construction === 'on' ? 'auto' : 'on' })}>
                    Ver construção
                  </button>
                </div>
              )}
            </>
          )}
          <p className="concept-tag reveal">
            Volumetria conceitual · recuos de {plan.site.setbackRule.front} m (frente), {plan.site.setbackRule.side} m (laterais) e {plan.site.setbackRule.back} m (fundos) são demonstrativos, não regras urbanísticas.
          </p>
        </div>
      </Scene>

      {/* 07 — Entrar */}
      <Scene id="enter">
        <div className="copy">
          <p className="eyebrow reveal">07 · Entrar</p>
          <h2 id="entrar-t" className="display reveal">
            Por dentro, <em>sem pressa.</em>
          </h2>
          <p className="lede reveal">A cobertura se abre e revela a planta. Para percorrer os ambientes, entre no tour — e volte para a jornada quando quiser.</p>
          {ready && (
            <div className="tools reveal">
              <button type="button" className="btn btn-primary" onClick={() => runtime()?.enterTour()}>
                Fazer o tour da casa
              </button>
            </div>
          )}
          <p className="note reveal" style={{ marginTop: 12 }}>
            Interiores em volumetria simplificada (blockout); acabamentos e mobiliário definitivos dependem de projeto.
          </p>
        </div>
      </Scene>

      {/* 08 — Conversar */}
      <Scene id="conversation">
        <div className="copy summary">
          <p className="eyebrow reveal">08 · Conversar</p>
          <h2 id="conversar-t" className="display reveal">
            Vamos conversar sobre <em>este lote?</em>
          </h2>
          <p className="lede reveal">O atendimento recebe o contexto do que você viu: lote, área e cenário explorado. Sem formulário genérico.</p>
          <p className="note reveal" style={{ marginTop: 12 }}>
            Estudo conceitual: geometria, lotes e situações são fictícios. Nesta demonstração nada é enviado.
          </p>
          <div className="tools reveal">
            <button type="button" className="btn" onClick={() => store.setState({ browserOpen: true })}>
              Trocar de lote
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => goTo(0)}>
              Voltar ao início
            </button>
          </div>
        </div>
        <div className="panel reveal" id="interesse">
          <InquiryForm ctx={inquiryCtx} heading="Preparar interesse" />
        </div>
      </Scene>
    </>
  );
}
