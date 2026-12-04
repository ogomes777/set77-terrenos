'use client';
// Comparação de até 3 lotes. Campos ausentes aparecem como ausentes, nunca como zero.
import { STATUS_LABEL, formatArea, formatDate, formatMeters, priceLabel } from '@/domain/lots';
import { CloseButton, Dialog } from '@/components/ui/Dialog';
import { useExperience, useUi } from './context';
import { Swatch } from './Swatch';

export function CompareTray() {
  const { store, vertical } = useExperience();
  const n = vertical.nouns;
  const compare = useUi((s) => s.compare);
  const journey = useUi((s) => s.journey);
  if (!compare.length || journey === 'explore' || journey === 'tour') return null;
  return (
    <div className="tray" role="region" aria-label={`Comparação de ${n.many}`}>
      <span>
        {compare.length} {compare.length === 1 ? n.one : n.many} para comparar
      </span>
      <button type="button" className="btn btn-primary" onClick={() => store.setState({ compareOpen: true })} disabled={compare.length < 2} title={compare.length < 2 ? `Escolha pelo menos ${n.feminine ? 'duas' : 'dois'} ${n.many}` : undefined}>
        Comparar
      </button>
      <button type="button" className="btn" onClick={() => store.setState({ compare: [] })}>
        Limpar
      </button>
    </div>
  );
}

export function CompareDialog() {
  const { study, vertical, title, store, lotById, selectLot } = useExperience();
  const condo = vertical.id === 'condominium';
  const open = useUi((s) => s.compareOpen);
  const compare = useUi((s) => s.compare);
  const lots = compare.map((id) => lotById.get(id)).filter((l): l is NonNullable<typeof l> => !!l);
  const close = () => store.setState({ compareOpen: false });
  const rows: [string, (l: (typeof lots)[number]) => React.ReactNode][] = [
    ['Situação', (l) =>
      condo ? (
        <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
          <Swatch status={l.status} />
          {STATUS_LABEL[l.status]}
        </span>
      ) : (
        <span className="missing">Não informada</span>
      ),
    ],
    ['Área', (l) => (l.areaM2 == null ? <span className="missing">Não informada</span> : formatArea(l.areaM2))],
    ['Frente', (l) => (l.frontageM == null ? <span className="missing">Não informada</span> : formatMeters(l.frontageM))],
    ['Profundidade', (l) => (l.depthM == null ? <span className="missing">Não informada</span> : formatMeters(l.depthM))],
    ['Valor', (l) => <span className={l.priceCents == null ? 'missing' : undefined}>{priceLabel(l, study.development.concept)}</span>],
    ['Cenários conceituais', (l) => (l.buildingId ? 'Casa existente no cenário' : `${l.scenarioIds.length} volumetrias`)],
    ['Atualização', (l) => formatDate(l.updatedAt)],
  ];
  return (
    <Dialog open={open} onClose={close} labelledBy="compare-title" wide testId="compare-dialog">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'start' }}>
        <div>
          <p className="eyebrow">Comparar</p>
          <h2 id="compare-title" className="display" style={{ fontSize: 40 }}>
            Lado a lado
          </h2>
        </div>
        <CloseButton onClick={close} label="Fechar comparação" />
      </div>
      <div style={{ overflowX: 'auto', marginTop: 16 }}>
        <table className="compare-table">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Atributo</span>
              </th>
              {lots.map((l) => (
                <th key={l.id} scope="col">
                  {title(l)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, f]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {lots.map((l) => (
                  <td key={l.id}>{f(l)}</td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">
                <span className="sr-only">Ações</span>
              </th>
              {lots.map((l) => (
                <td key={l.id}>
                  <div className="row">
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        close();
                        selectLot(l.id, { open: true });
                      }}
                    >
                      Ver ficha
                    </button>
                    <button type="button" className="btn btn-quiet" onClick={() => store.setState({ compare: compare.filter((x) => x !== l.id) })}>
                      Remover
                    </button>
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="note">Dados fictícios do estudo conceitual. Situação e valores reais só com fonte oficial.</p>
    </Dialog>
  );
}
