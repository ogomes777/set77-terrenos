import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getRepository } from '@/adapters/repository';
import { GROUP_LABEL, STATUS_LABEL, STATUS_ORDER, formatArea, formatMeters, lotTitle } from '@/domain/lots';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { MasterplanSvg, lotHref } from '@/components/map/MasterplanSvg';
import { Swatch } from '@/components/experience/Swatch';

export const dynamicParams = false;
export function generateStaticParams() {
  return getRepository()
    .allMasterplans()
    .map((p) => ({ slug: p.development.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getRepository().masterplanBySlug((await params).slug);
  return { title: p ? `${p.development.title} — masterplan e lotes` : 'Estudo' };
}

export default async function DevelopmentPage({ params }: Props) {
  const plan = getRepository().masterplanBySlug((await params).slug);
  if (!plan) notFound();
  const lots = plan.lots.filter((l) => l.publication === 'published');
  const counts = STATUS_ORDER.map((s) => [s, lots.filter((l) => l.status === s).length] as const).filter(([, n]) => n > 0);
  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="page">
        <nav className="crumbs" aria-label="Trilha">
          <Link href="/">Início</Link> / <Link href="/terrenos/condominio">Condomínio</Link> / <span aria-current="page">{plan.development.shortTitle}</span>
        </nav>
        <p className="eyebrow">Estudo conceitual · dados fictícios</p>
        <h1 className="display">{plan.development.title}</h1>
        <p className="lede" style={{ maxWidth: '60ch' }}>
          {plan.disclaimer}
        </p>
        <p className="row" style={{ marginTop: 22 }}>
          <Link className="btn btn-primary" href="/#masterplan">
            Ver no lugar (3D)
          </Link>
          <a className="btn" href="#lotes">
            Lista de lotes
          </a>
        </p>
        <div className="page-grid" style={{ marginTop: 40 }}>
          <div>
            <div className="map2d" style={{ width: '100%' }}>
              <MasterplanSvg plan={plan} title={`Mapa — ${plan.development.title}`} />
            </div>
            <ul className="legend" aria-label="Legenda">
              {counts.map(([s, n]) => (
                <li key={s}>
                  <Swatch status={s} />
                  {STATUS_LABEL[s]} · {n}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 style={{ fontSize: 17 }}>Equipamentos do estudo</h2>
            <ul style={{ paddingLeft: 20 }}>
              {plan.amenities.map((a) => (
                <li key={a.id}>
                  {a.title} <span className="note">· {GROUP_LABEL[a.group]}</span>
                  {a.note && <span className="note"> — {a.note}</span>}
                </li>
              ))}
            </ul>
            <h2 style={{ fontSize: 17, marginTop: 24 }}>Casas conceituais no cenário</h2>
            <ul style={{ paddingLeft: 20 }}>
              {plan.buildings.map((b) => {
                const l = plan.lots.find((x) => x.id === b.lotId)!;
                const sc = plan.scenarios.find((s) => s.id === b.scenarioId)!;
                return (
                  <li key={b.id}>
                    {b.label}: <Link href={lotHref(plan, l.id)}>{lotTitle(l)}</Link> · {sc.title}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <section id="lotes" style={{ marginTop: 56 }} aria-labelledby="lotes-t">
          <h2 id="lotes-t" className="display" style={{ fontSize: 44 }}>
            Lotes publicados ({lots.length})
          </h2>
          <div style={{ overflowX: 'auto', marginTop: 16 }}>
            <table className="lot-table">
              <caption className="sr-only">Lotes do {plan.development.title}, com situação fictícia</caption>
              <thead>
                <tr>
                  <th scope="col">Lote</th>
                  <th scope="col">Código</th>
                  <th scope="col">Área</th>
                  <th scope="col">Frente</th>
                  <th scope="col">Situação</th>
                </tr>
              </thead>
              <tbody>
                {lots.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <Link href={lotHref(plan, l.id)}>{lotTitle(l)}</Link>
                    </td>
                    <td>{l.code}</td>
                    <td>{formatArea(l.areaM2)}</td>
                    <td>{formatMeters(l.frontageM)}</td>
                    <td>
                      <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                        <Swatch status={l.status} />
                        {STATUS_LABEL[l.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
