import { expect, test } from '@playwright/test';
import { sceneTextBottoms, scrollToProgress, trackErrors, waitSpatial } from './helpers';

test.describe('jornada principal', () => {
  test('carrega, monta o 3D e não registra erros', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/?qa');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('O próximo capítulo começa');
    expect(await waitSpatial(page)).toBe('ready');
    await expect(page.locator('.stage')).toHaveAttribute('data-journey', 'cinematic');
    const info = await page.evaluate(() => (window.__TERRENOS_QA__ as { info: () => { owner: string; calls: number } }).info());
    expect(info.owner).toBe('director');
    expect(info.calls).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('rolagem rápida com inversão: sem salto de pose, converge e não prende (caso 5)', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/?qa');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('O próximo capítulo começa');
    expect(await waitSpatial(page)).toBe('ready');
    await expect(page.locator('.stage')).toHaveAttribute('data-journey', 'cinematic');
    // amostra o progresso amortecido a cada quadro enquanto a rolagem salta e inverte
    await page.evaluate(() => {
      const qa = window.__TERRENOS_QA__ as { info: () => { progress: number } };
      const w = window as unknown as { __samples: number[]; __sampling: boolean };
      w.__samples = [];
      w.__sampling = true;
      const tick = () => {
        w.__samples.push(qa.info().progress);
        if (w.__sampling) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    for (const p of [0.3, 0.6, 1, 0.45, 0.8, 0]) {
      await scrollToProgress(page, p);
      await page.waitForTimeout(250);
    }
    const samples = await page.evaluate(() => {
      const w = window as unknown as { __samples: number[]; __sampling: boolean };
      w.__sampling = false;
      return w.__samples;
    });
    let maxStep = 0;
    for (let i = 1; i < samples.length; i++) maxStep = Math.max(maxStep, Math.abs(samples[i] - samples[i - 1]));
    expect(samples.length).toBeGreaterThan(3);
    expect(maxStep).toBeLessThan(0.05); // nenhum corte de pose entre quadros
    // converge para o topo (sem pin preso), mesmo com renderização por software lenta
    await expect.poll(async () => page.evaluate(() => (window.__TERRENOS_QA__ as { info: () => { progress: number } }).info().progress), { timeout: 60_000 }).toBeLessThan(0.01);
    const info = await page.evaluate(() => (window.__TERRENOS_QA__ as { info: () => { owner: string; calls: number } }).info());
    expect(info.owner).toBe('director');
    expect(info.calls).toBeGreaterThan(0); // houve desenho (não é tela vazia)
    await expect(page.locator('section[data-scene="territory"]')).toHaveClass(/is-active/);
    await expect(page.locator('html')).not.toHaveClass(/is-locked/);
    expect(errors).toEqual([]);
  });

  test('construção: mostrar e remover não muda lote, polígono nem situação (caso 6)', async ({ page }) => {
    await page.goto('/?qa');
    expect(await waitSpatial(page)).toBe('ready');
    const before = await page.evaluate(() => {
      const qa = window.__TERRENOS_QA__ as { store: { getState: () => { selectedLotId: string | null } } };
      return qa.store.getState().selectedLotId;
    });
    await scrollToProgress(page, 0.72);
    const scene = page.locator('section[data-scene="imagine"].is-active');
    await expect(scene).toBeVisible();
    const featured = await page.locator('section[data-scene="choose"] [data-testid="featured-lot"]').getAttribute('data-lot');
    await scene.getByRole('button', { name: 'Ver terreno vazio' }).click();
    await expect(scene.getByRole('button', { name: 'Ver terreno vazio' })).toHaveAttribute('aria-pressed', 'true');
    const growth = () => page.evaluate(() => (window.__TERRENOS_QA__ as { info: () => { construction: number } }).info().construction);
    await expect.poll(growth, { timeout: 30_000 }).toBe(0);
    await scene.getByRole('button', { name: 'Ver construção' }).click();
    await expect.poll(growth, { timeout: 30_000 }).toBe(1);
    // o mesmo lote continua em foco, com a mesma situação e a mesma geometria
    const after = await page.evaluate(() => {
      const qa = window.__TERRENOS_QA__ as { store: { getState: () => { selectedLotId: string | null } } };
      return qa.store.getState().selectedLotId;
    });
    expect(after).toBe(before);
    expect(await page.locator('section[data-scene="choose"] [data-testid="featured-lot"]').getAttribute('data-lot')).toBe(featured);
    await page.goto(`/empreendimentos/estudo-01/lotes/${featured}`);
    await expect(page.getByTestId('lot-status')).toContainText('Disponível');
  });

  test('tour da casa: percorre ambientes, sai e volta ao mesmo ponto da jornada (G3)', async ({ page }) => {
    await page.goto('/?qa');
    expect(await waitSpatial(page)).toBe('ready');
    await scrollToProgress(page, 0.86);
    const scene = page.locator('section[data-scene="enter"].is-active');
    await expect(scene).toBeVisible();
    const y0 = await page.evaluate(() => window.scrollY);
    await scene.getByRole('button', { name: 'Fazer o tour da casa' }).click();
    await expect(page.locator('.stage')).toHaveAttribute('data-journey', 'tour', { timeout: 30_000 });
    const owner = () => page.evaluate(() => (window.__TERRENOS_QA__ as { info: () => { owner: string } }).info().owner);
    expect(await owner()).toBe('tour');
    const bar = page.getByTestId('tour-bar');
    await expect(bar).toContainText('1/4');
    await bar.getByRole('button', { name: 'Próximo ambiente' }).click();
    await expect(bar).toContainText('2/4', { timeout: 30_000 });
    await page.keyboard.press('ArrowRight');
    await expect(bar).toContainText('3/4', { timeout: 30_000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.stage')).toHaveAttribute('data-journey', 'cinematic', { timeout: 30_000 });
    expect(await owner()).toBe('director');
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - y0)).toBeLessThan(4);
  });

  test('lista → ficha: mesmo ID na URL, na ficha e no mapa', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Lotes/ }).click();
    const browser = page.getByTestId('lot-browser');
    await expect(browser).toBeVisible();
    await browser.getByLabel('Buscar por código').fill('B-07');
    await browser.locator('[data-lot="e01-b07"]').click();
    const sheet = page.getByTestId('lot-sheet');
    await expect(sheet).toHaveAttribute('data-lot', 'e01-b07');
    await expect(sheet.getByRole('heading', { level: 2 })).toHaveText('Quadra B · Lote 07');
    await expect(page).toHaveURL(/lote=e01-b07/);
    await page.keyboard.press('Escape');
    await expect(sheet).toBeHidden();
  });

  test('filtros sem resultado mostram estado vazio e permitem limpar', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Lotes/ }).click();
    const browser = page.getByTestId('lot-browser');
    await browser.getByLabel('Buscar por código').fill('Z-99');
    await expect(browser.getByTestId('empty-state')).toBeVisible();
    await browser.getByTestId('empty-state').getByRole('button', { name: 'Limpar filtros' }).click();
    await expect(browser.locator('.lot-item').first()).toBeVisible();
  });

  test('deep links: válido abre a ficha; inexistente e retirado avisam', async ({ page }) => {
    await page.goto('/?lote=e01-d02#escolher');
    await expect(page.getByTestId('lot-sheet')).toHaveAttribute('data-lot', 'e01-d02');
    await page.goto('/?lote=nao-existe');
    await expect(page.getByTestId('notice')).toContainText('não encontrado');
    await page.goto('/?lote=e01-h12');
    await expect(page.getByTestId('notice')).toContainText('retirado');
    await expect(page.getByTestId('lot-sheet')).toHaveCount(0);
  });

  test('interesse: valida, prepara localmente e deixa claro que nada foi enviado', async ({ page }) => {
    await page.goto('/?lote=e01-d02');
    await page.getByTestId('lot-sheet').getByRole('button', { name: /Conversar sobre/ }).click();
    const dlg = page.getByTestId('inquiry-dialog');
    await expect(dlg).toBeVisible();
    await expect(dlg.getByTestId('inquiry-context')).toContainText('D-02');
    await dlg.getByRole('button', { name: 'Preparar interesse' }).click();
    await expect(dlg.locator('.field-error')).toHaveCount(2);
    await dlg.getByLabel('Como podemos chamar você?').fill('Pessoa Teste');
    await dlg.getByLabel('E-mail ou telefone com DDD').fill('teste@exemplo.com');
    await dlg.getByRole('button', { name: 'Preparar interesse' }).click();
    await expect(dlg.getByTestId('inquiry-done')).toContainText('Nada foi enviado');
    await expect(dlg.getByRole('textbox', { name: 'Resumo do interesse' })).toHaveValue(/D-02/);
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
  });

  test('explorar livremente e voltar restaura a jornada', async ({ page }) => {
    await page.goto('/?qa');
    expect(await waitSpatial(page)).toBe('ready');
    await page.locator('#masterplan').scrollIntoViewIfNeeded();
    await scrollToProgress(page, 0.47);
    await page.waitForTimeout(800);
    const y0 = await page.evaluate(() => window.scrollY);
    await page.locator('section[data-scene="masterplan"].is-active').getByRole('button', { name: 'Explorar livremente' }).click();
    await expect(page.getByTestId('explore-bar')).toBeVisible();
    await expect(page.locator('.stage')).toHaveAttribute('data-journey', 'explore', { timeout: 15_000 });
    // seleção pelo 3D: clica na projeção do lote e confere o mesmo ID na ficha
    const pt = await page.evaluate(() => (window.__TERRENOS_QA__ as { runtime: { projectLot: (id: string) => { x: number; y: number } } }).runtime.projectLot('e01-d02'));
    await page.mouse.click(pt.x, pt.y);
    await expect(page.getByTestId('lot-sheet')).toHaveAttribute('data-lot', 'e01-d02');
    await page.keyboard.press('Escape'); // fecha a ficha
    await page.keyboard.press('Escape'); // sai do explorar
    await expect(page.locator('.stage')).toHaveAttribute('data-journey', 'cinematic', { timeout: 15_000 });
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - y0)).toBeLessThan(4);
  });

  test('movimento reduzido é respeitado', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto('/?qa');
    await waitSpatial(page);
    const rm = await page.evaluate(() => (window.__TERRENOS_QA__ as { store: { getState: () => { reducedMotion: boolean } } }).store.getState().reducedMotion);
    expect(rm).toBe(true);
    await ctx.close();
  });
});

test.describe('sem WebGL e sem JavaScript', () => {
  test('sem WebGL: mapa 2D seleciona pelo mesmo ID', async ({ page }) => {
    await page.goto('/?nowebgl');
    await expect(page.locator('.stage')).toHaveAttribute('data-spatial', 'unsupported');
    await scrollToProgress(page, 0.46);
    const map = page.getByTestId('map2d');
    await expect(map).toBeVisible();
    await map.locator('a[data-lot="e01-c05"]').click();
    await expect(page.getByTestId('lot-sheet')).toHaveAttribute('data-lot', 'e01-c05');
  });

  test('sem JavaScript: conteúdo, mapa e ficha estática funcionam', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('#conversar-t')).toBeVisible();
    await page.goto('/empreendimentos/estudo-01');
    await page.locator('a[data-lot="e01-b07"]').first().click();
    await expect(page).toHaveURL(/lotes\/e01-b07/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Quadra B · Lote 07');
    await ctx.close();
  });

  test('páginas estáticas: retirado e inexistente', async ({ page }) => {
    await page.goto('/empreendimentos/estudo-01/lotes/e01-h12');
    await expect(page.getByTestId('lot-withdrawn')).toBeVisible();
    const r = await page.goto('/empreendimentos/estudo-01/lotes/nao-existe');
    expect(r?.status()).toBe(404);
    // as quatro vertentes têm jornada navegável (nenhuma “em estudo”)
    for (const slug of ['natureza', 'industrial', 'grandes-areas']) {
      const v = await page.goto(`/terrenos/${slug}`);
      expect(v?.status()).toBe(200);
      await expect(page.getByText(/Em estudo/)).toHaveCount(0);
    }
    await page.goto('/terrenos/condominio');
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe('responsivo', () => {
  for (const [w, h] of [[360, 800], [390, 844], [768, 1024], [1440, 900], [1920, 1080]] as const) {
    test(`sem rolagem horizontal em ${w}×${h} @mobile`, async ({ browser }) => {
      // emulação móvel abaixo de 900 px: no Chrome móvel um transbordo alarga a viewport de layout
      // (innerWidth > largura do aparelho) em vez de criar rolagem — os dois sinais são conferidos
      const mobile = w < 900;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
      const page = await ctx.newPage();
      await page.goto('/?nowebgl');
      for (const p of [0, 0.3, 0.5, 0.7, 1]) {
        await scrollToProgress(page, p);
        await page.waitForTimeout(150);
        const m = await page.evaluate(() => ({ inner: window.innerWidth, scroll: document.documentElement.scrollWidth }));
        expect(m.inner, `viewport de layout no progresso ${p}`).toBe(w);
        expect(m.scroll - w, `transbordo no progresso ${p}`).toBeLessThanOrEqual(0);
      }
      await ctx.close();
    });
  }

  for (const [w, h] of [[1280, 650], [1366, 768]] as const)
    test(`texto de cada cena cabe acima do selo em notebook baixo (${w}×${h})`, async ({ browser }) => {
      // notebook com a barra do navegador: 1366×768 de tela vira ~1366×657 de janela
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      await page.goto('/?qa&q=low');
      expect(await waitSpatial(page)).toBe('ready');
      for (const m of await sceneTextBottoms(page)) expect(m.bottom, `cena ${m.id}`).toBeLessThanOrEqual(m.limit);
      await ctx.close();
    });

  test('texto de cada cena cabe acima do selo em celular baixo (390×664) @mobile', async ({ browser }) => {
    // a camada de texto é fixa: o que passar da tela fica inalcançável
    const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto('/?qa');
    expect(await waitSpatial(page)).toBe('ready');
    const scenes = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('section[data-scene]')].map((el) => el.dataset.scene!).filter((id) => id !== 'conversation'),
    );
    for (const id of scenes) {
      await page.locator(`section[data-scene="${id}"]`).evaluate((el) => {
        const r = el.getBoundingClientRect();
        window.scrollTo({ top: r.top + window.scrollY + r.height * 0.45, behavior: 'instant' as ScrollBehavior });
      });
      const active = page.locator(`section[data-scene="${id}"].is-active`);
      await expect(active).toBeAttached();
      await page.waitForTimeout(1000); // entrada (.reveal) termina antes da medida
      const m = await active.evaluate((el) => {
        const copy = el.querySelector('.copy')!;
        let bottom = 0;
        for (const c of copy.querySelectorAll('*')) {
          const b = c.getBoundingClientRect();
          if (b.height > 0 && getComputedStyle(c).display !== 'none') bottom = Math.max(bottom, b.bottom);
        }
        const flag = document.querySelector('.concept-flag')!.getBoundingClientRect();
        return { bottom: Math.round(bottom), limit: Math.round(Math.min(window.innerHeight, flag.top)) };
      });
      expect(m.bottom, `cena ${id}`).toBeLessThanOrEqual(m.limit);
    }
    await ctx.close();
  });

  test('toque seleciona lote pela lista no celular @mobile', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Lotes/ }).tap();
    await page.getByTestId('lot-browser').locator('[data-lot="e01-a03"]').tap();
    await expect(page.getByTestId('lot-sheet')).toHaveAttribute('data-lot', 'e01-a03');
  });
});
