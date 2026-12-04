'use client';
// Ficha do lote (painel não modal). Mesma ficha para seleção vinda do 3D,
// do mapa, da lista ou de deep link. ESC fecha e o foco volta ao gatilho.
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { STATUS_LABEL, formatArea, formatAreaM2, formatDate, formatMeters, isSelectable, priceLabel } from '@/domain/lots';
import { MAX_COMPARE, toggleCompare, toggleFavorite } from '@/features/selection/store';
import { buildDoneProgress } from '@/features/journey/shots';
import { lotHref } from '@/domain/study';
import { CloseButton } from '@/components/ui/Dialog';
import { useExperience, useUi } from './context';
import { Swatch } from './Swatch';

export function LotSheet() {
  const { study, vertical, journey, title, resume, store, lotById, selectLot, goTo, openInquiry, announce } = useExperience();
  const n = vertical.nouns;
  const condo = vertical.id === 'condominium';
  const scenarioId = useUi((s) => s.scenarioId);
  const open = useUi((s) => s.detailOpen);
  const id = useUi((s) => s.selectedLotId);
  const favorites = useUi((s) => s.favorites);
  const compare = useUi((s) => s.compare);
  const spatial = useUi((s) => s.spatial);
  const headRef = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const [copied, setCopied] = useState(false);
  const lot = id ? lotById.get(id) ?? null : null;

  useEffect(() => {
    if (open) {
      const a = document.activeElement as HTMLElement | null;
      if (a && a !== document.body && !a.closest('.sheet')) trigger.current = a;
      requestAnimationFrame(() => headRef.current?.focus({ preventScroll: true }));
    } else if (trigger.current) {
      const t = trigger.current;
      trigger.current = null;
      if (document.contains(t) && t.offsetParent !== null) t.focus({ preventScroll: true });
    }
  }, [open, id]);

  const similar = useMemo(() => {
    if (!lot) return [];
    // condomínio: disponíveis com área parecida; terrenos livres (sem estoque): outros terrenos do estudo
    if (lot.status === 'available') return [];
    const pool = study.lots.filter((l) => isSelectable(l) && l.id !== lot.id && (condo ? l.status === 'available' : true));
    return pool.sort((a, b) => Math.abs((a.areaM2 ?? 0) - (lot.areaM2 ?? 0)) - Math.abs((b.areaM2 ?? 0) - (lot.areaM2 ?? 0))).slice(0, 3);
  }, [study, lot, condo]);

  if (!open || !lot) return null;
  const building = study.buildings.find((b) => b.lotId === lot.id) ?? null;
  const scenarios = study.scenarios.filter((s) => s.compatibleLotIds.includes(lot.id));
  const fav = favorites.includes(lot.id);
  const inCompare = compare.includes(lot.id);
  const compareFull = !inCompare && compare.length >= MAX_COMPARE;
  const href = lotHref(study, lot.id);

  const copyLink = async () => {
    const url = new URL(resume(lot.id, building ? null : scenarioId), window.location.origin);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      announce(`Link ${n.feminine ? 'da' : 'do'} ${n.one} copiado.`);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      announce('Não foi possível copiar o link.');
    }
  };

  return (
    <aside className="sheet" aria-labelledby="sheet-title" data-testid="lot-sheet" data-lot={lot.id}>
      <div className="sheet-head">
        <div>
          <p className="eyebrow" style={{ marginBottom: 6 }}>
            {study.development.shortTitle} · ficha {n.feminine ? 'da' : 'do'} {n.one}
          </p>
          <h2 id="sheet-title" ref={headRef} tabIndex={-1}>
            {title(lot)}
          </h2>
          <p style={{ margin: '10px 0 0' }}>
            <span className="status-pill">
              <Swatch status={lot.status} />
              {lot.status === 'unknown' && !condo ? 'Situação não informada' : STATUS_LABEL[lot.status]}
            </span>
          </p>
        </div>
        <CloseButton onClick={() => store.setState({ detailOpen: false })} label={`Fechar ficha ${n.feminine ? 'da' : 'do'} ${n.one}`} />
      </div>
      <div className="sheet-body">
        <dl className="facts-dl">
          <dt>Código</dt>
          <dd>{lot.code}</dd>
          <dt>Área</dt>
          <dd>
            {formatArea(lot.areaM2)}
            {lot.areaM2 != null && lot.areaM2 >= 10000 && <span className="note"> · {formatAreaM2(lot.areaM2)}</span>}
          </dd>
          {(condo || lot.frontageM != null) && (
            <>
              <dt>Frente</dt>
              <dd>{formatMeters(lot.frontageM)}</dd>
            </>
          )}
          {(condo || lot.depthM != null) && (
            <>
              <dt>Profundidade</dt>
              <dd>{formatMeters(lot.depthM)}</dd>
            </>
          )}
          <dt>ID</dt>
          <dd className="note">{lot.id}</dd>
          <dt>Valor</dt>
          <dd>{priceLabel(lot, study.development.concept)}</dd>
          <dt>Atualização</dt>
          <dd>{formatDate(lot.updatedAt)}</dd>
          {lot.statusNote && (
            <>
              <dt>Observação</dt>
              <dd>{lot.statusNote}</dd>
            </>
          )}
        </dl>

        <h3 style={{ fontSize: 15, margin: '22px 0 8px' }}>Construção possível</h3>
        {building ? (
          <p className="note">A {building.label} já aparece {n.feminine ? 'nesta' : 'neste'} {n.one} no cenário conceitual.</p>
        ) : (
          <>
            <p className="note" style={{ marginTop: 0 }}>
              {condo
                ? 'Três volumetrias conceituais cabem no envelope demonstrativo deste lote.'
                : `${scenarios.map((s) => s.title).join(', ').replace(/, ([^,]*)$/, ' ou $1')}: volumetria conceitual no ponto de implantação ilustrativo.`}
            </p>
            {spatial === 'ready' && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  store.setState({ detailOpen: false });
                  goTo(buildDoneProgress(journey));
                }}
              >
                Ver construção possível
              </button>
            )}
          </>
        )}

        {similar.length > 0 && (
          <>
            <h3 style={{ fontSize: 15, margin: '22px 0 8px' }}>{condo ? 'Disponíveis com área parecida' : `Outros ${n.many} do estudo`}</h3>
            <ul className="lot-list">
              {similar.map((l) => (
                <li key={l.id}>
                  <button type="button" className="lot-item" onClick={() => selectLot(l.id, { open: true })}>
                    <b>{l.code}</b>
                    <span>{formatArea(l.areaM2)}</span>
                    <span>{condo ? STATUS_LABEL[l.status] : l.label ?? ''}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        <p className="provenance">
          Fonte: {lot.provenance.source} · revisão {lot.provenance.revision} · {lot.provenance.verifiedAt ? `verificado em ${formatDate(lot.provenance.verifiedAt)}` : 'não verificado'}. {condo ? 'Situação e medidas fictícias.' : 'Geometria e medidas fictícias; sem estoque, preço ou disponibilidade.'}
        </p>
      </div>
      <div className="sheet-actions">
        <button type="button" className="btn btn-primary" onClick={() => openInquiry(lot.id)}>
          {condo ? (lot.status === 'available' ? 'Conversar sobre este lote' : 'Conversar sobre lotes como este') : `Conversar sobre ${n.this}`}
        </button>
        <div className="row">
          <button type="button" className="btn" aria-pressed={fav} onClick={() => store.setState({ favorites: toggleFavorite(favorites, lot.id) })}>
            {fav ? 'Favorito' : 'Favoritar'}
          </button>
          <button
            type="button"
            className="btn"
            aria-pressed={inCompare}
            aria-disabled={compareFull}
            onClick={() => {
              const r = toggleCompare(compare, lot.id);
              if (r.rejected) announce(`Comparação limitada a ${MAX_COMPARE} ${n.many}. Remova ${n.feminine ? 'uma' : 'um'} para adicionar ${n.feminine ? 'outra' : 'outro'}.`);
              else store.setState({ compare: r.list });
            }}
          >
            {inCompare ? 'Na comparação' : 'Comparar'}
          </button>
          <button type="button" className="btn btn-quiet" onClick={copyLink}>
            {copied ? 'Link copiado' : 'Copiar link'}
          </button>
        </div>
        {compareFull && (
          <p className="note" style={{ margin: 0 }}>
            Comparação cheia ({MAX_COMPARE} {n.many}).
          </p>
        )}
        <Link className="note" href={href}>
          Abrir ficha completa (página {n.feminine ? 'da' : 'do'} {n.one})
        </Link>
      </div>
    </aside>
  );
}
