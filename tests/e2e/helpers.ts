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
/**
 * Rola até 45% da faixa de progresso da cena com o mesmo mapeamento do app
 * (topo da jornada + p × (altura − janela)). A faixa sai da altura alocada de cada seção (vh no estilo).
 * Rolar para 45% da seção no DOM não serve: a seção tem altura faixa × vh, mas o progresso divide por
 * (altura − janela), e nas cenas finais o ponto cai na cena seguinte, conforme a altura da janela.
 */
export async function scrollToSceneMid(page: Page, id: string) {
  await page.evaluate((id) => {
    const secs = [...document.querySelectorAll<HTMLElement>('section[data-scene]')];
    const vh = (el: HTMLElement) => parseFloat(el.style.height || el.style.minHeight);
    const total = secs.reduce((a, el) => a + vh(el), 0);
    const i = secs.findIndex((el) => el.dataset.scene === id);
    const before = secs.slice(0, i).reduce((a, el) => a + vh(el), 0);
    const p = (before + vh(secs[i]) * 0.45) / total;
    const j = document.getElementById('conteudo')!.getBoundingClientRect();
    window.scrollTo({ top: j.top + window.scrollY + p * (j.height - window.innerHeight), behavior: 'instant' as ScrollBehavior });
  }, id);
}

export async function sceneTextBottoms(page: Page) {
  const scenes = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('section[data-scene]')].map((el) => el.dataset.scene!).filter((id) => id !== 'conversation'),
  );
  const out: { id: string; bottom: number; limit: number }[] = [];
  for (const id of scenes) {
    await scrollToSceneMid(page, id);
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
