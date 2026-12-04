// InquiryService — valida e prepara interesse. No modo demo, NADA é enviado:
// o resultado é `preparedLocally` com resumo copiável. WhatsApp só abre
// mensagem preparada quando houver número configurado (nunca envia sozinho).
import { SITE, contactConfigured } from '@/config/site';
import type { ConstructionScenario, Development, InquiryInput, InquiryResult, Lot, Vertical } from '@/domain/types';
import { formatArea } from '@/domain/lots';
import { parcelTitle, verticalById } from '@/domain/verticals';

export type InquiryErrors = Partial<Record<'name' | 'replyTo' | 'message', string>>;

export interface InquiryContext {
  vertical: Vertical;
  development: Pick<Development, 'id' | 'title' | 'slug' | 'concept' | 'feminine'> | null;
  lot: Lot | null;
  scenario: ConstructionScenario | null;
  /** URL canônica do lote ou da vertente (sem dados pessoais). */
  link: string;
}

const MAX = { name: 80, replyTo: 120, message: 600 };

export function validateInquiry(v: { name: string; replyTo: string; message: string }): InquiryErrors {
  const e: InquiryErrors = {};
  const name = v.name.trim();
  const reply = v.replyTo.trim();
  if (name.length < 2) e.name = 'Informe como podemos chamar você.';
  else if (name.length > MAX.name) e.name = `Use até ${MAX.name} caracteres.`;
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(reply);
  const digits = reply.replace(/\D/g, '');
  const isPhone = /^[+()\d\s.-]+$/.test(reply) && digits.length >= 10 && digits.length <= 13;
  if (!reply) e.replyTo = 'Informe um e-mail ou telefone para retorno.';
  else if (reply.length > MAX.replyTo || (!isEmail && !isPhone)) e.replyTo = 'Use um e-mail válido ou telefone com DDD.';
  if (v.message.length > MAX.message) e.message = `Use até ${MAX.message} caracteres.`;
  return e;
}

/** “na Fazenda 01 — …” / “no Polo 01 — …”. */
export const inDev = (d: Pick<Development, 'title' | 'feminine'>) => `${d.feminine ? 'na' : 'no'} ${d.title}`;

/** Resumo proposto em comercial/CONVERSAO_E_METRICAS.md — sem preço ou disponibilidade não validados. */
export function buildSummary(ctx: InquiryContext, extra?: { message?: string }): string {
  const parts: string[] = [];
  if (ctx.lot && ctx.development) {
    parts.push(`Tenho interesse ${inDev(ctx.development)}, ${parcelTitle(ctx.lot, ctx.vertical)} (código ${ctx.lot.code}, ID ${ctx.lot.id}, ${formatArea(ctx.lot.areaM2)}), visto em ${ctx.link}.`);
  } else if (ctx.development) {
    parts.push(`Tenho interesse ${inDev(ctx.development)}, visto em ${ctx.link}.`);
  } else {
    parts.push(`Tenho interesse em terrenos da vertente ${verticalById(ctx.vertical).title}, visto em ${ctx.link}.`);
  }
  if (ctx.development) parts.push(`Vertente: ${verticalById(ctx.vertical).title}.`);
  parts.push('Gostaria de conhecer as condições e agendar uma apresentação.');
  if (ctx.scenario) parts.push(`Cenário explorado: ${ctx.scenario.title}, visualização conceitual.`);
  if (ctx.development?.concept) parts.push('(Estudo conceitual com dados fictícios.)');
  if (extra?.message?.trim()) parts.push(`Mensagem: ${extra.message.trim()}`);
  return parts.join(' ');
}

export function newIdempotencyKey(): string {
  const c = globalThis.crypto;
  if (c && 'randomUUID' in c) return c.randomUUID();
  return `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function buildInput(ctx: InquiryContext, form: { name: string; replyTo: string; message: string }, idempotencyKey: string): InquiryInput {
  return {
    vertical: ctx.vertical,
    developmentId: ctx.development?.id ?? null,
    lotId: ctx.lot?.id ?? null,
    scenarioId: ctx.scenario?.id ?? null,
    name: form.name.trim(),
    replyTo: form.replyTo.trim(),
    message: form.message.trim(),
    noticeVersion: SITE.noticeVersion,
    source: { channel: 'site' },
    idempotencyKey,
  };
}

/**
 * Demo: prepara localmente e devolve o resumo. Mesma chave idempotente →
 * mesmo resultado (retry não duplica). Modo live exige API (P2) e não existe.
 */
const prepared = new Map<string, InquiryResult>();
export async function submitInquiry(input: InquiryInput, ctx: InquiryContext): Promise<InquiryResult> {
  const cached = prepared.get(input.idempotencyKey);
  if (cached) return cached;
  if (SITE.dataMode !== 'demo') {
    throw new Error('Registro de interesse ainda não configurado (API P2).');
  }
  const result: InquiryResult = { mode: 'demo', status: 'preparedLocally', summary: buildSummary(ctx, { message: input.message }) };
  prepared.set(input.idempotencyKey, result);
  return result;
}

/** Link de WhatsApp com mensagem preparada — somente com número configurado. */
export function whatsappLink(summary: string): string | null {
  if (!contactConfigured() || !SITE.whatsappNumber) return null;
  return `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(summary)}`;
}
