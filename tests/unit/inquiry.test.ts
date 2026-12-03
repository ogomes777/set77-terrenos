import { describe, expect, it } from 'vitest';
import { DEMO_MASTERPLAN as plan } from '@/adapters/demo/repository';
import { buildInput, buildSummary, submitInquiry, validateInquiry, whatsappLink, type InquiryContext } from '@/features/inquiry/service';

const lot = plan.lots.find((l) => l.id === plan.development.featuredLotId)!;
const ctx: InquiryContext = { vertical: 'condominium', development: plan.development, lot, scenario: plan.scenarios[0], link: `/empreendimentos/estudo-01/lotes/${lot.id}` };

describe('interesse com contexto', () => {
  it('valida nome e retorno sem exigir mensagem', () => {
    expect(validateInquiry({ name: '', replyTo: '', message: '' })).toMatchObject({ name: expect.any(String), replyTo: expect.any(String) });
    expect(validateInquiry({ name: 'Ana', replyTo: 'ana@exemplo.com', message: '' })).toEqual({});
    expect(validateInquiry({ name: 'Ana', replyTo: '(11) 98888-7777', message: '' })).toEqual({});
    expect(validateInquiry({ name: 'Ana', replyTo: '123', message: '' }).replyTo).toBeTruthy();
    expect(validateInquiry({ name: 'Ana', replyTo: 'ana@exemplo.com', message: 'x'.repeat(601) }).message).toBeTruthy();
  });

  it('resumo leva lote, código, link e o aviso de estudo — sem preço nem disponibilidade prometida', () => {
    const s = buildSummary(ctx);
    expect(s).toContain(lot.code);
    expect(s).toContain(ctx.link);
    expect(s).toContain('Estudo conceitual');
    expect(s).toContain(plan.scenarios[0].title);
    expect(s).not.toMatch(/R\$|reserv/i);
  });

  it('demo prepara localmente e repetir com a mesma chave não duplica', async () => {
    const input = buildInput(ctx, { name: 'Ana', replyTo: 'ana@exemplo.com', message: 'Oi' }, 'k-1');
    const a = await submitInquiry(input, ctx);
    const b = await submitInquiry(input, ctx);
    expect(a).toMatchObject({ mode: 'demo', status: 'preparedLocally' });
    expect(b).toBe(a);
    expect(input.lotId).toBe(lot.id);
    expect(input.noticeVersion).toBeTruthy();
  });

  it('sem número comercial configurado, não há link de WhatsApp', () => {
    expect(whatsappLink('teste')).toBeNull();
  });
});
