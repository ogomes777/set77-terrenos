'use client';
// Lista + filtros (caminho completo sem WebGL). Cada item seleciona pelo mesmo ID do 3D e do mapa.
import { useEffect, useMemo, useRef } from 'react';
import { EMPTY_FILTERS, STATUS_LABEL, STATUS_ORDER, applyFilters, areaBandsFor, filtersActive, formatArea } from '@/domain/lots';
import { blocksOf } from '@/domain/study';
import type { LotStatus } from '@/domain/types';
import { CloseButton } from '@/components/ui/Dialog';
import { useExperience, useUi } from './context';
import { Swatch } from './Swatch';

export function LotBrowser() {
  const { study, vertical, title, store, selectLot } = useExperience();
  const n = vertical.nouns;
  const condo = vertical.id === 'condominium';
  const blocks = blocksOf(study);
  const bands = useMemo(() => areaBandsFor(study.lots), [study]);
  const open = useUi((s) => s.browserOpen);
  const filters = useUi((s) => s.filters);
  const selectedId = useUi((s) => s.selectedLotId);
  const favorites = useUi((s) => s.favorites);
  const searchRef = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const results = useMemo(() => applyFilters(study.lots, filters), [study, filters]);
  const total = study.lots.filter((l) => l.publication === 'published').length;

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
  const band = bands.find((b) => b.min === filters.minArea && b.max === filters.maxArea)?.id ?? 'all';
  const Many = n.many.charAt(0).toUpperCase() + n.many.slice(1);

  return (
    <aside className="drawer" aria-labelledby="browser-title" data-testid="lot-browser">
      <div className="sheet-head">
        <div>
          <h2 id="browser-title">{Many} do estudo</h2>
          <p className="note" style={{ margin: '6px 0 0' }} aria-live="polite">
            {results.length} de {total} {n.many} {n.feminine ? 'publicadas' : 'publicados'}
          </p>
        </div>
        <CloseButton onClick={() => store.setState({ browserOpen: false })} label={`Fechar lista de ${n.many}`} />
      </div>
      <div className="sheet-body" style={{ paddingTop: 12 }}>
        <div style={{ display: 'grid', gap: 12 }}>
          <label className="field">
            <span>{condo ? 'Buscar por código' : 'Buscar por código ou nome'}</span>
            <input
              ref={searchRef}
              type="search"
              placeholder={condo ? 'Ex.: B-07, B7 ou B' : `Ex.: ${study.lots[0]?.code ?? ''}${study.lots[0]?.label ? ` ou ${study.lots[0].label.split(' ')[0].toLowerCase()}` : ''}`}
              value={filters.query}
              onChange={(e) => set({ query: e.target.value })}
            />
          </label>
          {condo ? (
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
          ) : (
            <p className="note" style={{ margin: 0 }}>
              Estudo sem estoque: nenhuma situação, preço ou disponibilidade é exibida.
            </p>
          )}
          {(bands.length > 1 || blocks.length > 0) && (
            <div className="row" style={{ gap: 12 }}>
              {bands.length > 1 && (
                <label className="field" style={{ flex: '1 1 150px' }}>
                  <span>Área</span>
                  <select
                    value={band}
                    onChange={(e) => {
                      const b = bands.find((x) => x.id === e.target.value)!;
                      set({ minArea: b.min, maxArea: b.max });
                    }}
                  >
                    {bands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {blocks.length > 0 && (
                <label className="field" style={{ flex: '1 1 120px' }}>
                  <span>Quadra</span>
                  <select value={filters.block ?? ''} onChange={(e) => set({ block: e.target.value || null })}>
                    <option value="">Todas</option>
                    {blocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
          {filtersActive(filters) && (
            <button type="button" className="btn btn-quiet" style={{ justifySelf: 'start' }} onClick={() => store.setState({ filters: EMPTY_FILTERS })}>
              Limpar filtros
            </button>
          )}
        </div>
        {results.length === 0 ? (
          <div style={{ marginTop: 24 }} data-testid="empty-state">
            <p style={{ fontWeight: 600 }}>
              {n.feminine ? 'Nenhuma' : 'Nenhum'} {n.one} corresponde a esses filtros.
            </p>
            <p className="note">
              {condo ? 'Ajuste a área, a quadra ou a situação' : 'Ajuste a busca'} — ou limpe tudo para ver {n.feminine ? 'as' : 'os'} {total} {n.many}.
            </p>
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
                  aria-label={`${title(l)}, ${formatArea(l.areaM2)}${condo ? `, ${STATUS_LABEL[l.status]}` : ''}${favorites.includes(l.id) ? ', favorito' : ''}`}
                >
                  <b>{l.code}</b>
                  <span>
                    {formatArea(l.areaM2)}
                    {favorites.includes(l.id) ? ' · ♥' : ''}
                  </span>
                  {condo ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Swatch status={l.status} />
                      {STATUS_LABEL[l.status]}
                    </span>
                  ) : (
                    <span>{l.label ?? ''}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
