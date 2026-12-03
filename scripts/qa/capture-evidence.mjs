// Evidência de QA (qa/ACEITE.md): capturas reais desktop/celular, vídeo do
// percurso de ida e de volta, estados (ficha, lista, explorar, tour, sem WebGL,
// interesse), console e métricas com as condições de medição.
// Uso: npm run build && npm start (porta 3077 ou BASE_URL) e, noutro terminal,
//      npm run qa:evidence
import { chromium, devices } from '@playwright/test';
import { mkdir, writeFile, readdir, stat, rm, readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import os from 'node:os';
import path from 'node:path';

const BASE = process.env.BASE_URL ?? 'http://localhost:3077';
const VERSION = process.env.EVIDENCE_VERSION ?? 'v0.1.0';
const OUT = path.resolve('qa/evidence', VERSION);
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
// perfil fixo nas capturas (o que um desktop de 4 núcleos recebe); a adaptação fica medida em 'cycles'
const Q = process.env.EVIDENCE_QUALITY ?? 'balanced';
const ONLY = (process.env.ONLY ?? 'desktop,mobile,states,cycles,video,fallback').split(',');
const SCENE_POINTS = [
  ['01-territorio', 0.03],
  ['02-chegada', 0.2],
  ['03-cotidiano', 0.31],
  ['04-masterplan', 0.47],
  ['05-escolher', 0.59],
  ['06-imaginar-crescendo', 0.7],
  ['06-imaginar-casa', 0.775],
  ['07-entrar-corte', 0.845],
  ['07-entrar-interior', 0.885],
  ['08-conversar', 0.985],
];

const consoleLog = [];
function watch(page, label) {
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') consoleLog.push({ label, type: m.type(), text: m.text().slice(0, 400) });
  });
  page.on('pageerror', (e) => consoleLog.push({ label, type: 'pageerror', text: e.message }));
}

async function ready(page) {
  await page.waitForSelector('.stage[data-spatial="ready"], .stage[data-spatial="unsupported"], .stage[data-spatial="error"]', { timeout: 180000 });
  return page.getAttribute('.stage', 'data-spatial');
}

async function goProgress(page, p, settle = 900) {
  await page.evaluate((p) => {
    const el = document.getElementById('conteudo');
    const r = el.getBoundingClientRect();
    window.scrollTo({ top: r.top + window.scrollY + p * (r.height - window.innerHeight), behavior: 'instant' });
  }, p);
  const t0 = Date.now();
  while (Date.now() - t0 < 20000) {
    const pr = await page.evaluate(() => window.__TERRENOS_QA__?.info().progress ?? null);
    if (pr == null || Math.abs(pr - p) < 0.0025) break;
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(settle);
}

const shot = (page, name) => page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 80 });
// espera por estado da jornada com polling por intervalo: em renderização por software contínua
// (explorar em DSF 2) o requestAnimationFrame fica sem fôlego e esperas por visibilidade expiram
const journeyIs = (page, j) =>
  page.waitForFunction((j) => document.querySelector('.stage')?.getAttribute('data-journey') === j, j, { timeout: 90000, polling: 300 });
const errors = [];
const fail = (section, e) => {
  errors.push({ section, error: String(e?.message ?? e).split('\n')[0].slice(0, 300) });
  console.error(`[${section}] falhou:`, e?.message ?? e);
};

async function sceneSet(browser, label, ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  watch(page, label);
  // LCP e CLS de laboratório (registrados antes dos scripts da página)
  await page.addInitScript(() => {
    const v = (window.__vitals = { lcp: 0, cls: 0 });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) v.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) v.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  const t0 = Date.now();
  await page.goto(`${BASE}/?qa&q=${Q}`, { waitUntil: 'load' });
  const spatial = await ready(page);
  const readyMs = Date.now() - t0;
  const lcpMs = await page.evaluate(() => Math.round(window.__vitals.lcp));
  const perScene = [];
  for (const [name, p] of SCENE_POINTS) {
    await goProgress(page, p);
    await shot(page, `${label}-${name}`);
    const i = await page.evaluate(() => window.__TERRENOS_QA__?.info() ?? null);
    perScene.push({ scene: name, calls: i?.calls ?? null, triangles: i?.triangles ?? null });
  }
  const cls = await page.evaluate(() => +window.__vitals.cls.toFixed(4));
  const info = await page.evaluate(() => window.__TERRENOS_QA__?.info() ?? null);
  await ctx.close();
  const calls = perScene.map((s) => s.calls).filter((c) => c != null);
  return {
    spatial,
    readyMs,
    webVitals: { lcpMs, cls, note: 'Laboratório local: servidor na mesma máquina, sem limitação de CPU/rede. CLS = soma dos layout-shift sem entrada recente, durante toda a rolagem da jornada.' },
    perScene,
    maxCalls: calls.length ? Math.max(...calls) : null,
    info,
  };
}

function stats(ft) {
  if (!ft?.length) return null;
  const s = [...ft].sort((a, b) => a - b);
  const q = (x) => s[Math.min(s.length - 1, Math.floor(x * s.length))];
  return { samples: s.length, medianMs: +q(0.5).toFixed(1), p95Ms: +q(0.95).toFixed(1), approxFpsMedian: +(1000 / q(0.5)).toFixed(1) };
}

async function dirSize(dir) {
  let total = 0;
  for (const f of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    total += f.isDirectory() ? await dirSize(p) : (await stat(p)).size;
  }
  return total;
}

await mkdir(OUT, { recursive: true });
// com ONLY, refaz só as partes pedidas e preserva as demais medições já registradas
let previous = null;
if (process.env.ONLY) {
  try {
    previous = JSON.parse(await readFile(path.join(OUT, 'metrics.json'), 'utf8'));
  } catch {
    previous = null;
  }
}
// Checagem prévia: um servidor iniciado antes do último build entrega HTML com chunks que não existem
// mais, e cada seção esperaria o 3D até o tempo-limite. Falha cedo, com o motivo.
{
  const res = await fetch(`${BASE}/`).catch(() => null);
  if (!res?.ok) {
    console.error(`Servidor não respondeu em ${BASE}. Rode npm run build e depois npx next start -p 3077.`);
    process.exit(1);
  }
  const chunks = [...new Set((await res.text()).match(/\/_next\/static\/[^"']+\.js/g) ?? [])];
  const missing = [];
  for (const c of chunks) if (!(await fetch(`${BASE}${c}`)).ok) missing.push(c);
  if (missing.length) {
    console.error(`O servidor em ${BASE} entrega ${missing.length} chunk(s) inexistente(s) (${missing[0]}…): build mais novo que o servidor. Reinicie o next start.`);
    process.exit(1);
  }
}
// memória precisa e GC exposto só para a medição de ciclos
const browser = await chromium.launch({ args: [...ARGS, '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const report = {
  version: VERSION,
  capturedAt: new Date().toISOString(),
  conditions: {
    renderer: 'Chromium headless + SwiftShader (WebGL por software, sem GPU)',
    cpu: `${os.cpus()[0]?.model ?? 'desconhecido'} × ${os.cpus().length} vCPU`,
    memoryGB: +(os.totalmem() / 2 ** 30).toFixed(1),
    note: 'Medições em renderização por software NÃO representam desempenho em GPU real (celular intermediário ou desktop). Servem para comparar versões nas mesmas condições.',
    base: BASE,
    sceneQuality: `?q=${Q} (perfil fixo; sem adaptação) — exceto 'cycles', que roda adaptativo`,
  },
};

if (ONLY.includes('desktop')) try { report.desktop = await sceneSet(browser, 'desktop-1440', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); } catch (e) { fail('desktop', e); }
if (ONLY.includes('mobile')) try { report.mobile = await sceneSet(browser, 'mobile-390', { ...devices['iPhone 13'], defaultBrowserType: undefined }); } catch (e) { fail('mobile', e); }

if (ONLY.includes('states')) try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  watch(page, 'states');
  await page.goto(`${BASE}/?qa&q=${Q}`);
  await ready(page);
  await goProgress(page, 0.59);
  await page.evaluate(() => window.__TERRENOS_QA__.store.setState({ selectedLotId: 'e01-b07', detailOpen: true }));
  await page.waitForTimeout(1800);
  await shot(page, 'estado-ficha-do-lote');
  await page.keyboard.press('Escape');
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Lotes/ }).click();
  await page.getByTestId('lot-browser').getByLabel('Buscar por código').fill('Z-99');
  await page.waitForTimeout(600);
  await shot(page, 'estado-lista-filtro-vazio');
  await page.getByTestId('empty-state').getByRole('button', { name: 'Limpar filtros' }).click();
  await page.getByTestId('lot-browser').getByRole('button', { name: 'Disponível', exact: true }).click();
  await page.waitForTimeout(1200);
  await shot(page, 'estado-lista-disponiveis');
  await page.keyboard.press('Escape');
  await goProgress(page, 0.47);
  await page.locator('section[data-scene="masterplan"].is-active').getByRole('button', { name: 'Explorar livremente' }).click();
  await journeyIs(page, 'explore');
  await page.waitForTimeout(1500);
  await shot(page, 'estado-explorar');
  await page.getByRole('button', { name: 'Voltar à jornada' }).click();
  await journeyIs(page, 'cinematic');
  await goProgress(page, 0.86);
  await page.getByRole('button', { name: 'Fazer o tour da casa' }).click();
  await journeyIs(page, 'tour');
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(2200);
    await shot(page, `estado-tour-${i + 1}`);
    await page.getByRole('button', { name: 'Próximo ambiente' }).click();
  }
  await page.getByRole('button', { name: 'Sair do tour' }).click();
  await journeyIs(page, 'cinematic');
  await page.evaluate(() => window.__TERRENOS_QA__.store.setState({ timeOfDay: 'night' }));
  await goProgress(page, 0.775, 2600);
  await shot(page, 'estado-noite');
  await page.evaluate(() => window.__TERRENOS_QA__.store.setState({ timeOfDay: 'day', selectedLotId: 'e01-d02', inquiryOpen: true }));
  await page.waitForTimeout(500);
  const dlg = page.getByTestId('inquiry-dialog');
  await dlg.getByRole('button', { name: 'Preparar interesse' }).click();
  await shot(page, 'estado-interesse-erros');
  await dlg.getByLabel('Como podemos chamar você?').fill('Pessoa de Teste');
  await dlg.getByLabel('E-mail ou telefone com DDD').fill('teste@exemplo.com');
  await dlg.getByRole('button', { name: 'Preparar interesse' }).click();
  await page.waitForTimeout(400);
  await shot(page, 'estado-interesse-preparado');
  report.states = { info: await page.evaluate(() => window.__TERRENOS_QA__?.info() ?? null) };
  await ctx.close();
} catch (e) {
  fail('states', e);
}

if (ONLY.includes('cycles')) try {
  // três ciclos completos de ida e volta: procura acúmulo de geometria/textura/heap (PERFORMANCE_E_ACESSIBILIDADE.md)
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  watch(page, 'cycles');
  await page.goto(`${BASE}/?qa`);
  await ready(page);
  const snap = async () =>
    page.evaluate(() => {
      const i = window.__TERRENOS_QA__?.info() ?? {};
      const m = performance.memory;
      return { quality: i.quality, dpr: i.dpr, geometries: i.geometries, textures: i.textures, programs: i.programs, heapMB: m ? +(m.usedJSHeapSize / 2 ** 20).toFixed(1) : null };
    });
  const samples = [{ cycle: 0, ...(await snap()) }];
  for (let c = 1; c <= 3; c++) {
    for (const p of [0.2, 0.47, 0.775, 0.885, 1, 0.6, 0.3, 0]) await goProgress(page, p, 200);
    await page.evaluate(() => window.gc?.());
    await page.waitForTimeout(200);
    await page.waitForTimeout(800);
    samples.push({ cycle: c, ...(await snap()) });
  }
  report.cycles = { samples, note: 'Sem ?q: qualidade adaptativa ligada (quality/dpr mostram o ajuste ao tempo de quadro medido). heap = performance.memory (Chromium, memória precisa) após window.gc() exposto por --js-flags=--expose-gc.' };
  await ctx.close();
} catch (e) {
  fail('cycles', e);
}

if (ONLY.includes('fallback')) try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  watch(page, 'fallback');
  await page.goto(`${BASE}/?nowebgl`);
  await ready(page);
  // sem ?qa não há progresso para conferir: espera a revelação do texto (0,8 s + até 0,18 s de atraso) assentar
  await goProgress(page, 0.47, 1500);
  await shot(page, 'fallback-sem-webgl-masterplan');
  await ctx.close();
  const noJs = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const p2 = await noJs.newPage();
  await p2.goto(`${BASE}/`);
  await shot(p2, 'fallback-sem-javascript-topo');
  await p2.goto(`${BASE}/empreendimentos/estudo-01/lotes/e01-b07`);
  await shot(p2, 'fallback-sem-javascript-ficha-estatica');
  await noJs.close();
} catch (e) {
  fail('fallback', e);
}

if (ONLY.includes('video')) try {
  const vdir = path.join(OUT, 'video-tmp');
  await rm(vdir, { recursive: true, force: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: vdir, size: { width: 1280, height: 720 } } });
  const page = await ctx.newPage();
  watch(page, 'video');
  await page.goto(`${BASE}/?qa&q=${Q}`);
  await ready(page);
  await page.waitForTimeout(1500);
  // ida (0 → 1) e volta (1 → 0) em rolagem contínua; o diretor amortece o progresso
  const run = async (from, to) => {
    const steps = 160;
    for (let i = 0; i <= steps; i++) {
      const p = from + ((to - from) * i) / steps;
      await page.evaluate((p) => {
        const el = document.getElementById('conteudo');
        const r = el.getBoundingClientRect();
        window.scrollTo({ top: r.top + window.scrollY + p * (r.height - window.innerHeight), behavior: 'instant' });
      }, p);
      await page.waitForTimeout(110);
    }
    await page.waitForTimeout(2500);
  };
  await run(0, 1);
  await run(1, 0);
  report.video = { info: await page.evaluate(() => window.__TERRENOS_QA__?.info() ?? null) };
  const v = page.video();
  await ctx.close();
  if (v) await v.saveAs(path.join(OUT, 'jornada-ida-e-volta.webm'));
  await rm(vdir, { recursive: true, force: true });
} catch (e) {
  fail('video', e);
}

await browser.close();

for (const k of ['desktop', 'mobile', 'states', 'video']) {
  const info = report[k]?.info;
  if (info?.frameTimes) {
    report[k].frameStats = stats(info.frameTimes);
    delete info.frameTimes;
  }
}
try {
  report.bundle = { nextStaticBytes: await dirSize('.next/static') };
  const chunks = await readdir('.next/static/chunks');
  const sizes = await Promise.all(chunks.filter((f) => f.endsWith('.js')).map(async (f) => ({ f, b: (await stat(path.join('.next/static/chunks', f))).size })));
  sizes.sort((a, b) => b.b - a.b);
  report.bundle.largestChunks = sizes.slice(0, 6);
  // JS inicial da página (scripts referenciados no HTML de /), em gzip; o 3D chega depois, sob demanda
  const html = await (await fetch(`${BASE}/`)).text();
  const srcs = [...new Set([...html.matchAll(/<script[^>]+src="(\/_next\/static\/[^"]+\.js)"/g)].map((m) => m[1]))];
  let initialGzip = 0;
  for (const src of srcs) initialGzip += gzipSync(await readFile(path.join('.next', src.replace('/_next/', '')))).length;
  report.bundle.initialScripts = srcs.length;
  report.bundle.initialJsGzipBytes = initialGzip;
  const spatialChunk = sizes.find(({ f }) => !srcs.some((x) => x.endsWith(f)));
  report.bundle.largestLazyChunk = spatialChunk ? { f: spatialChunk.f, bytes: spatialChunk.b, gzipBytes: gzipSync(await readFile(path.join('.next/static/chunks', spatialChunk.f))).length } : null;
} catch (e) {
  report.bundleError = String(e);
}
report.console = consoleLog;
report.errors = errors;
if (previous) {
  const redone = new Set(ONLY);
  for (const [k, v] of Object.entries(previous)) if (!(k in report)) report[k] = v;
  report.console = [...(previous.console ?? []).filter((c) => !redone.has(c.label.split('-')[0]) && !redone.has(c.label)), ...consoleLog];
  report.partialRecapture = { sections: ONLY, at: report.capturedAt };
  report.capturedAt = previous.capturedAt;
}
await writeFile(path.join(OUT, 'metrics.json'), JSON.stringify(report, null, 2));
if (errors.length) process.exitCode = 1;
console.log(JSON.stringify({ out: OUT, console: consoleLog.length, desktop: report.desktop?.readyMs, mobile: report.mobile?.readyMs }, null, 2));
