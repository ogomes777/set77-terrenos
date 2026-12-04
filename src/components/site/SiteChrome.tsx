// Cabeçalho e rodapé. Links funcionam sem JS; na jornada, o cliente
// intercepta [data-action] para abrir a lista sem sair da página.
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SITE } from '@/config/site';
import { VERTICALS } from '@/domain/verticals';
import { DEMO_MASTERPLAN } from '@/adapters/demo/repository';
import { getRepository } from '@/adapters/repository';
import { experiencePath, studyHref } from '@/domain/study';

export function SiteHeader({ actions }: { actions?: ReactNode }) {
  return (
    <header className="site-header">
      <Link href="/" className="wordmark" aria-label={`${SITE.workingName} — início`}>
        {SITE.workingName}
        <small>{SITE.studio}</small>
      </Link>
      {actions ?? (
        <nav className="header-actions" aria-label="Principal">
          <Link className="btn btn-quiet hide-sm" href="/#territorio">
            Vertentes
          </Link>
          <Link className="btn btn-quiet" href={studyHref(DEMO_MASTERPLAN)}>
            Estudos
          </Link>
          <Link className="btn btn-primary" href="/#conversar">
            Conversar
          </Link>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  const d = DEMO_MASTERPLAN.development;
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <p className="wordmark" style={{ margin: 0 }}>
            {SITE.workingName} <small>{SITE.studio}</small>
          </p>
          <p className="note" style={{ maxWidth: '46ch', marginTop: 14 }}>
            {DEMO_MASTERPLAN.disclaimer} Nome de trabalho; marca, domínio e dados oficiais pendentes de validação.
          </p>
          <p className="note">
            Versão {SITE.version} · dados {d.provenance.revision}
          </p>
        </div>
        <div>
          <p className="eyebrow">Vertentes</p>
          <ul>
            {VERTICALS.map((v) => (
              <li key={v.id}>
                <Link href={experiencePath(v.id)}>{v.title}</Link> <span className="note">· jornada navegável</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="eyebrow">Estudos conceituais</p>
          <ul>
            {getRepository()
              .allStudies()
              .map((st) => (
                <li key={st.development.id}>
                  <Link href={studyHref(st)}>{st.development.shortTitle}</Link> <span className="note">· {st.lots.filter((l) => l.publication === 'published').length} {VERTICALS.find((v) => v.id === st.development.vertical)?.nouns.many}</span>
                </li>
              ))}
            <li>
              <Link href="/#conversar">Conversar</Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
