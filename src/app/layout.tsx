import type { Metadata, Viewport } from 'next';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/instrument-serif/latin-ext-400.css';
import '@fontsource-variable/dm-sans/wght.css';
import './globals.css';
import { SITE } from '@/config/site';

export const metadata: Metadata = {
  title: { default: `${SITE.workingName} · estudo conceitual`, template: `%s · ${SITE.workingName}` },
  description: 'Jornada espacial para conhecer terrenos: chegada, masterplan, escolha do lote e construção possível. Estudo conceitual com dados fictícios.',
  robots: { index: false, follow: false }, // base local/demonstração: não indexar
  applicationName: SITE.workingName,
};

export const viewport: Viewport = {
  themeColor: '#f3f0e9',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="no-js" suppressHydrationWarning>
      <head>
        {/* habilita revelações progressivas só quando há JS; sem JS todo texto fica visível */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.replace('no-js','js')" }} />
      </head>
      <body>
        <a className="skip" href="#conteudo">
          Pular para o conteúdo
        </a>
        {children}
      </body>
    </html>
  );
}
