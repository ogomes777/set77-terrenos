'use client';
// Lista + filtros (caminho completo sem WebGL). Cada item seleciona pelo mesmo ID do 3D e do mapa.
import { useEffect, useMemo, useRef } from 'react';
import { AREA_BANDS, EMPTY_FILTERS, STATUS_LABEL, STATUS_ORDER, applyFilters, filtersActive, formatArea, lotTitle } from '@/domain/lots';
import type { LotStatus } from '@/domain/types';
import { CloseButton } from '@/components/ui/Dialog';
import { useExperience, useUi } from './context';
import { Swatch } from './Swatch';

export function LotBrowser() {
  const { plan, store, selectLot } = useExperience();
  const open = useUi((s) => s.browserOpen);
  const filters = useUi((s) => s.filters);
  const selectedId = useUi((s) => s.selectedLotId);
  const favorites = useUi((s) => s.favorites);
  const searchRef = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const results = useMemo(() => applyFilters(plan.lots, filters), [plan, filters]);
  const total = plan.lots.filter((l) => l.publication === 'published').length;

  useEffect(() => {
    if (open) {
      trigger.current = document.activeElement as HTMLElement | null;
      requestAnimationFrame(() => searchRef.current?.focus({ preventScroll: true }));
    } else if (trigger.current) {
      const t = trigger.current;
      trigger.current = null;
      if (document.contains(t) && t.offsetParent !== null && !store.getState().detailOpen) t.focus({ preventScroll: true });
    }
  }, [open, store]);

  if (!open) return null;
  const set = (patch: Partial<typeof filters>) => store.setState({ filters: { ...filters, ...patch } });
  const toggleStatus = (st: LotStatus) => set({ statuses: filters.statuses.includes(st) ? filters.statuses.filter((x) => x !== st) : [...filters.statuses, st] });
  const band = AREA_BANDS.find((b) => b.min === filters.minArea && b.max === filters.maxArea)?.id ?? 'all';

  return (
    <aside className="drawer" aria-labelledby="browser-title" data-testid="lot-browser">
      <div className="sheet-head">
        <div>
          <h2 id="browser-title">Lotes do estudo</h2>
          <p className="note" style={{ margin: '6px 0 0' }} aria-live="polite">
            {results.length} de {total} lotes publicados
          </p>
        </div>
        <CloseButton onClick={() => store.setState({ browserOpen: false })} label="Fechar lista de lotes" />
      </div>
      <div className="sheet-body" style={{ paddingTop: 12 }}>
        <div style={{ display: 'grid', gap: 12 }}>
          <label className="field">
            <span>Buscar por código</span>
            <input ref={searchRef} type="search" placeholder="Ex.: B-07, B7 ou B" value={filters.query} onChange={(e) => set({ query: e.target.value })} />
          </label>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="note" style={{ marginBottom: 6 }}>
              Situação
            </legend>
            <div className="row">
              {STATUS_ORDER.map((st) => (
                <button key={st} type="button" className="chip" aria-pressed={filters.statuses.includes(st)} onClick={() => toggleStatus(st)}>
                  <Swatch status={st} />
                  {STATUS_LABEL[st]}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="row" style={{ gap: 12 }}>
            <label className="field" style={{ flex: '1 1 150px' }}>
              <span>Área</span>
              <select
                value={band}
                onChange={(e) => {
                  const b = AREA_BANDS.find((x) => x.id === e.target.value)!;
                  set({ minArea: b.min, maxArea: b.max });
                }}
              >
                {AREA_BANDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field" style={{ flex: '1 1 120px' }}>
              <span>Quadra</span>
              <select value={filters.block ?? ''} onChange={(e) => set({ block: e.target.value || null })}>
                <option value="">Todas</option>
                {plan.blocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {filtersActive(filters) && (
            <button type="button" className="btn btn-quiet" style={{ justifySelf: 'start' }} onClick={() => store.setState({ filters: EMPTY_FILTERS })}>
              Limpar filtros
            </button>
          )}
        </div>
        {results.length === 0 ? (
          <div style={{ marginTop: 24 }} data-testid="empty-state">
            <p style={{ fontWeight: 600 }}>Nenhum lote corresponde a esses filtros.</p>
            <p className="note">Ajuste a área, a quadra ou a situação — ou limpe tudo para ver os {total} lotes.</p>
            <button type="button" className="btn" onClick={() => store.setState({ filters: EMPTY_FILTERS })}>
              Limpar filtros
            </button>
          </div>
        ) : (
          <ul className="lot-list" style={{ marginTop: 16 }} aria-label="Resultados">
            {results.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  className="lot-item"
                  aria-current={l.id === selectedId ? 'true' : undefined}
                  data-lot={l.id}
                  onClick={() => selectLot(l.id, { open: true })}
                  aria-label={`${lotTitle(l)}, ${formatArea(l.areaM2)}, ${STATUS_LABEL[l.status]}${favorites.includes(l.id) ? ', favorito' : ''}`}
                >
                  <b>{l.code}</b>
                  <span>
                    {formatArea(l.areaM2)}
                    {favorites.includes(l.id) ? ' · ♥' : ''}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Swatch status={l.status} />
                    {STATUS_LABEL[l.status]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
