import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getRepository } from '@/adapters/repository';
import { GROUP_LABEL, STATUS_LABEL, STATUS_ORDER, formatArea, formatMeters } from '@/domain/lots';
import { isMasterplan, type SectorUse } from '@/domain/types';
import { parcelTitle, verticalById } from '@/domain/verticals';
import { experiencePath, lotHref, setbackOf } from '@/domain/study';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { StudyMap } from '@/components/map/StudyMap';
import { Swatch } from '@/components/experience/Swatch';

// Página estática do estudo (sem WebGL e sem JS): mapa 2D, lista e fichas pelo mesmo ID.
export const dynamicParams = false;
export function generateStaticParams() {
  return getRepository()
    .allStudies()
    .map((p) => ({ slug: p.development.slug }));
}

type Props = { params: Promise<{ slug: string }> };

const SECTOR_LABEL: Record<SectorUse, string> = { sede: 'Sede', pasto: 'Pasto', mata: 'Mata', lago: 'Lago', apoio: 'Apoio', pomar: 'Pomar', patio: 'Pátio', reserva: 'Reserva' };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getRepository().studyBySlug((await params).slug);
  if (!p) return { title: 'Estudo' };
  const v = verticalById(p.development.vertical);
  return { title: `${p.development.title} — ${isMasterplan(p) ? 'masterplan e lotes' : `mapa e ${v.nouns.many}`}` };
}

export default async function DevelopmentPage({ params }: Props) {
  const study = getRepository().studyBySlug((await params).slug);
  if (!study) notFound();
  const v = verticalById(study.development.vertical);
  const n = v.nouns;
  const Many = n.many.charAt(0).toUpperCase() + n.many.slice(1);
  const condo = isMasterplan(study);
  const lots = study.lots.filter((l) => l.publication === 'published');
  const counts = STATUS_ORDER.map((s) => [s, lots.filter((l) => l.status === s).length] as const).filter(([, c]) => c > 0);
  const sb = setbackOf(study);
  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="page" data-vertical={v.id}>
        <nav className="crumbs" aria-label="Trilha">
          <Link href="/">Início</Link> / <Link href={experiencePath(v.id)}>{v.title}</Link> / <span aria-current="page">{study.development.shortTitle}</span>
        </nav>
        <p className="eyebrow">{v.title} · estudo conceitual · dados fictícios</p>
        <h1 className="display">{study.development.title}</h1>
        <p className="lede" style={{ maxWidth: '60ch' }}>
          {study.disclaimer}
        </p>
        <p className="row" style={{ marginTop: 22 }}>
          <Link className="btn btn-primary" href={condo ? '/#masterplan' : experiencePath(v.id)}>
            Ver no lugar (3D)
          </Link>
          <a className="btn" href={`#${v.segment}`}>
            Lista de {n.many}
          </a>
        </p>
        <div className="page-grid" style={{ marginTop: 40 }}>
          <div>
            <div className="map2d" style={{ width: '100%' }}>
              <StudyMap study={study} title={`Mapa — ${study.development.title}`} />
            </div>
            {condo ? (
              <ul className="legend" aria-label="Legenda">
                {counts.map(([s, c]) => (
                  <li key={s}>
                    <Swatch status={s} />
                    {STATUS_LABEL[s]} · {c}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="note">
                Estradas, água, {study.sectors.length ? 'setores, ' : ''}terrenos e pontos de implantação ilustrativos. Sem estoque, preço ou disponibilidade.
              </p>
            )}
          </div>
          <div>
            {isMasterplan(study) ? (
              <>
                <h2 style={{ fontSize: 17 }}>Equipamentos do estudo</h2>
                <ul style={{ paddingLeft: 20 }}>
                  {study.amenities.map((a) => (
                    <li key={a.id}>
                      {a.title} <span className="note">· {GROUP_LABEL[a.group]}</span>
                      {a.note && <span className="note"> — {a.note}</span>}
                    </li>
                  ))}
                </ul>
                <h2 style={{ fontSize: 17, marginTop: 24 }}>Casas conceituais no cenário</h2>
                <ul style={{ paddingLeft: 20 }}>
                  {study.buildings.map((b) => {
                    const l = study.lots.find((x) => x.id === b.lotId)!;
                    const sc = study.scenarios.find((s) => s.id === b.scenarioId)!;
                    return (
                      <li key={b.id}>
                        {b.label}: <Link href={lotHref(study, l.id)}>{parcelTitle(l, v.id)}</Link> · {sc.title}
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <>
                <h2 style={{ fontSize: 17 }}>Cenários de construção</h2>
                <ul style={{ paddingLeft: 20 }}>
                  {study.scenarios.map((s) => (
                    <li key={s.id}>
                      <b>{s.title}</b> <span className="note">· {s.summary}</span>
                    </li>
                  ))}
                </ul>
                {study.sectors.length > 0 && (
                  <>
                    <h2 style={{ fontSize: 17, marginTop: 24 }}>Setores ilustrativos</h2>
                    <p className="note">{[...new Set(study.sectors.map((s) => SECTOR_LABEL[s.use]))].join(', ')}. Sem produtividade, recurso hídrico, licença, reserva legal ou APP afirmados.</p>
                  </>
                )}
                <p className="concept-tag" style={{ marginTop: 24 }}>
                  Afastamentos de {sb.front} m demonstrativos. {sb.note}
                </p>
              </>
            )}
          </div>
        </div>
        <section id={v.segment} style={{ marginTop: 56 }} aria-labelledby="colecao-t">
          <h2 id="colecao-t" className="display" style={{ fontSize: 44 }}>
            {Many} {n.feminine ? 'publicadas' : 'publicados'} ({lots.length})
          </h2>
          <div style={{ overflowX: 'auto', marginTop: 16 }}>
            <table className="lot-table">
              <caption className="sr-only">
                {Many} {study.development.feminine ? 'da' : 'do'} {study.development.title}
                {condo ? ', com situação fictícia' : ', estudo sem estoque'}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{n.one.charAt(0).toUpperCase() + n.one.slice(1)}</th>
                  <th scope="col">Código</th>
                  <th scope="col">Área</th>
                  {condo || lots.some((l) => l.frontageM != null) ? <th scope="col">Frente</th> : null}
                  <th scope="col">{condo ? 'Situação' : 'ID'}</th>
                </tr>
              </thead>
              <tbody>
                {lots.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <Link href={lotHref(study, l.id)}>{parcelTitle(l, v.id)}</Link>
                    </td>
                    <td>{l.code}</td>
                    <td>{formatArea(l.areaM2)}</td>
                    {condo || lots.some((x) => x.frontageM != null) ? <td>{formatMeters(l.frontageM)}</td> : null}
                    <td>
                      {condo ? (
                        <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                          <Swatch status={l.status} />
                          {STATUS_LABEL[l.status]}
                        </span>
                      ) : (
                        <span className="note">{l.id}</span>
                      )}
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
