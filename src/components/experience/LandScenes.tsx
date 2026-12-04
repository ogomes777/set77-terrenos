'use client';
// Jornadas dos terrenos livres: natureza e serras, áreas industriais e grandes áreas.
// Cada uma com narrativa própria sobre a MESMA geografia (direcao/DIRECAO_V0.2.md).
// Nenhuma quadra, rua de condomínio ou equipamento; nenhuma distância, orientação solar,
// zoneamento, produtividade, recurso hídrico, licença ou capacidade afirmados.
import { useMemo } from 'react';
import { applyFilters, formatArea } from '@/domain/lots';
import { polygonArea } from '@/domain/geometry';
import type { LandStudy, Lot, SectorUse } from '@/domain/types';
import { collectionHref, setbackOf } from '@/domain/study';
import { buildDoneProgress } from '@/features/journey/shots';
import { StudyMap } from '@/components/map/StudyMap';
import { InquiryForm } from '@/components/inquiry/InquiryForm';
import { useExperience, useUi } from './context';
import { Scene } from './SceneFrame';

const SECTOR_LABEL: Record<SectorUse, string> = {
  sede: 'Sede',
  pasto: 'Pasto',
  mata: 'Mata',
  lago: 'Lago',
  apoio: 'Apoio',
  pomar: 'Pomar',
  patio: 'Pátio',
  reserva: 'Reserva',
};
const SECTOR_SWATCH: Record<SectorUse, string> = {
  sede: '#E9C891',
  pasto: '#C9CF8E',
  mata: '#5F7A55',
  lago: '#7FB2B8',
  apoio: '#C2A68A',
  pomar: '#D7B36A',
  patio: '#CDB497',
  reserva: '#4F6B4A',
};

function useLand() {
  const api = useExperience();
  const study = api.study as LandStudy;
  const selectedId = useUi((s) => s.selectedLotId);
  const scenarioId = useUi((s) => s.scenarioId);
  const spatial = useUi((s) => s.spatial);
  const journeyState = useUi((s) => s.journey);
  const mapView = useUi((s) => s.mapView);
  const filters = useUi((s) => s.filters);
  const focus = api.lotById.get(selectedId ?? '') ?? api.lotById.get(study.development.featuredLotId)!;
  const published = study.lots.filter((l) => l.publication === 'published');
  const scenario = study.scenarios.find((s) => s.id === scenarioId) ?? study.scenarios[0];
  const ready = spatial === 'ready' && journeyState === 'cinematic';
  return { ...api, study, selectedId, scenarioId, scenario, spatial, journeyState, mapView, filters, focus, published, ready };
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function areaRange(lots: Lot[]) {
  const a = lots.map((l) => l.areaM2 ?? 0).sort((x, y) => x - y);
  return a.length ? (a[0] === a[a.length - 1] ? formatArea(a[0]) : `${formatArea(a[0])} a ${formatArea(a[a.length - 1])}`) : '';
}

// ------------------------------------------------------------ blocos compartilhados

/** Chips por terreno: troca o terreno em foco (3D, mapa, lista e ficha usam o mesmo ID). */
function ParcelPicker() {
  const { published, focus, selectLot, vertical, title } = useLand();
  return (
    <div className="tools reveal parcel-picker" role="group" aria-label={`Escolher ${vertical.nouns.one}`}>
      {published.map((l) => (
        <button key={l.id} type="button" className="chip" aria-pressed={l.id === focus.id} data-lot={l.id} onClick={() => selectLot(l.id, { open: false })} aria-label={`${title(l)}, ${formatArea(l.areaM2)}`}>
          <b>{l.code}</b>
          <span className="hide-sm">{l.label}</span>
        </button>
      ))}
    </div>
  );
}

function Featured() {
  const { focus, selectedId, selectLot, title, vertical } = useLand();
  const fem = vertical.nouns.feminine;
  return (
    <div className="featured reveal" data-testid="featured-lot" data-lot={focus.id}>
      <p>
        <b>{selectedId ? (fem ? 'Selecionada' : 'Selecionado') : 'Em destaque'}:</b> {title(focus)} · {formatArea(focus.areaM2)}
      </p>
      <button type="button" className="btn" onClick={() => selectLot(focus.id, { open: true })} style={{ marginLeft: 'auto' }}>
        Abrir ficha
      </button>
    </div>
  );
}

function SearchBox() {
  const { study, store, filters, selectLot, vertical } = useLand();
  const visible = useMemo(() => applyFilters(study.lots, filters), [study, filters]);
  const n = vertical.nouns;
  return (
    <>
      <div className="tools reveal" role="search">
        <label className="search">
          <span className="sr-only">Buscar {n.one} por código ou nome</span>
          <input
            type="search"
            placeholder={`Buscar ${n.one} (ex.: ${study.lots[0]?.code ?? ''})`}
            value={filters.query}
            onChange={(e) => store.setState({ filters: { ...filters, query: e.target.value } })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const hit = applyFilters(study.lots, { ...filters, query: (e.target as HTMLInputElement).value });
                if (hit.length === 1) selectLot(hit[0].id, { open: true });
                else store.setState({ browserOpen: true });
              }
            }}
          />
        </label>
        <a className="btn" href={collectionHref(study)} data-action="open-browser">
          Ver lista
        </a>
      </div>
      {filters.query.trim() !== '' && (
        <p className="note reveal" aria-live="polite" style={{ marginTop: 8 }}>
          {visible.length} {visible.length === 1 ? `${n.one} corresponde` : `${n.many} correspondem`} à busca.
          {visible.length === 0 && (
            <>
              {' '}
              <button type="button" className="btn btn-quiet" onClick={() => store.setState({ filters: { ...filters, query: '' } })}>
                Limpar busca
              </button>
            </>
          )}
        </p>
      )}
    </>
  );
}

function MapBlock() {
  const { study, store, spatial, mapView, selectedId, focus, selectLot, filters } = useLand();
  const visible = useMemo(() => new Set(applyFilters(study.lots, filters).map((l) => l.id)), [study, filters]);
  const show = mapView === '2d' || spatial !== 'ready';
  return (
    <>
      {spatial === 'ready' && (
        // explorar e mapa 2D na mesma linha: no celular a coluna de texto cabe acima do selo
        <div className="tools reveal">
          <ExploreButton />
          <button type="button" className="btn btn-quiet" aria-pressed={mapView === '2d'} onClick={() => store.setState({ mapView: mapView === '2d' ? '3d' : '2d' })}>
            Mapa 2D
          </button>
        </div>
      )}
      {show && (
        <div className="map2d reveal" data-testid="map2d">
          <StudyMap study={study} selectedId={selectedId ?? focus.id} visibleIds={visible} onSelect={(id) => selectLot(id, { open: true })} title={`Mapa 2D — ${study.development.title}`} />
        </div>
      )}
    </>
  );
}

function ExploreButton({ label = 'Explorar livremente' }: { label?: string }) {
  const { ready, runtime } = useLand();
  if (!ready) return null;
  return (
    <button type="button" className="btn" onClick={() => runtime()?.enterExplore()}>
      {label}
    </button>
  );
}

function ScenarioPicker() {
  const { study, scenarioId, store, spatial, focus, aid } = useLand();
  const construction = useUi((s) => s.constructionMode);
  const options = study.scenarios.filter((s) => s.compatibleLotIds.includes(focus.id));
  return (
    <>
      <fieldset className="scenarios reveal" style={{ border: 0, padding: 0, margin: '22px 0 0' }}>
        <legend className="sr-only">Cenário de construção</legend>
        {options.map((sc) => (
          <label key={sc.id} className="scenario">
            <input type="radio" name={aid('scenario')} value={sc.id} checked={sc.id === scenarioId} onChange={() => store.setState({ scenarioId: sc.id })} />
            <span>
              <b>{sc.title}</b>
              <span>{sc.summary}</span>
            </span>
            <em>
              {sc.floors} pav. · ~{sc.builtAreaM2?.toLocaleString('pt-BR')} m²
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
  );
}

function TourButton({ label }: { label: string }) {
  const { ready, runtime } = useLand();
  if (!ready) return null;
  return (
    <div className="tools reveal">
      <button type="button" className="btn btn-primary" onClick={() => runtime()?.enterTour()}>
        {label}
      </button>
    </div>
  );
}

function Conversation({ question, extra }: { question: React.ReactNode; extra: string }) {
  const { aid, study, focus, scenario, store, goTo, resume, vertical, journey } = useLand();
  const ctx = useMemo(
    () => ({ vertical: study.development.vertical, development: study.development, lot: focus, scenario, link: resume(focus.id, scenario.id) }),
    [study, focus, scenario, resume],
  );
  const n = vertical.nouns;
  return (
    <Scene id="conversation">
      <div className="copy summary">
        <p className="eyebrow reveal">08 · Conversar</p>
        <h2 id={aid('conversar-t')} className="display reveal">
          {question}
        </h2>
        <p className="lede reveal">O atendimento recebe o contexto do que você viu: vertente, {n.one}, área, cenário e o link para retomar daqui.</p>
        <p className="note reveal" style={{ marginTop: 12 }}>
          {extra} Nesta demonstração nada é enviado.
        </p>
        <div className="tools reveal">
          <button type="button" className="btn" onClick={() => goTo(journey.scenes.find((s) => s.id === journey.chooseScene)!.range[0] + 0.02)}>
            Trocar de {n.one}
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => store.setState({ browserOpen: true })}>
            Ver lista
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => goTo(0)}>
            Voltar ao início
          </button>
        </div>
      </div>
      <div className="panel reveal" id="interesse">
        <InquiryForm ctx={ctx} heading="Preparar interesse" />
      </div>
    </Scene>
  );
}

export function LandScenes() {
  const { vertical } = useExperience();
  if (vertical.id === 'industrial') return <IndustrialScenes />;
  if (vertical.id === 'estates') return <EstatesScenes />;
  return <NatureScenes />;
}

// ------------------------------------------------------------ natureza e serras
function NatureScenes() {
  const { aid, study, published, focus, title, goTo, journey, spatial } = useLand();
  const sb = setbackOf(study);
  return (
    <>
      <Scene id="landscape">
        <div className="copy">
          <p className="eyebrow reveal">Natureza e serras · estudo conceitual</p>
          <h2 id={aid('paisagem-t')} className="display display-lead reveal">
            Antes do terreno, <em>a paisagem.</em>
          </h2>
          <p className="lede reveal">Um vale, a serra em camadas e {published.length} terrenos na encosta. Role para chegar devagar.</p>
        </div>
      </Scene>

      <Scene id="horizon">
        <div className="copy">
          <p className="eyebrow reveal">02 · Horizonte</p>
          <h2 id={aid('horizonte-t')} className="display reveal">
            O que se vê <em>daqui.</em>
          </h2>
          <p className="lede reveal">A arquitetura vem depois. Primeiro, a altura do olhar e o horizonte que a casa vai enquadrar.</p>
          <p className="note reveal">Vista do relevo conceitual. Nenhuma orientação solar ou distância é afirmada.</p>
        </div>
      </Scene>

      <Scene id="access">
        <div className="copy">
          <p className="eyebrow reveal">03 · Acesso</p>
          <h2 id={aid('acesso-t')} className="display reveal">
            A estrada de terra <em>sobe a encosta.</em>
          </h2>
          <p className="lede reveal">Do portão do estudo até {title(focus)}, a via acompanha o relevo.</p>
          <p className="note reveal">Traçado ilustrativo; não é rota nem acesso real.</p>
        </div>
      </Scene>

      <Scene id="plots">
        <div className="copy">
          <p className="eyebrow reveal">04 · Terrenos</p>
          <h2 id={aid('terrenos-t')} className="display reveal">
            {published.length} terrenos, <em>uma encosta.</em>
          </h2>
          <p className="lede reveal">Cada número no relevo é um terreno. A escolha vale no 3D, no mapa e na lista.</p>
          <ul className="facts reveal">
            <li>
              <strong>{published.length}</strong>terrenos
            </li>
            <li>
              <strong>{areaRange(published)}</strong>por terreno
            </li>
          </ul>
          <ParcelPicker />
          <SearchBox />
          <Featured />
          <MapBlock />
        </div>
      </Scene>

      <Scene id="relief">
        <div className="copy">
          <p className="eyebrow reveal">05 · Relevo</p>
          <h2 id={aid('relevo-t')} className="display reveal">
            O desenho <em>do chão.</em>
          </h2>
          <p className="lede reveal">As curvas de nível mostram como {title(focus)} desce em direção ao vale.</p>
          <p className="note reveal">Curvas do relevo conceitual a cada 2 m, não de levantamento topográfico.</p>
        </div>
      </Scene>

      <Scene id="implant">
        <div className="copy">
          <p className="eyebrow reveal">06 · Implantação</p>
          <h2 id={aid('implantacao-t')} className="display reveal">
            Um platô, <em>e a casa sobre ele.</em>
          </h2>
          <p className="lede reveal">O platô aparece, o arame sobe e o volume se completa no mesmo terreno.</p>
          <ScenarioPicker />
          <p className="concept-tag reveal">
            Volumetria conceitual. Platô e afastamentos de {sb.front} m são demonstrativos, não regra urbanística ou ambiental.
          </p>
        </div>
      </Scene>

      <Scene id="porch">
        <div className="copy">
          <p className="eyebrow reveal">07 · Varanda</p>
          <h2 id={aid('varanda-t')} className="display reveal">
            Da varanda, <em>o vale inteiro.</em>
          </h2>
          <p className="lede reveal">A cobertura se abre e revela a planta. No tour: fachada, planta, estar e varanda.</p>
          <TourButton label="Fazer o tour da casa" />
          {spatial !== 'ready' && (
            <div className="tools reveal">
              <button type="button" className="btn" onClick={() => goTo(buildDoneProgress(journey))}>
                Ver a implantação
              </button>
            </div>
          )}
          <p className="note reveal" style={{ marginTop: 12 }}>
            Interiores em volumetria simplificada; acabamentos dependem de projeto.
          </p>
        </div>
      </Scene>

      <Conversation question={<>Vamos conversar sobre <em>este terreno?</em></>} extra="Estudo conceitual: relevo, terrenos e medidas são fictícios." />
    </>
  );
}

// ------------------------------------------------------------ áreas industriais
function IndustrialScenes() {
  const { aid, study, published, focus, title } = useLand();
  const sb = setbackOf(study);
  return (
    <>
      <Scene id="context">
        <div className="copy">
          <p className="eyebrow reveal">Áreas industriais · estudo conceitual</p>
          <h2 id={aid('contexto-t')} className="display display-lead reveal">
            Uma área se lê <em>pelo que está em volta.</em>
          </h2>
          <p className="lede reveal">Planície, rodovia e um núcleo urbano genérico ao fundo. Nenhuma distância real é afirmada.</p>
        </div>
      </Scene>

      <Scene id="access">
        <div className="copy">
          <p className="eyebrow reveal">02 · Acesso</p>
          <h2 id={aid('acesso-t')} className="display reveal">
            Da rodovia <em>ao portão.</em>
          </h2>
          <p className="lede reveal">Trevo, via de acesso e via de frente: o traçado leva até {title(focus)}.</p>
          <p className="note reveal">Acesso ilustrativo, sem projeto viário.</p>
        </div>
      </Scene>

      <Scene id="frontage">
        <div className="copy">
          <p className="eyebrow reveal">03 · Frente</p>
          <h2 id={aid('frente-t')} className="display reveal">
            A testada <em>conta.</em>
          </h2>
          <p className="lede reveal">Ao longo da via, a frente da área define docas, portaria e acesso de carga.</p>
          {focus.frontageM != null && (
            <ul className="facts reveal">
              <li>
                <strong>{focus.frontageM.toLocaleString('pt-BR')} m</strong>de frente
              </li>
              <li>
                <strong>{formatArea(focus.areaM2)}</strong>de área
              </li>
            </ul>
          )}
          <p className="note reveal">Medidas do estudo ilustrativo.</p>
        </div>
      </Scene>

      <Scene id="perimeter">
        <div className="copy">
          <p className="eyebrow reveal">04 · Perímetro</p>
          <h2 id={aid('perimetro-t')} className="display reveal">
            {published.length} áreas, <em>escalas diferentes.</em>
          </h2>
          <p className="lede reveal">O polígono cresce do centro e o nome aparece no chão. A escolha vale no 3D, no mapa e na lista.</p>
          <ul className="facts reveal">
            <li>
              <strong>{published.length}</strong>áreas
            </li>
            <li>
              <strong>{areaRange(published)}</strong>por área
            </li>
          </ul>
          <ParcelPicker />
          <SearchBox />
          <Featured />
          <MapBlock />
        </div>
      </Scene>

      <Scene id="implant">
        <div className="copy">
          <p className="eyebrow reveal">05 · Implantação</p>
          <h2 id={aid('implantacao-t')} className="display reveal">
            Primeiro o arame, <em>depois o galpão.</em>
          </h2>
          <p className="lede reveal">Docas, pátio de manobra e estacionamento dentro do platô ilustrativo.</p>
          <ScenarioPicker />
          <p className="concept-tag reveal">
            Ocupação conceitual com afastamentos de {sb.front} m. Zoneamento, taxa de ocupação, infraestrutura e capacidade são hipóteses a validar em consulta oficial.
          </p>
        </div>
      </Scene>

      <Scene id="circulation">
        <div className="copy">
          <p className="eyebrow reveal">06 · Circulação</p>
          <h2 id={aid('circulacao-t')} className="display reveal">
            Carga de um lado, <em>pessoas do outro.</em>
          </h2>
          <p className="lede reveal">Caminhões pelas docas, carros no estacionamento, pedestres pela portaria.</p>
          <p className="note reveal">Fluxos ilustrativos (hipótese), sem estudo de tráfego.</p>
        </div>
      </Scene>

      <Scene id="overview">
        <div className="copy">
          <p className="eyebrow reveal">07 · Visão geral</p>
          <h2 id={aid('visao-geral-t')} className="display reveal">
            A ocupação <em>inteira.</em>
          </h2>
          <p className="lede reveal">A cobertura se abre e mostra a planta. No tour: fachada, docas, interior e pátio.</p>
          <TourButton label="Fazer o tour da instalação" />
        </div>
      </Scene>

      <Conversation question={<>Vamos conversar sobre <em>esta área?</em></>} extra="Estudo conceitual: zoneamento, infraestrutura e capacidade aparecem só como hipótese." />
    </>
  );
}

// ------------------------------------------------------------ grandes áreas
function EstatesScenes() {
  const { aid, study, published, focus, title } = useLand();
  const sb = setbackOf(study);
  const sectors = useMemo(() => {
    const m = new Map<SectorUse, number>();
    for (const s of study.sectors) if (s.lotId === focus.id) m.set(s.use, (m.get(s.use) ?? 0) + polygonArea(s.ring));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [study, focus]);
  return (
    <>
      <Scene id="territory">
        <div className="copy">
          <p className="eyebrow reveal">Grandes áreas · estudo conceitual</p>
          <h2 id={aid('territorio-t')} className="display display-lead reveal">
            Uma propriedade inteira, <em>do limite à sede.</em>
          </h2>
          <p className="lede reveal">Colinas, matas, lagos e {published.length} propriedades. A escala vem antes da arquitetura.</p>
        </div>
      </Scene>

      <Scene id="limits">
        <div className="copy">
          <p className="eyebrow reveal">02 · Limites</p>
          <h2 id={aid('limites-t')} className="display reveal">
            O perímetro <em>se percorre.</em>
          </h2>
          <p className="lede reveal">A borda se desenha e a área aparece em hectares. A escolha vale no 3D, no mapa e na lista.</p>
          <ul className="facts reveal">
            <li>
              <strong data-testid="estate-area">{formatArea(focus.areaM2)}</strong>
              {title(focus)}
            </li>
            <li>
              <strong>{published.length}</strong>propriedades
            </li>
          </ul>
          <ParcelPicker />
          <SearchBox />
          <Featured />
          <MapBlock />
        </div>
      </Scene>

      <Scene id="sectors">
        <div className="copy">
          <p className="eyebrow reveal">03 · Setores</p>
          <h2 id={aid('setores-t')} className="display reveal">
            Sede, pasto, mata, <em>lago e apoio.</em>
          </h2>
          <p className="lede reveal">A setorização no chão organiza {title(focus)} em usos.</p>
          <ul className="legend reveal" aria-label="Setores ilustrativos">
            {sectors.map(([use, a]) => (
              <li key={use}>
                <span className="swatch" style={{ background: SECTOR_SWATCH[use], width: 14, height: 14, borderRadius: 3 }} aria-hidden="true" />
                <span>
                  {SECTOR_LABEL[use]} <span className="note nowrap">· {formatArea(a)}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="note reveal">Usos e áreas ilustrativos. Produtividade, recurso hídrico, licença, reserva legal e APP não são afirmados.</p>
        </div>
      </Scene>

      <Scene id="access">
        <div className="copy">
          <p className="eyebrow reveal">04 · Acesso</p>
          <h2 id={aid('acesso-t')} className="display reveal">
            Da porteira <em>até a sede.</em>
          </h2>
          <p className="lede reveal">A estrada interna atravessa a propriedade até o ponto de implantação.</p>
          <p className="note reveal">Traçado ilustrativo.</p>
        </div>
      </Scene>

      <Scene id="implant">
        <div className="copy">
          <p className="eyebrow reveal">05 · Implantação</p>
          <h2 id={aid('implantacao-t')} className="display reveal">
            A sede <em>no seu lugar.</em>
          </h2>
          <p className="lede reveal">O platô aparece, o arame sobe e a construção se completa.</p>
          <ScenarioPicker />
          <p className="concept-tag reveal">
            Volumetria conceitual. Ponto de implantação e afastamentos de {sb.front} m são demonstrativos.
          </p>
        </div>
      </Scene>

      <Scene id="architecture">
        <div className="copy">
          <p className="eyebrow reveal">06 · Arquitetura</p>
          <h2 id={aid('arquitetura-t')} className="display reveal">
            De perto, <em>e por dentro.</em>
          </h2>
          <p className="lede reveal">Fachada, corte e planta. No tour: fachada, planta, estar e varanda.</p>
          <TourButton label="Fazer o tour da sede" />
        </div>
      </Scene>

      <Scene id="surroundings">
        <div className="copy">
          <p className="eyebrow reveal">07 · Entorno</p>
          <h2 id={aid('entorno-t')} className="display reveal">
            O terreno volta <em>a ser protagonista.</em>
          </h2>
          <p className="lede reveal">Do pasto até o lago, a casa fica pequena na paisagem.</p>
        </div>
      </Scene>

      <Conversation question={<>Vamos conversar sobre <em>esta propriedade?</em></>} extra="Estudo conceitual: limites, setores e medidas são fictícios." />
    </>
  );
}
