import { expect, type Page } from '@playwright/test';

export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    // ruído conhecido do WebGL por software em headless (não é erro do produto)
    if (/GPU stall|GL Driver Message|swiftshader|WebGL: INVALID/i.test(t)) return;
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
