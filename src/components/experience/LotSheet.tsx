'use client';
// Ficha do lote (painel não modal). Mesma ficha para seleção vinda do 3D,
// do mapa, da lista ou de deep link. ESC fecha e o foco volta ao gatilho.
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { STATUS_LABEL, formatArea, formatDate, formatMeters, isSelectable, lotTitle, priceLabel } from '@/domain/lots';
import { MAX_COMPARE, toggleCompare, toggleFavorite } from '@/features/selection/store';
import { CONSTRUCTION_RANGE } from '@/features/journey/shots';
import { CloseButton } from '@/components/ui/Dialog';
import { useExperience, useUi } from './context';
import { Swatch } from './Swatch';

export function LotSheet() {
  const { plan, store, lotById, selectLot, goTo, openInquiry, announce } = useExperience();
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
    if (!lot || lot.status === 'available') return [];
    return plan.lots
      .filter((l) => l.status === 'available' && isSelectable(l) && l.id !== lot.id)
      .sort((a, b) => Math.abs((a.areaM2 ?? 0) - (lot.areaM2 ?? 0)) - Math.abs((b.areaM2 ?? 0) - (lot.areaM2 ?? 0)))
      .slice(0, 3);
  }, [plan, lot]);

  if (!open || !lot) return null;
  const building = plan.buildings.find((b) => b.lotId === lot.id) ?? null;
  const fav = favorites.includes(lot.id);
  const inCompare = compare.includes(lot.id);
  const compareFull = !inCompare && compare.length >= MAX_COMPARE;
  const href = `/empreendimentos/${plan.development.slug}/lotes/${lot.id}`;

  const copyLink = async () => {
    const url = new URL(window.location.href);
    url.search = `?lote=${lot.id}`;
    url.hash = 'escolher';
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      announce('Link do lote copiado.');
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
            {plan.development.shortTitle} · ficha do lote
          </p>
          <h2 id="sheet-title" ref={headRef} tabIndex={-1}>
            {lotTitle(lot)}
          </h2>
          <p style={{ margin: '10px 0 0' }}>
            <span className="status-pill">
              <Swatch status={lot.status} />
              {STATUS_LABEL[lot.status]}
            </span>
          </p>
        </div>
        <CloseButton onClick={() => store.setState({ detailOpen: false })} label="Fechar ficha do lote" />
      </div>
      <div className="sheet-body">
        <dl className="facts-dl">
          <dt>Código</dt>
          <dd>{lot.code}</dd>
          <dt>Área</dt>
          <dd>{formatArea(lot.areaM2)}</dd>
          <dt>Frente</dt>
          <dd>{formatMeters(lot.frontageM)}</dd>
          <dt>Profundidade</dt>
          <dd>{formatMeters(lot.depthM)}</dd>
          <dt>Valor</dt>
          <dd>{priceLabel(lot, plan.development.concept)}</dd>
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
          <p className="note">A {building.label} já aparece neste lote no cenário conceitual.</p>
        ) : (
          <>
            <p className="note" style={{ marginTop: 0 }}>
              Três volumetrias conceituais cabem no envelope demonstrativo deste lote.
            </p>
            {spatial === 'ready' && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  store.setState({ detailOpen: false });
                  goTo((CONSTRUCTION_RANGE[0] + CONSTRUCTION_RANGE[1]) / 2 + 0.035);
                }}
              >
                Ver construção possível
              </button>
            )}
          </>
        )}

        {similar.length > 0 && (
          <>
            <h3 style={{ fontSize: 15, margin: '22px 0 8px' }}>Disponíveis com área parecida</h3>
            <ul className="lot-list">
              {similar.map((l) => (
                <li key={l.id}>
                  <button type="button" className="lot-item" onClick={() => selectLot(l.id, { open: true })}>
                    <b>{l.code}</b>
                    <span>{formatArea(l.areaM2)}</span>
                    <span>{STATUS_LABEL[l.status]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        <p className="provenance">
          Fonte: {lot.provenance.source} · revisão {lot.provenance.revision} · {lot.provenance.verifiedAt ? `verificado em ${formatDate(lot.provenance.verifiedAt)}` : 'não verificado'}. Situação e medidas fictícias.
        </p>
      </div>
      <div className="sheet-actions">
        <button type="button" className="btn btn-primary" onClick={() => openInquiry(lot.id)}>
          {lot.status === 'available' ? 'Conversar sobre este lote' : 'Conversar sobre lotes como este'}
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
              if (r.rejected) announce(`Comparação limitada a ${MAX_COMPARE} lotes. Remova um para adicionar outro.`);
              else store.setState({ compare: r.list });
            }}
          >
            {inCompare ? 'Na comparação' : 'Comparar'}
          </button>
          <button type="button" className="btn btn-quiet" onClick={copyLink}>
            {copied ? 'Link copiado' : 'Copiar link'}
          </button>
        </div>
        {compareFull && <p className="note" style={{ margin: 0 }}>Comparação cheia ({MAX_COMPARE} lotes).</p>}
        <Link className="note" href={href}>
          Abrir ficha completa (página do lote)
        </Link>
      </div>
    </aside>
  );
}
