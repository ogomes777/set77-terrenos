import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { VERTICALS, verticalBySlug } from '@/domain/verticals';
import { getRepository } from '@/adapters/repository';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { InquiryForm } from '@/components/inquiry/InquiryForm';

export const dynamicParams = false;
export function generateStaticParams() {
  return VERTICALS.map((v) => ({ vertente: v.slug }));
}

type Props = { params: Promise<{ vertente: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const v = verticalBySlug((await params).vertente);
  return { title: v ? `${v.title} — vertente` : 'Vertente' };
}

export default async function VerticalPage({ params }: Props) {
  const v = verticalBySlug((await params).vertente);
  if (!v) notFound();
  const plans = getRepository()
    .allMasterplans()
    .filter((p) => p.development.vertical === v.id);
  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="page">
        <nav className="crumbs" aria-label="Trilha">
          <Link href="/">Início</Link> / <span>Vertentes</span> / <span aria-current="page">{v.title}</span>
        </nav>
        <div className="page-grid">
          <div>
            <p className="eyebrow">{v.stateLabel}</p>
            <h1 className="display">{v.title}</h1>
            <p className="lede">{v.door}</p>
            <h2 style={{ fontSize: 17, marginTop: 36 }}>A pergunta desta vertente</h2>
            <p>{v.question}</p>
            <h2 style={{ fontSize: 17, marginTop: 28 }}>Jornada prevista</h2>
            <ol className="facts" style={{ listStyle: 'decimal', paddingLeft: 20, display: 'grid', gap: 6 }}>
              {v.journey.map((j) => (
                <li key={j}>{j}</li>
              ))}
            </ol>
            <h2 style={{ fontSize: 17, marginTop: 28 }}>O que precisa de fonte antes de publicar</h2>
            <ul style={{ paddingLeft: 20 }}>
              {v.fieldsToValidate.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            {plans.length > 0 ? (
              <div style={{ marginTop: 28 }}>
                <h2 style={{ fontSize: 17 }}>Estudos navegáveis</h2>
                <ul style={{ paddingLeft: 0, listStyle: 'none', display: 'grid', gap: 10 }}>
                  {plans.map((p) => (
                    <li key={p.development.id} className="featured" style={{ maxWidth: 520 }}>
                      <p>
                        <b>{p.development.title}</b> · {p.lots.filter((l) => l.publication === 'published').length} lotes fictícios
                      </p>
                      <Link className="btn btn-primary" href="/#chegada" style={{ marginLeft: 'auto' }}>
                        Entrar na jornada
                      </Link>
                      <Link className="btn" href={`/empreendimentos/${p.development.slug}`}>
                        Lotes
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="concept-tag" style={{ marginTop: 28 }}>
                Nenhuma área publicada nesta vertente. Não exibimos infraestrutura de condomínio onde ela não existe.
              </p>
            )}
          </div>
          <div className="panel">
            <InquiryForm
              ctx={{ vertical: v.id, development: null, lot: null, scenario: null, link: `/terrenos/${v.slug}` }}
              heading={v.state === 'in-study' ? 'Avise-me quando houver áreas' : 'Conversar sobre esta vertente'}
            />
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
