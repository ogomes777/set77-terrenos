import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getRepository } from '@/adapters/repository';
import { STATUS_LABEL, formatArea, formatDate, formatMeters, lotTitle, priceLabel } from '@/domain/lots';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { MasterplanSvg } from '@/components/map/MasterplanSvg';
import { Swatch } from '@/components/experience/Swatch';
import { InquiryForm } from '@/components/inquiry/InquiryForm';

export const dynamicParams = false;
export function generateStaticParams() {
  return getRepository()
    .allMasterplans()
    .flatMap((p) => p.lots.map((l) => ({ slug: p.development.slug, id: l.id })));
}

type Props = { params: Promise<{ slug: string; id: string }> };

function load(slug: string, id: string) {
  const plan = getRepository().masterplanBySlug(slug);
  const lot = plan?.lots.find((l) => l.id === id) ?? null;
  return plan && lot ? { plan, lot } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params;
  const r = load(slug, id);
  if (!r) return { title: 'Lote' };
  return { title: `${lotTitle(r.lot)} — ${r.plan.development.shortTitle}` };
}

export default async function LotPage({ params }: Props) {
  const { slug, id } = await params;
  const r = load(slug, id);
  if (!r) notFound();
  const { plan, lot } = r;
  const crumbs = (
    <nav className="crumbs" aria-label="Trilha">
      <Link href="/">Início</Link> / <Link href={`/empreendimentos/${plan.development.slug}`}>{plan.development.shortTitle}</Link> / <span aria-current="page">{lotTitle(lot)}</span>
    </nav>
  );

  if (lot.publication !== 'published') {
    return (
      <>
        <SiteHeader />
        <main id="conteudo" className="page" data-testid="lot-withdrawn">
          {crumbs}
          <p className="eyebrow">Lote retirado</p>
          <h1 className="display">{lotTitle(lot)} não está mais publicado.</h1>
          <p className="lede">Este lote foi retirado do estudo. Os demais continuam disponíveis para consulta no mapa e na lista.</p>
          <p className="row" style={{ marginTop: 24 }}>
            <Link className="btn btn-primary" href={`/empreendimentos/${plan.development.slug}#lotes`}>
              Ver lotes publicados
            </Link>
            <Link className="btn" href="/#masterplan">
              Voltar à jornada
            </Link>
          </p>
        </main>
        <SiteFooter />
      </>
    );
  }

  const building = plan.buildings.find((b) => b.lotId === lot.id) ?? null;
  const scenarios = plan.scenarios.filter((s) => lot.scenarioIds.includes(s.id));
  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="page" data-testid="lot-page" data-lot={lot.id}>
        {crumbs}
        <div className="page-grid">
          <div>
            <p className="eyebrow">{plan.development.title} · ficha do lote</p>
            <h1 className="display">{lotTitle(lot)}</h1>
            <p style={{ marginTop: 16 }}>
              <span className="status-pill" data-testid="lot-status">
                <Swatch status={lot.status} />
                {STATUS_LABEL[lot.status]}
              </span>
            </p>
            <dl className="facts-dl" style={{ marginTop: 22, maxWidth: 460 }}>
              <dt>Código</dt>
              <dd>{lot.code}</dd>
              <dt>Área</dt>
              <dd>{formatArea(lot.areaM2)}</dd>
              <dt>Frente</dt>
              <dd>{formatMeters(lot.frontageM)}</dd>
              <dt>Profundidade</dt>
              <dd>{formatMeters(lot.depthM)}</dd>
              <dt>Valor</dt>
              <dd>{priceLabel(lot, plan.development.concept)}</dd>
              <dt>Atualização</dt>
              <dd>{formatDate(lot.updatedAt)}</dd>
            </dl>
            <p className="row" style={{ marginTop: 24 }}>
              <Link className="btn btn-primary" href={`/?lote=${lot.id}#escolher`}>
                Ver no lugar (3D)
              </Link>
              <Link className="btn" href={`/empreendimentos/${plan.development.slug}#lotes`}>
                Outros lotes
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
              Recuos: {plan.site.setbackRule.front} m (frente), {plan.site.setbackRule.side} m (laterais) e {plan.site.setbackRule.back} m (fundos). {plan.site.setbackRule.note}
            </p>
            <div className="map2d" style={{ width: '100%', marginTop: 24 }}>
              <MasterplanSvg plan={plan} selectedId={lot.id} compact title={`Localização de ${lotTitle(lot)} no ${plan.development.title}`} />
            </div>
            <p className="provenance">
              Fonte: {lot.provenance.source} · revisão {lot.provenance.revision} · {lot.provenance.verifiedAt ? `verificado em ${formatDate(lot.provenance.verifiedAt)}` : 'não verificado'}.
            </p>
          </div>
          <div className="panel" id="interesse">
            <InquiryForm
              ctx={{ vertical: plan.development.vertical, development: { id: plan.development.id, title: plan.development.title, slug: plan.development.slug, concept: plan.development.concept }, lot, scenario: null, link: `/empreendimentos/${plan.development.slug}/lotes/${lot.id}` }}
              heading={lot.status === 'available' ? 'Conversar sobre este lote' : 'Conversar sobre lotes como este'}
            />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
