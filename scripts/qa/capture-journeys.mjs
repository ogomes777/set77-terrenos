// Evidências v0.2.0 por vertente (qa/ACEITE.md + devolutiva, item “Evidências”):
//  - capturas desktop (1440×900) e celular (390×844) no meio de cada cena, com draw calls por cena;
//  - início, meio e fim das transições de maior impacto: implantação, corte para o interior e uma própria da vertente;
//  - estados: seleção (ficha), troca de cenário, construção revelada, explorar e voltar, tour, atendimento com contexto;
//  - alternativa sem WebGL (pôster da vertente + mapa 2D) no desktop e no celular;
//  - vídeo do percurso de ida (0 → 1) e volta (1 → 0), transcodificado com ffmpeg (H.264, 960 px);
//  - ciclos de ida e volta para procurar acúmulo (geometrias, texturas, programas, heap após gc);
//  - JS inicial de cada página (gzip calculado sobre os arquivos do build).
// Uso: npm run build && npx next start -p 3077; depois
//      node --experimental-strip-types --no-warnings scripts/qa/capture-journeys.mjs
// Variáveis: BASE_URL, EVIDENCE_VERSION (v0.2.0), ONLY (vertentes), PARTS (desktop,mobile,transitions,states,fallback,cycles,video,bundle)
// Recaptura parcial (ONLY/PARTS) mescla com o metrics.json existente e registra quais seções foram refeitas.
// SwiftShader (WebGL por software): imagens e comportamento valem; tempos de quadro NÃO medem aparelhos reais.
import { chromium } from '@playwright/test';
import { mkdir, writeFile, readFile, rm, readdir, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import os from 'node:os';
import path from 'node:path';
import { JOURNEYS } from '../../src/features/journey/shots.ts';

const BASE = process.env.BASE_URL ?? 'http://localhost:3077';
const VERSION = process.env.EVIDENCE_VERSION ?? 'v0.2.0';
const ROOT = path.resolve('qa/evidence', VERSION);
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const Q = process.env.EVIDENCE_QUALITY ?? 'balanced';
const PARTS = (process.env.PARTS ?? 'desktop,mobile,transitions,states,fallback,cycles,video,bundle').split(',');

const V = [
  { id: 'condominium', dir: '1-condominio', path: '/', param: 'lote', other: 'e01-d02', extra: { name: 'masterplan-revela-lotes', range: JOURNEYS.condominium.reveal }, tour: 0.86, explore: 0.47 },
  { id: 'nature', dir: '2-natureza', path: '/terrenos/natureza', param: 'terreno', other: 'sr1-t2', extra: { name: 'paisagem-para-horizonte', range: [0.1, 0.165] }, tour: 0.84, explore: 0.41 },
  { id: 'industrial', dir: '3-industrial', path: '/terrenos/industrial', param: 'terreno', other: 'pl1-a4', extra: { name: 'perimetro-se-desenha', range: [0.36, 0.47] }, tour: 0.84, explore: 0.43 },
  { id: 'estates', dir: '4-grandes-areas', path: '/terrenos/grandes-areas', param: 'terreno', other: 'fz1-p2', extra: { name: 'territorio-desce-aos-limites', range: [0.09, 0.2] }, tour: 0.75, explore: 0.2 },
].filter((v) => !process.env.ONLY || process.env.ONLY.split(',').includes(v.id));

const consoleLog = [];
const errors = [];
const NOISE = /GPU stall|GL Driver Message|KHR_parallel_shader_compile/;
const watch = (page, label) => {
  page.on('console', (m) => {
    if ((m.type() === 'error' || m.type() === 'warning') && !NOISE.test(m.text())) consoleLog.push({ label, type: m.type(), text: m.text().slice(0, 300) });
  });
  page.on('pageerror', (e) => consoleLog.push({ label, type: 'pageerror', text: e.message }));
};
const fail = (label, e) => {
  errors.push({ label, error: String(e?.message ?? e).split('\n')[0] });
  console.error(`!! ${label}:`, String(e?.message ?? e).split('\n')[0]);
};

const ready = (page) =>
  page.waitForSelector('.stage[data-spatial="ready"], .stage[data-spatial="unsupported"], .stage[data-spatial="error"]', { timeout: 240_000 }).then(() => page.getAttribute('.stage', 'data-spatial'));

async function go(page, p, settle = 1100) {
  await page.evaluate((p) => window.__TERRENOS_QA__.goTo(p), p);
  const t0 = Date.now();
  while (Date.now() - t0 < 25_000) {
    const pr = await page.evaluate(() => window.__TERRENOS_QA__?.info().progress ?? null);
    if (pr == null || Math.abs(pr - p) < 0.002) break;
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(settle);
}
const journeyIs = (page, j) => page.waitForFunction((j) => document.querySelector('.stage')?.dataset.journey === j, j, { timeout: 30_000 });
// SwiftShader desenha poucos quadros por segundo: a transição de 1,1 s de animação pode levar vários segundos reais
const settled = async (page, extra = 600) => {
  await page.waitForFunction(() => window.__TERRENOS_QA__?.info().moving === false, null, { timeout: 60_000 });
  await page.waitForTimeout(extra);
};
const jpg = (page, dir, name) => page.screenshot({ path: path.join(dir, `${name}.jpg`), type: 'jpeg', quality: 80 });
const pad = (n) => String(n).padStart(2, '0');
const scenePoint = (s) => (s.id === 'conversation' ? 0.985 : (s.range[0] + s.range[1]) / 2);
function pct(a, q) {
  if (!a?.length) return null;
  const s = [...a].sort((x, y) => x - y);
  return +s[Math.min(s.length - 1, Math.floor(q * s.length))].toFixed(1);
}

// servidor mais velho que o build entrega chunks inexistentes (500): melhor parar do que capturar a tela errada
{
  const html = await (await fetch(`${BASE}/`)).text();
  const srcs = [...html.matchAll(/<script[^>]+src="\/_next\/(static\/[^"]+\.js)"/g)].map((m) => m[1]);
  const missing = [];
  for (const s of srcs) await stat(path.join('.next', s)).catch(() => missing.push(s));
  if (missing.length) {
    console.error(`O servidor em ${BASE} entrega ${missing.length} chunk(s) que não existem no build atual (${missing[0]}…). Reinicie o next start.`);
    process.exit(1);
  }
}

let previous = null;
try {
  previous = JSON.parse(await readFile(path.join(ROOT, 'metrics.json'), 'utf8'));
} catch {}

const browser = await chromium.launch({ args: [...ARGS, '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const metrics = {
  version: VERSION,
  capturedAt: new Date().toISOString(),
  conditions: {
    renderer: 'Chromium headless + SwiftShader (WebGL por software, sem GPU)',
    cpu: `${os.cpus()[0]?.model ?? 'desconhecido'} × ${os.cpus().length} vCPU`,
    memoryGB: +(os.totalmem() / 2 ** 30).toFixed(1),
    platform: `${os.platform()} ${os.release()}`,
    base: BASE,
    sceneQuality: `?q=${Q} (perfil fixo) nas capturas e no vídeo; 'cycles' roda sem ?q (adaptativo)`,
    note: 'Tempos de quadro e de montagem medem renderização por software e NÃO representam GPU real. Servem para comparar versões nas mesmas condições.',
  },
  verticals: {},
};

async function sceneRun(v, label, ctxOpts) {
  const J = JOURNEYS[v.id];
  const dir = path.join(ROOT, v.dir);
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  watch(page, `${v.id}/${label}`);
  try {
    const t0 = Date.now();
    await page.goto(`${BASE}${v.path}?qa&q=${Q}`);
    const spatial = await ready(page);
    const readyMs = Date.now() - t0;
    const perScene = [];
    for (const [i, s] of J.scenes.entries()) {
      await go(page, scenePoint(s));
      await jpg(page, dir, `${label}-${pad(i + 1)}-${s.anchor}`);
      const inf = await page.evaluate(() => window.__TERRENOS_QA__.info());
      perScene.push({ scene: s.id, calls: inf.calls, triangles: inf.triangles });
    }
    const inf = await page.evaluate(() => window.__TERRENOS_QA__.info());
    return {
      spatial,
      readyMs,
      perScene,
      maxCalls: Math.max(...perScene.map((s) => s.calls)),
      maxTriangles: Math.max(...perScene.map((s) => s.triangles)),
      dpr: inf.dpr,
      quality: inf.quality,
      trees: inf.trees,
      geometries: inf.geometries,
      textures: inf.textures,
      programs: inf.programs,
      frameMsP50: pct(inf.frameTimes, 0.5),
      frameMsP95: pct(inf.frameTimes, 0.95),
    };
  } finally {
    await ctx.close();
  }
}

for (const v of V) {
  const J = JOURNEYS[v.id];
  const dir = path.join(ROOT, v.dir);
  await mkdir(dir, { recursive: true });
  const m = (metrics.verticals[v.id] = { ...(previous?.verticals?.[v.id] ?? {}) });
  console.log(`== ${v.id}`);

  if (PARTS.includes('desktop'))
    try {
      m.desktop = await sceneRun(v, 'desktop', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    } catch (e) {
      fail(`${v.id}/desktop`, e);
    }

  if (PARTS.includes('mobile'))
    try {
      m.mobile = await sceneRun(v, 'celular', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    } catch (e) {
      fail(`${v.id}/mobile`, e);
    }

  if (PARTS.includes('transitions'))
    try {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      watch(page, `${v.id}/transitions`);
      await page.goto(`${BASE}${v.path}?qa&q=${Q}`);
      await ready(page);
      const list = [v.extra, { name: 'implantacao', range: J.construction }, { name: 'corte-para-o-interior', range: J.cutaway, clamp: true }];
      m.transitions = [];
      for (const t of list) {
        // o corte pode passar do fim da cena (no condomínio vai até 0,915; “entrar” acaba em 0,9):
        // o fim registrado do corte é o último quadro ainda dentro da cena em que ele começa.
        // A cobertura volta a fechar no último 0,01 da faixa (runtime: smoothstep(fim − 0,01, fim)),
        // então o fim registrado fica antes disso, com o corte inteiro aberto.
        const host = J.scenes.find((s) => s.range[0] <= t.range[0] && t.range[0] < s.range[1]);
        const a = t.range[0];
        const b = t.clamp ? Math.min(t.range[1] - 0.012, host.range[1] - 0.004) : t.range[1];
        const points = [['1-inicio', a + 0.002], ['2-meio', (a + b) / 2], ['3-fim', b - 0.002]];
        for (const [k, p] of points) {
          await go(page, p, 1400);
          await jpg(page, dir, `transicao-${t.name}-${k}`);
        }
        // reverso: volta ao início da mesma transição e confere que a pose retorna (mesma faixa, mesma câmera)
        await go(page, a + 0.002, 1400);
        await jpg(page, dir, `transicao-${t.name}-4-reverso-inicio`);
        m.transitions.push({ name: t.name, range: t.range, captured: [+(a + 0.002).toFixed(3), +((a + b) / 2).toFixed(3), +(b - 0.002).toFixed(3)] });
      }
      await ctx.close();
    } catch (e) {
      fail(`${v.id}/transitions`, e);
    }

  if (PARTS.includes('states'))
    try {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      const st = (m.states = {});
      // 1. seleção por link direto: ficha aberta com o ID pedido
      {
        const page = await ctx.newPage();
        watch(page, `${v.id}/states-select`);
        await page.goto(`${BASE}${v.path}?qa&q=${Q}&${v.param}=${v.other}`);
        await ready(page);
        const sheet = page.getByTestId('lot-sheet');
        await sheet.waitFor();
        await page.waitForTimeout(1500);
        await jpg(page, dir, 'estado-1-selecao-ficha');
        st.selection = { requested: v.other, sheet: await sheet.getAttribute('data-lot'), focusLot: (await page.evaluate(() => window.__TERRENOS_QA__.info())).focusLot };
        await page.close();
      }
      const page = await ctx.newPage();
      watch(page, `${v.id}/states`);
      await page.goto(`${BASE}${v.path}?qa&q=${Q}`);
      await ready(page);
      // 2. troca de cenário e 3. construção revelada, na cena em que a construção termina
      const build = J.scenes.find((s) => s.range[0] <= J.construction[1] && s.range[1] >= J.construction[1]);
      await go(page, J.construction[1] + 0.01, 1500);
      const scene = page.locator(`section[data-scene="${build.id}"]`);
      const radios = scene.getByRole('radio');
      const n = await radios.count();
      if (n > 1) {
        const first = await radios.nth(0).getAttribute('value');
        const second = await radios.nth(1).getAttribute('value');
        await radios.nth(1).check();
        await page.waitForFunction((s) => window.__TERRENOS_QA__.info().house === s, second, { timeout: 30_000 });
        await page.waitForTimeout(2500);
        await jpg(page, dir, 'estado-2-troca-de-cenario');
        st.scenarioSwitch = { from: first, to: second, url: page.url().replace(BASE, '') };
        await radios.nth(0).check();
        await page.waitForFunction((s) => window.__TERRENOS_QA__.info().house === s, first, { timeout: 30_000 });
        await page.waitForTimeout(2500);
      } else st.scenarioSwitch = { skipped: `${n} cenário(s) compatível(is) com o terreno em foco` };
      await jpg(page, dir, 'estado-3-construcao-revelada');
      // 4–5. explorar e voltar ao mesmo ponto da rolagem
      await go(page, v.explore, 1200);
      const y0 = await page.evaluate(() => scrollY);
      await page.evaluate(() => window.__TERRENOS_QA__.runtime.enterExplore());
      await journeyIs(page, 'explore');
      await settled(page, 1200);
      await jpg(page, dir, 'estado-4-explorar');
      await page.keyboard.press('Escape');
      await journeyIs(page, 'cinematic');
      await settled(page, 1200);
      st.exploreReturnScrollDeltaPx = Math.abs((await page.evaluate(() => scrollY)) - y0);
      await jpg(page, dir, 'estado-5-voltou-do-explorar');
      // 6. tour pelos ambientes
      await go(page, v.tour, 1200);
      await page.evaluate(() => window.__TERRENOS_QA__.runtime.enterTour());
      await journeyIs(page, 'tour');
      for (let i = 0; i < 4; i++) {
        if (i) await page.evaluate((i) => window.__TERRENOS_QA__.runtime.tourGo(i), i);
        await settled(page, 1500);
        await jpg(page, dir, `estado-6-tour-${i + 1}`);
      }
      await page.keyboard.press('Escape');
      await journeyIs(page, 'cinematic');
      // 7–8. atendimento com contexto; demo nunca diz enviado
      await go(page, 0.985, 1500);
      await jpg(page, dir, 'estado-7-atendimento');
      const form = page.locator('section[data-scene="conversation"]');
      await form.getByLabel('Como podemos chamar você?').fill('Pessoa Teste');
      await form.getByLabel('E-mail ou telefone com DDD').fill('teste@exemplo.com');
      await form.getByRole('button', { name: 'Preparar interesse' }).click();
      const done = form.getByTestId('inquiry-done');
      await done.waitFor();
      await done.scrollIntoViewIfNeeded();
      await page.waitForTimeout(800);
      await jpg(page, dir, 'estado-8-atendimento-preparado-nada-enviado');
      st.inquiry = { status: (await done.innerText()).split('\n')[0], summary: await form.getByRole('textbox', { name: 'Resumo do interesse' }).inputValue() };
      await ctx.close();
    } catch (e) {
      fail(`${v.id}/states`, e);
    }

  if (PARTS.includes('fallback'))
    for (const [name, opt] of [
      ['desktop', { viewport: { width: 1440, height: 900 } }],
      ['celular', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
    ])
      try {
        const ctx = await browser.newContext(opt);
        const page = await ctx.newPage();
        watch(page, `${v.id}/fallback-${name}`);
        await page.goto(`${BASE}${v.path}?nowebgl`);
        await page.waitForSelector('.stage[data-spatial="unsupported"]');
        await page.waitForTimeout(900);
        await jpg(page, dir, `sem-webgl-${name}-1-abertura`);
        // no condomínio o mapa 2D fica no masterplan; nos terrenos livres, na cena de escolha
        const map = page.locator(`section[data-scene="${v.id === 'condominium' ? 'masterplan' : J.chooseScene}"]`).getByTestId('map2d');
        await map.scrollIntoViewIfNeeded();
        await page.waitForTimeout(600);
        await jpg(page, dir, `sem-webgl-${name}-2-mapa`);
        await map.locator(`a[data-lot="${v.other}"]`).click();
        const sheet = page.getByTestId('lot-sheet');
        await sheet.waitFor();
        await page.waitForTimeout(700);
        await jpg(page, dir, `sem-webgl-${name}-3-ficha`);
        (m.fallback ??= {})[name] = { sheet: await sheet.getAttribute('data-lot'), overflowX: await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) };
        await ctx.close();
      } catch (e) {
        fail(`${v.id}/fallback-${name}`, e);
      }

  if (PARTS.includes('cycles'))
    try {
      // três ciclos de ida e volta sem ?q (adaptativo): procura acúmulo de geometria/textura/programa/heap
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      watch(page, `${v.id}/cycles`);
      await page.goto(`${BASE}${v.path}?qa`);
      await ready(page);
      const snap = () =>
        page.evaluate(() => {
          const i = window.__TERRENOS_QA__.info();
          const mem = performance.memory;
          return { quality: i.quality, dpr: i.dpr, geometries: i.geometries, textures: i.textures, programs: i.programs, heapMB: mem ? +(mem.usedJSHeapSize / 2 ** 20).toFixed(1) : null };
        });
      const samples = [{ cycle: 0, ...(await snap()) }];
      const pts = [...J.scenes.map(scenePoint), 0.6, 0.3, 0];
      for (let c = 1; c <= 3; c++) {
        for (const p of pts) await go(page, p, 200);
        await page.evaluate(() => window.gc?.());
        await page.waitForTimeout(1000);
        samples.push({ cycle: c, ...(await snap()) });
      }
      m.cycles = samples;
      await ctx.close();
    } catch (e) {
      fail(`${v.id}/cycles`, e);
    }

  if (PARTS.includes('bundle'))
    try {
      const html = await (await fetch(`${BASE}${v.path}`)).text();
      const srcs = [...new Set([...html.matchAll(/<script[^>]+src="(\/_next\/static\/[^"]+\.js)"/g)].map((x) => x[1]))];
      let gz = 0;
      for (const s of srcs) gz += gzipSync(await readFile(path.join('.next', s.replace('/_next/', '')))).length;
      m.initialJs = { scripts: srcs.length, gzipBytes: gz, htmlBytes: html.length };
    } catch (e) {
      fail(`${v.id}/bundle`, e);
    }

  if (PARTS.includes('video'))
    try {
      const vdir = path.join(ROOT, '_video_tmp', v.id);
      await rm(vdir, { recursive: true, force: true });
      await mkdir(vdir, { recursive: true });
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: vdir, size: { width: 1280, height: 720 } } });
      const page = await ctx.newPage();
      const recStart = Date.now();
      watch(page, `${v.id}/video`);
      await page.goto(`${BASE}${v.path}?qa&q=${Q}`);
      await ready(page);
      await page.waitForTimeout(1500);
      // a gravação começa com a página: o vídeo final corta a montagem do 3D (fica registrada em readyMs)
      const trimS = Math.max(0, (Date.now() - recStart) / 1000 - 1);
      // rolagem real (wheel) do topo ao fim e de volta, em passos regulares: o diretor amortece a câmera
      const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      const steps = 110;
      await page.mouse.move(640, 360);
      for (const dirn of [1, -1]) {
        for (let i = 0; i < steps; i++) {
          await page.mouse.wheel(0, (dirn * H) / steps);
          await page.waitForTimeout(240);
        }
        await page.waitForTimeout(2500);
      }
      const endProgress = await page.evaluate(() => window.__TERRENOS_QA__.info().progress);
      await ctx.close();
      const raw = (await readdir(vdir)).find((f) => f.endsWith('.webm'));
      const out = path.join(dir, 'percurso-ida-e-volta.mp4');
      // SwiftShader desenha devagar e cada passo de rolagem leva ~1 s: o vídeo sai em velocidade 2× (declarado no relatório)
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', trimS.toFixed(2), '-i', path.join(vdir, raw), '-vf', 'setpts=0.5*PTS,scale=960:-2', '-r', '25', '-c:v', 'libx264', '-preset', 'slow', '-crf', '31', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out]);
      const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).toString().trim();
      // folha de quadros: 24 quadros espalhados pelo vídeo inteiro (ida na metade de cima, volta na de baixo)
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', `fps=24/${dur.toFixed(2)},scale=320:-2,tile=6x4`, '-frames:v', '1', '-q:v', '4', path.join(dir, 'percurso-quadros.jpg')]);
      m.video = { file: 'percurso-ida-e-volta.mp4', bytes: (await stat(out)).size, seconds: +dur.toFixed(1), speed: '2×', trimmedLoadS: +trimS.toFixed(1), endProgress, method: `wheel real em ${steps} passos por sentido, 240 ms entre passos` };
      await rm(vdir, { recursive: true, force: true });
    } catch (e) {
      fail(`${v.id}/video`, e);
    }
  // grava a cada vertente: uma interrupção não perde o que já foi medido
  await writeFile(path.join(ROOT, 'metrics.json'), JSON.stringify({ ...metrics, console: consoleLog, errors, inProgress: true }, null, 2));
}
await rm(path.join(ROOT, '_video_tmp'), { recursive: true, force: true });

for (const [k, val] of Object.entries(previous?.verticals ?? {})) if (!(k in metrics.verticals)) metrics.verticals[k] = val;
metrics.console = consoleLog;
metrics.errors = errors;
if (previous && (process.env.ONLY || process.env.PARTS)) {
  const keep = (previous.console ?? []).filter((c) => !V.some((v) => c.label.startsWith(`${v.id}/`)));
  metrics.console = [...keep, ...consoleLog];
  metrics.errors = [...(previous.errors ?? []).filter((e) => !V.some((v) => e.label.startsWith(`${v.id}/`))), ...errors];
  metrics.partialRecapture = [...(previous.partialRecapture ?? []), { only: process.env.ONLY ?? 'todas', parts: PARTS, at: metrics.capturedAt }];
  metrics.capturedAt = previous.capturedAt;
}
await writeFile(path.join(ROOT, 'metrics.json'), JSON.stringify(metrics, null, 2));
await browser.close();
console.log(JSON.stringify({ out: ROOT, console: consoleLog.length, errors }, null, 2));
if (errors.length) process.exitCode = 1;
