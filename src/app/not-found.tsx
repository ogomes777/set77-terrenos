import Link from 'next/link';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="page">
        <p className="eyebrow">404</p>
        <h1 className="display">Este caminho não existe.</h1>
        <p className="lede">O endereço pode estar errado ou o conteúdo foi retirado do estudo.</p>
        <p className="row" style={{ marginTop: 24 }}>
          <Link className="btn btn-primary" href="/">
            Voltar à jornada
          </Link>
          <Link className="btn" href="/empreendimentos/estudo-01">
            Ver lotes do Estudo 01
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
