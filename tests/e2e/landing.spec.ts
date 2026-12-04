import { expect, test } from '@playwright/test';
import { stageOf, trackErrors, waitSpatial } from './helpers';

// Landing contínua: as quatro vertentes na mesma página, uma depois da outra, sem capítulo para
// escolher. Rolando, a paisagem seguinte entra por cima da anterior; nada leva a outra página.

const ORDER = [
  { root: 'condominio', vertical: 'condominium', first: 'territory', nav: 'Lotes' },
  { root: 'natureza', vertical: 'nature', first: 'landscape', nav: 'Terrenos' },
  { root: 'industrial', vertical: 'industrial', first: 'context', nav: 'Áreas' },
  { root: 'grandes-areas', vertical: 'estates', first: 'territory', nav: 'Propriedades' },
] as const;

test.describe('landing contínua', () => {
  test('as quatro vertentes em sequência na mesma página, sem portas nem links de capítulo', async ({ page }) => {
    await page.goto('/');
    const tops = await page.evaluate((ids) => ids.map((id) => document.getElementById(id)?.getBoundingClientRect().top ?? null), ORDER.map((o) => o.root));
    expect(tops.every((t) => t !== null)).toBe(true);
    for (let i = 1; i < tops.length; i++) expect(tops[i]!).toBeGreaterThan(tops[i - 1]!);
    await expect(page.getByText('Abrir a jornada')).toHaveCount(0);
    await expect(page.locator('main a[href^="/terrenos/"]')).toHaveCount(0);
    // um h1 na página; as vertentes seguintes abrem com h2
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    // ids únicos (âncoras das cenas levam o slug da vertente depois da primeira)
    const dup = await page.evaluate(() => {
      const seen = new Set<string>();
      const d: string[] = [];
      document.querySelectorAll('[id]').forEach((el) => (seen.has(el.id) ? d.push(el.id) : seen.add(el.id)));
      return d;
    });
    expect(dup).toEqual([]);
    // grupos de rádio (cenários) não se misturam entre vertentes
    const groups = await page.evaluate(() => {
      const by = new Map<string, Set<string>>();
      document.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach((r) => {
        const j = r.closest('.journey')?.id ?? '';
        by.set(r.name, (by.get(r.name) ?? new Set()).add(j));
      });
      return [...by.entries()].filter(([, js]) => js.size > 1).map(([n]) => n);
    });
    expect(groups).toEqual([]);
  });

  test('rolando, cada vertente entra por cima da anterior sem trocar de página, e volta', async ({ page }) => {
    test.setTimeout(240_000); // quatro mundos em WebGL por software
    const errors = trackErrors(page);
    await page.goto('/?qa&q=low');
    expect(await waitSpatial(page)).toBe('ready');
    for (let i = 0; i < ORDER.length - 1; i++) {
      const A = ORDER[i];
      const B = ORDER[i + 1];
      // fim da vertente A + meia tela: a seguinte já está pela metade por cima
      await page.evaluate((id) => {
        const r = document.getElementById(id)!.getBoundingClientRect();
        window.scrollTo({ top: r.bottom + window.scrollY - window.innerHeight * 0.4, behavior: 'instant' as ScrollBehavior });
      }, A.root);
      await expect(page.locator(`#${B.root} section[data-scene="${B.first}"]`)).toHaveClass(/is-active/);
      const op = await stageOf(page, B.vertical).evaluate((el) => parseFloat((el as HTMLElement).style.opacity));
      expect(op).toBeGreaterThan(0.4);
      expect(op).toBeLessThan(0.8);
      await expect(stageOf(page, A.vertical)).toBeVisible(); // a anterior continua por baixo (sem fundo vazio)
      await expect(page.getByRole('navigation', { name: 'Principal' })).toContainText(B.nav);
      expect(new URL(page.url()).pathname).toBe('/');
      expect(await waitSpatial(page, B.vertical)).toBe('ready');
    }
    // o último palco cobre os anteriores, que deixam de desenhar
    await expect(stageOf(page, 'condominium')).toBeHidden();
    // volta ao topo: o condomínio é a vertente da tela de novo
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }));
    await expect(page.locator('#condominio section[data-scene="territory"]')).toHaveClass(/is-active/);
    await expect(page.getByRole('navigation', { name: 'Principal' })).toContainText('Lotes');
    expect(await waitSpatial(page)).toBe('ready');
    expect(errors).toEqual([]);
  });

  test('sem WebGL: as quatro vertentes rolam em fluxo normal até o rodapé', async ({ page }) => {
    await page.goto('/?nowebgl');
    for (const o of ORDER) await expect(page.locator(`#${o.root}`)).toHaveClass(/is-flat/);
    await page.locator('.site-footer').scrollIntoViewIfNeeded();
    await expect(page.locator('.site-footer')).toBeInViewport();
    await expect(page.locator('#conversar-t')).toBeAttached();
  });
});
