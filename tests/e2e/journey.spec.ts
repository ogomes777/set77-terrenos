import { expect, test } from '@playwright/test';
import { scrollToProgress, trackErrors, waitSpatial } from './helpers';

test.describe('jornada principal', () => {
  test('carrega, monta o 3D e não registra erros', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/?qa');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('O próximo capítulo começa');
    expect(await waitSpatial(page)).toBe('ready');
    await expect(page.locator('.stage')).toHaveAttribute('data-journey', 'cinematic');
    // percorre ida e volta rapidamente
    for (const p of [0.3, 0.6, 1, 0.45, 0]) {
      await scrollToProgress(page, p);
      await page.waitForTimeout(250);
    }
    await page.waitForTimeout(1500);
    const info = await page.evaluate(() => (window.__TERRENOS_QA__ as { info: () => { progress: number; owner: string } }).info());
    expect(info.owner).toBe('director');
    expect(info.progress).toBeLessThan(0.02);
    expect(errors).toEqual([]);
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
    await expect(page.locator('#conversar h2')).toBeVisible();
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
    const v = await page.goto('/terrenos/natureza');
    expect(v?.status()).toBe(200);
    await expect(page.getByText('Em estudo · nenhuma área publicada')).toBeVisible();
  });
});

test.describe('responsivo', () => {
  for (const [w, h] of [[360, 800], [390, 844], [768, 1024], [1920, 1080]] as const) {
    test(`sem rolagem horizontal em ${w}×${h} @mobile`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      await page.goto('/?nowebgl');
      for (const p of [0, 0.3, 0.5, 0.7, 1]) {
        await scrollToProgress(page, p);
        await page.waitForTimeout(150);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(over, `progresso ${p}`).toBeLessThanOrEqual(0);
      }
      await ctx.close();
    });
  }

  test('toque seleciona lote pela lista no celular @mobile', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: /Lotes/ }).tap();
    await page.getByTestId('lot-browser').locator('[data-lot="e01-a03"]').tap();
    await expect(page.getByTestId('lot-sheet')).toHaveAttribute('data-lot', 'e01-a03');
  });
});
