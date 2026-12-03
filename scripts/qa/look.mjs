// Inspeção rápida durante o desenvolvimento (não substitui npm run qa:evidence).
// Uso, com o servidor de produção na 3077: node scripts/qa/look.mjs <pasta-de-saída> [largura] [altura] [pontos, ex.: 0.03,0.47,0.985]
// Salva um PNG por ponto da jornada e imprime renderer.info e avisos de console.
import { chromium } from '@playwright/test';
const out = process.argv[2];
const w = Number(process.argv[3] || 1440), h = Number(process.argv[4] || 900);
const points = (process.argv[5] || '0.02,0.1,0.19,0.24,0.31,0.38,0.47,0.59,0.7,0.775,0.84,0.885,0.97').split(',').map(Number);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
const t0 = Date.now();
await page.goto('http://localhost:3077/?qa', { waitUntil: 'load' });
await page.waitForSelector('.stage[data-spatial="ready"], .stage[data-spatial="error"], .stage[data-spatial="unsupported"]', { timeout: 120000 });
console.log('spatial', await page.getAttribute('.stage', 'data-spatial'), 'in', Date.now() - t0, 'ms');
for (const p of points) {
  await page.evaluate((p) => { const q = window.__TERRENOS_QA__; const el = document.getElementById('conteudo'); const r = el.getBoundingClientRect(); const top = r.top + scrollY; const span = r.height - innerHeight; scrollTo({ top: top + p * span, behavior: 'instant' }); }, p);
  // espera o diretor amortecido alcançar
  const start = Date.now();
  while (Date.now() - start < 15000) {
    const pr = await page.evaluate(() => window.__TERRENOS_QA__?.info().progress);
    if (Math.abs(pr - p) < 0.002) break;
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}/p${String(Math.round(p * 1000)).padStart(3, '0')}.png` });
}
const info = await page.evaluate(() => window.__TERRENOS_QA__?.info());
console.log(JSON.stringify({ ...info, frameTimes: undefined, ft: info.frameTimes?.length }));
console.log(logs.slice(0, 30).join('\n'));
await browser.close();
