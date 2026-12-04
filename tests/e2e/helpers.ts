import { expect, type Page } from '@playwright/test';

export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    // ruído conhecido do WebGL por software em headless (não é erro do produto)
    if (/GPU stall|GL Driver Message/i.test(t)) return;
    errors.push(t);
  });
  return errors;
}

export async function waitSpatial(page: Page) {
  await expect(page.locator('.stage')).toHaveAttribute('data-spatial', /ready|unsupported|error/, { timeout: 60_000 });
  return page.locator('.stage').getAttribute('data-spatial');
}

export async function scrollToProgress(page: Page, p: number) {
  await page.evaluate((p) => {
    const el = document.getElementById('conteudo')!;
    const r = el.getBoundingClientRect();
    window.scrollTo({ top: r.top + window.scrollY + p * (r.height - window.innerHeight), behavior: 'instant' as ScrollBehavior });
  }, p);
}

/**
 * Com 3D a camada de texto é fixa: o que passar da tela (ou do selo conceitual) fica inalcançável.
 * Percorre as cenas da jornada (menos a conversa, que rola em fluxo normal) e devolve onde o texto termina.
 */
export async function sceneTextBottoms(page: Page) {
  const scenes = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('section[data-scene]')].map((el) => el.dataset.scene!).filter((id) => id !== 'conversation'),
  );
  const out: { id: string; bottom: number; limit: number }[] = [];
  for (const id of scenes) {
    await page.locator(`section[data-scene="${id}"]`).evaluate((el) => {
      const r = el.getBoundingClientRect();
      window.scrollTo({ top: r.top + window.scrollY + r.height * 0.45, behavior: 'instant' as ScrollBehavior });
    });
    const active = page.locator(`section[data-scene="${id}"].is-active`);
    await expect(active).toBeAttached();
    await page.waitForTimeout(1300); // entrada (.reveal, 0,8 s + atraso) termina antes da medida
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
    out.push({ id, ...m });
  }
  return out;
}
