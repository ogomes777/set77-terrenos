import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { SITE } from '@/config/site';

// Fontes locais (OFL, arquivos do @fontsource) via next/font: preload e fonte reserva com métricas
// ajustadas, para o texto visível na primeira pintura não mudar de quebra quando a fonte chega (CLS).
// Subconjunto latino (U+0000–00FF) cobre o português.
const instrumentSerif = localFont({
  src: [
    { path: '../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2', weight: '400', style: 'italic' },
  ],
  variable: '--font-serif',
  display: 'swap',
  adjustFontFallback: 'Times New Roman',
});
const dmSans = localFont({
  src: '../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',
  weight: '100 1000',
  variable: '--font-sans',
  display: 'swap',
  adjustFontFallback: 'Arial',
});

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
    <html lang="pt-BR" className={`no-js ${instrumentSerif.variable} ${dmSans.variable}`} suppressHydrationWarning>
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
