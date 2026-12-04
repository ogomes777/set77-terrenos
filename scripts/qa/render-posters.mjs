// Gera os pôsteres do fallback (sem 3D) a partir da própria cena de cada vertente.
// Uso: servidor de produção em http://localhost:3077 (npm run build && npx next start -p 3077)
//      node scripts/qa/render-posters.mjs
// Saída: public/posters/<vertente>-wide.jpg (1600×1000) e -tall.jpg (900×1700).
// Renderização por software (SwiftShader): serve para imagem estática, não mede desempenho.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://localhost:3077';
const OUT = new URL('../../public/posters/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const SHOTS = [
  { vertical: 'condominium', path: '/', p: 0.035 },
  { vertical: 'nature', path: '/terrenos/natureza', p: 0.04 },
  { vertical: 'industrial', path: '/terrenos/industrial', p: 0.04 },
  { vertical: 'estates', path: '/terrenos/grandes-areas', p: 0.04 },
];
const SIZES = [
  { name: 'wide', width: 1600, height: 1000, mobile: false },
  { name: 'tall', width: 900, height: 1700, mobile: true },
];

const HIDE = `.journey, .site-header, .chapters, .concept-flag, .poi-layer, .stage-vignette, .mode-bar, .notice, .sheet, .drawer, .skip-link { visibility: hidden !important; }`;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const s of SHOTS) {
  for (const z of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: z.width, height: z.height }, deviceScaleFactor: 1, ...(z.mobile ? { isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage();
    await page.goto(`${BASE}${s.path}?qa&q=full`, { waitUntil: 'load' });
    await page.waitForSelector('.stage[data-spatial="ready"]', { timeout: 240_000 });
    await page.evaluate((p) => window.__TERRENOS_QA__.goTo(p), s.p);
    const t0 = Date.now();
    while (Date.now() - t0 < 30_000) {
      const pr = await page.evaluate(() => window.__TERRENOS_QA__.info().progress);
      if (Math.abs(pr - s.p) < 0.0015) break;
      await page.waitForTimeout(200);
    }
    await page.addStyleTag({ content: HIDE });
    await page.waitForTimeout(2500); // sombras e vegetação assentam
    const file = `${OUT}${s.vertical}-${z.name}.jpg`;
    await page.locator('.stage canvas').screenshot({ path: file, type: 'jpeg', quality: 78 });
    console.log('ok', file);
    await ctx.close();
  }
}
await browser.close();
