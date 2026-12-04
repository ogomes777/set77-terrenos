import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getRepository } from '@/adapters/repository';
import { STATUS_LABEL, formatArea, formatAreaM2, formatDate, formatMeters, priceLabel } from '@/domain/lots';
import { isMasterplan } from '@/domain/types';
import { parcelTitle, verticalById } from '@/domain/verticals';
import { collectionHref, experiencePath, resumeHref, setbackOf, studyHref } from '@/domain/study';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { StudyMap } from '@/components/map/StudyMap';
import { Swatch } from '@/components/experience/Swatch';
import { InquiryForm } from '@/components/inquiry/InquiryForm';
import { inDev } from '@/features/inquiry/service';

// Ficha estática de qualquer terreno publicado (condomínio, natureza, industrial,
// grandes áreas). O mesmo ID abre o 3D, o mapa 2D, a lista e o atendimento.
// O segmento da URL é o da vertente: lotes só no condomínio; terrenos, areas ou propriedades nas outras.
export const dynamicParams = false;
export function generateStaticParams() {
  return getRepository()
    .allStudies()
    .flatMap((p) => {
      const segmento = verticalById(p.development.vertical).segment;
      return p.lots.map((l) => ({ slug: p.development.slug, segmento, id: l.id }));
    });
}

type Props = { params: Promise<{ slug: string; segmento: string; id: string }> };

function load(slug: string, segmento: string, id: string) {
  const study = getRepository().studyBySlug(slug);
  if (!study || verticalById(study.development.vertical).segment !== segmento) return null;
  const lot = study.lots.find((l) => l.id === id) ?? null;
  return lot ? { study, lot } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, segmento, id } = await params;
  const r = load(slug, segmento, id);
  if (!r) return { title: 'Terreno' };
  return { title: `${parcelTitle(r.lot, r.study.development.vertical)} — ${r.study.development.shortTitle}` };
}

export default async function LotPage({ params }: Props) {
  const { slug, segmento, id } = await params;
  const r = load(slug, segmento, id);
  if (!r) notFound();
  const { study, lot } = r;
  const v = verticalById(study.development.vertical);
  const n = v.nouns;
  const condo = isMasterplan(study);
  const title = parcelTitle(lot, v.id);
  const crumbs = (
    <nav className="crumbs" aria-label="Trilha">
      <Link href="/">Início</Link> / <Link href={studyHref(study)}>{study.development.shortTitle}</Link> / <span aria-current="page">{title}</span>
    </nav>
  );

  if (lot.publication !== 'published') {
    return (
      <>
        <SiteHeader />
        <main id="conteudo" className="page" data-testid="lot-withdrawn">
          {crumbs}
          <p className="eyebrow">{n.one.charAt(0).toUpperCase() + n.one.slice(1)} {n.feminine ? 'retirada' : 'retirado'}</p>
          <h1 className="display">
            {title} não está mais {n.feminine ? 'publicada' : 'publicado'}.
          </h1>
          <p className="lede">
            {n.this.charAt(0).toUpperCase() + n.this.slice(1)} foi {n.feminine ? 'retirada' : 'retirado'} do estudo. {n.feminine ? 'As demais continuam' : 'Os demais continuam'} disponíveis para consulta no mapa e na lista.
          </p>
          <p className="row" style={{ marginTop: 24 }}>
            <Link className="btn btn-primary" href={collectionHref(study)}>
              Ver {n.many} {n.feminine ? 'publicadas' : 'publicados'}
            </Link>
            <Link className="btn" href={condo ? '/#masterplan' : experiencePath(v.id)}>
              Voltar à jornada
            </Link>
          </p>
        </main>
        <SiteFooter />
      </>
    );
  }

  const building = isMasterplan(study) ? (study.buildings.find((b) => b.lotId === lot.id) ?? null) : null;
  const scenarios = study.scenarios.filter((s) => lot.scenarioIds.includes(s.id));
  const sb = setbackOf(study);
  const resume = resumeHref(study, lot.id, null);
  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="page" data-testid="lot-page" data-lot={lot.id} data-vertical={v.id}>
        {crumbs}
        <div className="page-grid">
          <div>
            <p className="eyebrow">
              {study.development.title} · ficha {n.feminine ? 'da' : 'do'} {n.one}
            </p>
            <h1 className="display">{title}</h1>
            {condo ? (
              <p style={{ marginTop: 16 }}>
                <span className="status-pill" data-testid="lot-status">
                  <Swatch status={lot.status} />
                  {STATUS_LABEL[lot.status]}
                </span>
              </p>
            ) : (
              <p className="note" style={{ marginTop: 16 }} data-testid="lot-status">
                Situação não informada · estudo sem estoque, preço ou disponibilidade.
              </p>
            )}
            <dl className="facts-dl" style={{ marginTop: 22, maxWidth: 460 }}>
              <dt>ID</dt>
              <dd>{lot.id}</dd>
              <dt>Código</dt>
              <dd>{lot.code}</dd>
              <dt>Área</dt>
              <dd>
                {formatArea(lot.areaM2)}
                {lot.areaM2 != null && lot.areaM2 >= 10000 ? <span className="note"> · {formatAreaM2(lot.areaM2)}</span> : null}
              </dd>
              {(condo || lot.frontageM != null) && (
                <>
                  <dt>Frente</dt>
                  <dd>{formatMeters(lot.frontageM)}</dd>
                </>
              )}
              {(condo || lot.depthM != null) && (
                <>
                  <dt>Profundidade</dt>
                  <dd>{formatMeters(lot.depthM)}</dd>
                </>
              )}
              <dt>Valor</dt>
              <dd>{priceLabel(lot, study.development.concept)}</dd>
              <dt>Atualização</dt>
              <dd>{formatDate(lot.updatedAt)}</dd>
            </dl>
            <p className="row" style={{ marginTop: 24 }}>
              <Link className="btn btn-primary" href={condo ? `${resume}#escolher` : resume}>
                Ver no lugar (3D)
              </Link>
              <Link className="btn" href={collectionHref(study)}>
                {n.feminine ? 'Outras' : 'Outros'} {n.many}
              </Link>
            </p>
            <h2 style={{ fontSize: 17, marginTop: 32 }}>Construção possível</h2>
            {building ? (
              <p>A {building.label} já aparece neste lote no cenário conceitual.</p>
            ) : (
              <ul style={{ paddingLeft: 20 }}>
                {scenarios.map((s) => (
                  <li key={s.id}>
                    <b>{s.title}</b> — {s.summary} <span className="note">({s.floors} pav. · ~{s.builtAreaM2} m², volumetria conceitual)</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="note">
              {condo
                ? `Recuos: ${sb.front} m (frente), ${sb.side} m (laterais) e ${sb.back} m (fundos). `
                : `Afastamentos demonstrativos de ${sb.front} m. `}
              {sb.note}
            </p>
            <div className="map2d" style={{ width: '100%', marginTop: 24 }}>
              <StudyMap study={study} selectedId={lot.id} compact title={`Localização de ${title} ${inDev(study.development)}`} />
            </div>
            <p className="provenance">
              Fonte: {lot.provenance.source} · revisão {lot.provenance.revision} · {lot.provenance.verifiedAt ? `verificado em ${formatDate(lot.provenance.verifiedAt)}` : 'não verificado'}.
            </p>
          </div>
          <div className="panel" id="interesse">
            <InquiryForm
              ctx={{
                vertical: v.id,
                development: { id: study.development.id, title: study.development.title, slug: study.development.slug, concept: study.development.concept, feminine: study.development.feminine },
                lot,
                scenario: null,
                link: resume,
              }}
              heading={condo && lot.status !== 'available' ? 'Conversar sobre lotes como este' : `Conversar sobre ${n.this}`}
            />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
