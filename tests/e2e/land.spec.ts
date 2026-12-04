import { expect, test, type Page } from '@playwright/test';
import { sceneIds, sceneTextBottoms, scrollToProgress, scrollToSceneMid, stageOf, trackErrors, waitSpatial } from './helpers';

// Jornadas dos terrenos livres (natureza, industrial, grandes áreas): mesmo contrato do
// condomínio — um ID por terreno em 3D, mapa 2D, lista, ficha e atendimento — sem quadra/lote.
// Todas estão na landing contínua, abaixo do condomínio: cada caso abre a página na altura da vertente (#slug).

type Info = { owner: string; calls: number; vertical: string; focusLot: string; scene: string; house: string | null; construction: number; progress: number };
const info = (page: Page) => page.evaluate(() => (window.__TERRENOS_QA__ as { info: () => Info }).info());

const CASES = [
  {
    root: 'natureza',
    vertical: 'nature',
    h1: 'Antes do terreno',
    noun: 'Terreno',
    other: 'sr1-t2',
    otherTitle: 'Terreno T2 · Clareira',
    choose: 0.41,
    implant: 0.7,
    tour: 0.84,
    tourName: 'Fazer o tour da casa',
    slug: 'serra-01',
    segment: 'terrenos',
    chooseScene: 'plots',
  },
  {
    root: 'industrial',
    vertical: 'industrial',
    h1: 'Uma área se lê',
    noun: 'Área',
    other: 'pl1-a4',
    otherTitle: 'Área A4 · Fundos',
    choose: 0.43,
    implant: 0.62,
    tour: 0.84,
    tourName: 'Fazer o tour da instalação',
    slug: 'polo-01',
    segment: 'areas',
    chooseScene: 'perimeter',
  },
  {
    root: 'grandes-areas',
    vertical: 'estates',
    h1: 'Uma propriedade',
    noun: 'Propriedade',
    other: 'fz1-p2',
    otherTitle: 'Propriedade P2 · Capão Grande',
    choose: 0.2,
    implant: 0.64,
    tour: 0.75,
    tourName: 'Fazer o tour da sede',
    slug: 'fazenda-01',
    segment: 'propriedades',
    chooseScene: 'limits',
  },
] as const;

for (const c of CASES) {
  test.describe(`jornada ${c.vertical}`, () => {
    test('carrega o mundo da vertente, sem quadra/lote e sem erros', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto(`/?qa#${c.root}`);
      await expect(page.locator(`#${c.root} .display-lead`)).toContainText(c.h1);
      expect(await waitSpatial(page, c.vertical)).toBe('ready');
      const i = await info(page);
      expect(i.vertical).toBe(c.vertical);
      expect(i.owner).toBe('director');
      expect(i.calls).toBeGreaterThan(0);
      await expect(page.locator(`#${c.root}`)).toHaveAttribute('data-vertical', c.vertical);
      await expect(page.locator(`#${c.root}`).getByText(/Em estudo/)).toHaveCount(0);
      await expect(page.locator(`#${c.root}`).getByText(/Quadra [A-Z]/)).toHaveCount(0);
      expect(errors).toEqual([]);
    });

    test('troca de terreno pelos chips: mesmo ID no 3D, na URL e no destaque', async ({ page }) => {
      await page.goto(`/?qa#${c.root}`);
      expect(await waitSpatial(page, c.vertical)).toBe('ready');
      await scrollToProgress(page, c.choose, c.root);
      const picker = page.locator(`#${c.root}`).getByRole('group', { name: new RegExp(`Escolher ${c.noun.toLowerCase()}`) });
      await expect(picker).toBeVisible();
      await picker.locator(`[data-lot="${c.other}"]`).click();
      await expect(picker.locator(`[data-lot="${c.other}"]`)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator(`#${c.root}`).getByTestId('featured-lot').first()).toHaveAttribute('data-lot', c.other);
      await expect.poll(async () => (await info(page)).focusLot).toBe(c.other);
      await expect(page).toHaveURL(new RegExp(`terreno=${c.other}`));
      // a etiqueta no 3D abre a ficha do mesmo ID
      const tag = page.locator(`.poi-parcel[data-lot="${c.other}"] .parcel-tag`);
      await expect(page.locator(`.poi-parcel[data-lot="${c.other}"]`)).toHaveAttribute('data-visible', 'true', { timeout: 20_000 });
      await tag.click({ force: true });
      const sheet = page.getByTestId('lot-sheet');
      await expect(sheet).toHaveAttribute('data-lot', c.other);
      await expect(sheet.getByRole('heading', { level: 2 })).toHaveText(c.otherTitle);
      await expect(sheet).not.toContainText('Quadra');
    });

    test('cenário e construção: trocar e mostrar/remover sem mudar o terreno', async ({ page }) => {
      await page.goto(`/?qa#${c.root}`);
      expect(await waitSpatial(page, c.vertical)).toBe('ready');
      await scrollToProgress(page, c.implant, c.root);
      const scene = page.locator('section[data-scene="implant"].is-active');
      await expect(scene).toBeVisible();
      const focus = (await info(page)).focusLot;
      const radios = scene.getByRole('radio');
      expect(await radios.count()).toBeGreaterThan(1);
      const second = await radios.nth(1).getAttribute('value');
      await radios.nth(1).check();
      await expect(page).toHaveURL(new RegExp(`cenario=${second}`));
      await expect.poll(async () => (await info(page)).house, { timeout: 30_000 }).toBe(second);
      const growth = async () => (await info(page)).construction;
      await scene.getByRole('button', { name: 'Ver terreno vazio' }).click();
      await expect.poll(growth, { timeout: 30_000 }).toBe(0);
      await scene.getByRole('button', { name: 'Ver construção' }).click();
      await expect.poll(growth, { timeout: 30_000 }).toBe(1);
      expect((await info(page)).focusLot).toBe(focus);
    });

    test('explorar livremente e voltar restaura a jornada', async ({ page }) => {
      test.setTimeout(150_000);
      await page.goto(`/?qa#${c.root}`);
      expect(await waitSpatial(page, c.vertical)).toBe('ready');
      await scrollToProgress(page, c.choose, c.root);
      await page.waitForTimeout(800);
      const y0 = await page.evaluate(() => window.scrollY);
      await page.locator('section.is-active').getByRole('button', { name: 'Explorar livremente' }).click();
      await expect(page.getByTestId('explore-bar')).toBeVisible();
      // a transição de 1,25 s precisa de pelo menos 21 quadros (dt limitado a 0,06 s); em SwiftShader cada quadro leva até ~1 s
      await expect(stageOf(page, c.vertical)).toHaveAttribute('data-journey', 'explore', { timeout: 45_000 });
      await page.keyboard.press('Escape');
      await expect(stageOf(page, c.vertical)).toHaveAttribute('data-journey', 'cinematic', { timeout: 45_000 });
      expect(Math.abs((await page.evaluate(() => window.scrollY)) - y0)).toBeLessThan(4);
    });

    test('tour da construção: percorre, sai e volta ao mesmo ponto', async ({ page }) => {
      await page.goto(`/?qa#${c.root}`);
      expect(await waitSpatial(page, c.vertical)).toBe('ready');
      await scrollToProgress(page, c.tour, c.root);
      const btn = page.locator('section.is-active').getByRole('button', { name: c.tourName });
      await expect(btn).toBeVisible();
      const y0 = await page.evaluate(() => window.scrollY);
      await btn.click();
      await expect(stageOf(page, c.vertical)).toHaveAttribute('data-journey', 'tour', { timeout: 30_000 });
      const bar = page.getByTestId('tour-bar');
      await expect(bar).toContainText('1/4');
      await bar.getByRole('button', { name: 'Próximo ambiente' }).click();
      await expect(bar).toContainText('2/4', { timeout: 30_000 });
      await page.keyboard.press('Escape');
      await expect(stageOf(page, c.vertical)).toHaveAttribute('data-journey', 'cinematic', { timeout: 30_000 });
      expect(Math.abs((await page.evaluate(() => window.scrollY)) - y0)).toBeLessThan(4);
    });

    test('atendimento: contexto completo, link de retomada e nada enviado', async ({ page }) => {
      await page.goto(`/?terreno=${c.other}#${c.root}`);
      const sheet = page.getByTestId('lot-sheet');
      await expect(sheet).toHaveAttribute('data-lot', c.other);
      await sheet.getByRole('button', { name: /Conversar sobre/ }).click();
      const dlg = page.getByTestId('inquiry-dialog');
      await expect(dlg).toBeVisible();
      const ctx = dlg.getByTestId('inquiry-context');
      await expect(ctx).toContainText(`ID ${c.other}`);
      await expect(ctx).toContainText('Não informada');
      await expect(ctx).not.toContainText('Quadra');
      const resume = await dlg.getByTestId('inquiry-resume').getAttribute('href');
      expect(resume).toContain(`/?terreno=${c.other}`);
      expect(resume).toContain(`#${c.root}`);
      await dlg.getByLabel('Como podemos chamar você?').fill('Pessoa Teste');
      await dlg.getByLabel('E-mail ou telefone com DDD').fill('teste@exemplo.com');
      await dlg.getByRole('button', { name: 'Preparar interesse' }).click();
      await expect(dlg.getByTestId('inquiry-done')).toContainText('Nada foi enviado');
      await expect(dlg.getByRole('textbox', { name: 'Resumo do interesse' })).toHaveValue(new RegExp(`ID ${c.other}`));
      await expect(dlg).not.toContainText(/reservad|disponível para compra|enviado com sucesso/i);
    });

    test('deep link inexistente avisa sem abrir ficha', async ({ page }) => {
      await page.goto(`/?terreno=nao-existe#${c.root}`);
      await expect(page.getByTestId('notice')).toContainText('não encontrad');
      await expect(page.getByTestId('lot-sheet')).toHaveCount(0);
    });

    test('sem WebGL: mapa 2D seleciona pelo mesmo ID', async ({ page }) => {
      await page.goto(`/?nowebgl#${c.root}`);
      await expect(stageOf(page, c.vertical)).toHaveAttribute('data-spatial', 'unsupported');
      // sem 3D o texto fica em fluxo normal (html.is-flat): o mapa está na cena de escolha
      await expect(page.locator('html')).toHaveClass(/is-flat/);
      const map = page.locator(`#${c.root} section[data-scene="${c.chooseScene}"]`).getByTestId('map2d');
      await map.scrollIntoViewIfNeeded();
      await expect(map).toBeVisible();
      await map.locator(`a[data-lot="${c.other}"]`).click();
      await expect(page.getByTestId('lot-sheet')).toHaveAttribute('data-lot', c.other);
    });

    test('páginas estáticas do estudo e da ficha, sem JavaScript', async ({ browser }) => {
      const ctx = await browser.newContext({ javaScriptEnabled: false });
      const page = await ctx.newPage();
      await page.goto(`/empreendimentos/${c.slug}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.locator(`a[data-lot="${c.other}"]`).first().click();
      await expect(page).toHaveURL(new RegExp(`/empreendimentos/${c.slug}/${c.segment}/${c.other}$`));
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(c.otherTitle);
      await expect(page.getByTestId('lot-status')).toContainText('Situação não informada');
      await expect(page.getByRole('link', { name: 'Ver no lugar (3D)' })).toHaveAttribute('href', `/?terreno=${c.other}#${c.root}`);
      // quadra/lote só no condomínio: o caminho com “lotes” não existe para esta vertente
      expect((await page.goto(`/empreendimentos/${c.slug}/lotes/${c.other}`))?.status()).toBe(404);
      await ctx.close();
    });
  });
}

// notebook com a barra do navegador: 1366×768 de tela vira ~1366×657 de janela; 1280×650 é o mais baixo suportado
test.describe('terrenos livres em notebook baixo', () => {
  for (const c of CASES)
    for (const [w, h] of [[1280, 650], [1366, 768]] as const)
      test(`texto de cada cena cabe acima do selo em ${c.vertical} (${w}×${h})`, async ({ browser }) => {
        test.setTimeout(150_000); // 7 cenas em WebGL por software
        const ctx = await browser.newContext({ viewport: { width: w, height: h } });
        const page = await ctx.newPage();
        await page.goto(`/?qa&q=low#${c.root}`);
        expect(await waitSpatial(page, c.vertical)).toBe('ready');
        for (const m of await sceneTextBottoms(page, c.root)) expect(m.bottom, `texto da cena ${m.id}`).toBeLessThanOrEqual(m.limit);
        await ctx.close();
      });
});

test.describe('terrenos livres no celular', () => {
  for (const c of CASES) {
    test(`texto de cada cena cabe acima do selo, sem rolagem horizontal, em ${c.vertical} (390×664) @mobile`, async ({ browser }) => {
      // com 3D a camada de texto é fixa: o que passar da tela fica inalcançável
      const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.goto(`/?qa#${c.root}`);
      expect(await waitSpatial(page, c.vertical)).toBe('ready');
      const scenes = await sceneIds(page, c.root);
      for (const id of scenes) {
        await scrollToSceneMid(page, id, c.root);
        const active = page.locator(`#${c.root} section[data-scene="${id}"].is-active`);
        await expect(active).toBeAttached();
        await page.waitForTimeout(1000);
        const m = await active.evaluate((el) => {
          const copy = el.querySelector('.copy')!;
          let bottom = 0;
          for (const c of copy.querySelectorAll('*')) {
            const b = c.getBoundingClientRect();
            if (b.height > 0 && getComputedStyle(c).display !== 'none') bottom = Math.max(bottom, b.bottom);
          }
          const flag = document.querySelector('.concept-flag')!.getBoundingClientRect();
          return { bottom: Math.round(bottom), limit: Math.round(Math.min(window.innerHeight, flag.top)), inner: window.innerWidth, scroll: document.documentElement.scrollWidth };
        });
        expect(m.inner, `viewport na cena ${id}`).toBe(390);
        expect(m.scroll - 390, `transbordo na cena ${id}`).toBeLessThanOrEqual(0);
        expect(m.bottom, `texto da cena ${id}`).toBeLessThanOrEqual(m.limit);
      }
      await ctx.close();
    });

    test(`sem WebGL no celular: mapa alcançável e toque seleciona em ${c.vertical} @mobile`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      await page.goto(`/?nowebgl#${c.root}`);
      await expect(page.locator('html')).toHaveClass(/is-flat/);
      const map = page.locator(`#${c.root} section[data-scene="${c.chooseScene}"]`).getByTestId('map2d');
      await map.scrollIntoViewIfNeeded();
      await expect(map).toBeInViewport();
      const m = await page.evaluate(() => ({ inner: window.innerWidth, scroll: document.documentElement.scrollWidth }));
      expect(m.scroll - m.inner).toBeLessThanOrEqual(0);
      await map.locator(`a[data-lot="${c.other}"]`).tap();
      await expect(page.getByTestId('lot-sheet')).toHaveAttribute('data-lot', c.other);
      await ctx.close();
    });
  }
});
