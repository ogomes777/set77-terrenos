'use client';
// Interesse com contexto. Demo: nada é enviado — resultado "preparado
// localmente" com resumo copiável. Interesse NÃO é reserva.
import { useId, useMemo, useRef, useState } from 'react';
import { SITE } from '@/config/site';
import { STATUS_LABEL, formatArea } from '@/domain/lots';
import type { InquiryResult } from '@/domain/types';
import { nounsFor, parcelTitle, verticalById } from '@/domain/verticals';
import {
  buildInput,
  buildSummary,
  newIdempotencyKey,
  submitInquiry,
  validateInquiry,
  whatsappLink,
  type InquiryContext,
  type InquiryErrors,
} from '@/features/inquiry/service';

type Phase = 'idle' | 'submitting' | 'done' | 'error';

export function InquiryForm({ ctx, heading = 'Conversar com contexto', headingLevel = 2, autoFocus = false }: { ctx: InquiryContext; heading?: string; headingLevel?: 2 | 3; autoFocus?: boolean }) {
  const uid = useId();
  const [form, setForm] = useState({ name: '', replyTo: '', message: '' });
  const [errors, setErrors] = useState<InquiryErrors>({});
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState<InquiryResult | null>(null);
  const [copied, setCopied] = useState(false);
  const keyRef = useRef<string>('');
  const refs = { name: useRef<HTMLInputElement>(null), replyTo: useRef<HTMLInputElement>(null), message: useRef<HTMLTextAreaElement>(null) };
  const summary = useMemo(() => buildSummary(ctx, { message: form.message }), [ctx, form.message]);
  const H = headingLevel === 2 ? 'h2' : 'h3';

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phase === 'submitting') return; // duplo clique não gera duas solicitações
    const errs = validateInquiry(form);
    setErrors(errs);
    const first = (['name', 'replyTo', 'message'] as const).find((k) => errs[k]);
    if (first) {
      refs[first].current?.focus();
      return;
    }
    if (!keyRef.current) keyRef.current = newIdempotencyKey();
    setPhase('submitting');
    try {
      const r = await submitInquiry(buildInput(ctx, form, keyRef.current), ctx);
      setResult(r);
      setPhase('done');
    } catch {
      setPhase('error');
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
    keyRef.current = ''; // conteúdo mudou: nova chave de idempotência
  };

  if (phase === 'done' && result) {
    const wa = whatsappLink(result.mode === 'demo' ? result.summary : summary);
    return (
      <div className="inquiry-done" role="status" aria-live="polite" data-testid="inquiry-done">
        <p className="eyebrow">Modo demonstração</p>
        <H className="display" style={{ fontSize: 'clamp(30px,3vw,42px)' }}>
          Preparado localmente.
        </H>
        <p>
          <strong>Nada foi enviado.</strong> Este é um estudo conceitual e o canal comercial ainda não está configurado. O resumo abaixo é o que seguiria para o atendimento.
        </p>
        <label className="field">
          <span>Resumo do interesse</span>
          <textarea readOnly value={result.mode === 'demo' ? result.summary : summary} rows={6} />
        </label>
        <div className="row" style={{ marginTop: 12 }}>
          <button type="button" className="btn btn-primary" onClick={() => copy(result.mode === 'demo' ? result.summary : summary)}>
            {copied ? 'Resumo copiado' : 'Copiar resumo'}
          </button>
          {wa ? (
            <a className="btn" href={wa} target="_blank" rel="noopener noreferrer">
              Abrir conversa preparada no WhatsApp
            </a>
          ) : (
            <button type="button" className="btn" disabled aria-describedby={`${uid}-wa`}>
              WhatsApp
            </button>
          )}
          <button
            type="button"
            className="btn btn-quiet"
            onClick={() => {
              setPhase('idle');
              setResult(null);
            }}
          >
            Editar
          </button>
        </div>
        {!wa && (
          <p className="note" id={`${uid}-wa`}>
            Número comercial ainda não configurado — nenhum telefone de outro projeto é reaproveitado.
          </p>
        )}
        <p className="note">Registrar interesse não reserva {nounsFor(ctx.vertical).the}. Disponibilidade e condições só são confirmadas pelo atendimento.</p>
      </div>
    );
  }

  return (
    <form className="inquiry" onSubmit={onSubmit} noValidate aria-labelledby={`${uid}-h`} data-testid="inquiry-form">
      <H id={`${uid}-h`} className="display" style={{ fontSize: 'clamp(30px,3vw,42px)' }}>
        {heading}
      </H>
      <ContextSummary ctx={ctx} />
      <div style={{ display: 'grid', gap: 14, marginTop: 18 }}>
        <label className="field">
          <span>Como podemos chamar você?</span>
          <input
            ref={refs.name}
            name="name"
            autoComplete="name"
            autoFocus={autoFocus}
            value={form.name}
            onChange={set('name')}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? `${uid}-e-name` : undefined}
            maxLength={120}
          />
          {errors.name && (
            <span className="field-error" id={`${uid}-e-name`}>
              {errors.name}
            </span>
          )}
        </label>
        <label className="field">
          <span>E-mail ou telefone com DDD</span>
          <input
            ref={refs.replyTo}
            name="replyTo"
            autoComplete="email"
            inputMode="email"
            value={form.replyTo}
            onChange={set('replyTo')}
            aria-invalid={!!errors.replyTo}
            aria-describedby={errors.replyTo ? `${uid}-e-reply` : undefined}
            maxLength={160}
          />
          {errors.replyTo && (
            <span className="field-error" id={`${uid}-e-reply`}>
              {errors.replyTo}
            </span>
          )}
        </label>
        <label className="field">
          <span>
            Mensagem <span className="note">(opcional)</span>
          </span>
          <textarea
            ref={refs.message}
            name="message"
            value={form.message}
            onChange={set('message')}
            aria-invalid={!!errors.message}
            aria-describedby={errors.message ? `${uid}-e-msg` : undefined}
            maxLength={800}
          />
          {errors.message && (
            <span className="field-error" id={`${uid}-e-msg`}>
              {errors.message}
            </span>
          )}
        </label>
      </div>
      <p className="note" style={{ marginTop: 14 }}>
        Usamos esses dados apenas para responder a este interesse ({SITE.noticeVersion}). Em demonstração, nada sai deste navegador. Registrar interesse não reserva {nounsFor(ctx.vertical).the}.
      </p>
      {phase === 'error' && (
        <p className="field-error" role="alert">
          Não foi possível preparar o interesse agora. Seus dados continuam no formulário; tente de novo.
        </p>
      )}
      <div className="row" style={{ marginTop: 14 }}>
        <button type="submit" className="btn btn-primary" disabled={phase === 'submitting'} aria-busy={phase === 'submitting'}>
          {phase === 'submitting' ? 'Preparando…' : 'Preparar interesse'}
        </button>
      </div>
    </form>
  );
}

function ContextSummary({ ctx }: { ctx: InquiryContext }) {
  const noun = nounsFor(ctx.vertical).one;
  return (
    <dl className="facts-dl" style={{ marginTop: 14 }} data-testid="inquiry-context">
      <dt>Vertente</dt>
      <dd>{verticalById(ctx.vertical).title}</dd>
      {ctx.development && (
        <>
          <dt>Estudo</dt>
          <dd>{ctx.development.title}</dd>
        </>
      )}
      {ctx.lot && (
        <>
          <dt>{noun.charAt(0).toUpperCase() + noun.slice(1)}</dt>
          <dd>
            {parcelTitle(ctx.lot, ctx.vertical)}{' '}
            <span className="note">
              {parcelTitle(ctx.lot, ctx.vertical).includes(ctx.lot.code) ? '' : `· código ${ctx.lot.code} `}· ID {ctx.lot.id}
            </span>
          </dd>
          <dt>Área</dt>
          <dd>{formatArea(ctx.lot.areaM2)}</dd>
          <dt>Situação</dt>
          <dd>{ctx.lot.status === 'unknown' ? 'Não informada · estudo sem estoque' : `${STATUS_LABEL[ctx.lot.status]} (fictícia)`}</dd>
        </>
      )}
      {ctx.scenario && (
        <>
          <dt>Cenário</dt>
          <dd>{ctx.scenario.title} · conceitual</dd>
        </>
      )}
      <dt>Retomar</dt>
      <dd>
        <a href={ctx.link} data-testid="inquiry-resume">
          {ctx.link}
        </a>
      </dd>
    </dl>
  );
}
