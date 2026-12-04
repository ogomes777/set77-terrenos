// Mapa 2D de um estudo de terreno livre — mesma geometria canônica do 3D (planta em
// metros, SVG y = -planta.y). Sem quadras nem ruas de condomínio: estradas do estudo,
// água, setores ilustrativos e os terrenos. Funciona sem JavaScript (cada terreno é um
// link para a ficha); com JS, `onSelect` seleciona pelo mesmo ID.
import type { LandStudy, Vec2 } from '@/domain/types';
import { formatArea } from '@/domain/lots';
import { parcelTitle } from '@/domain/verticals';
import { lotHref } from '@/domain/study';

interface Props {
  study: LandStudy;
  selectedId?: string | null;
  visibleIds?: Set<string> | null;
  onSelect?: (id: string) => void;
  title?: string;
  compact?: boolean;
}

const pts = (ring: Vec2[]) => ring.map(([x, y]) => `${x.toFixed(1)},${(-y).toFixed(1)}`).join(' ');

const SECTOR_FILL: Record<string, string> = {
  sede: '#e7cf9f',
  pasto: '#d4d5a4',
  mata: '#8fa186',
  lago: '#9cc1c4',
  apoio: '#cdb9a0',
  pomar: '#dcc58f',
  patio: '#d6c3a8',
  reserva: '#7f977a',
};

const niceScale = (span: number) => {
  const raw = span / 6;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
};

export function LandMapSvg({ study, selectedId = null, visibleIds = null, onSelect, title, compact = false }: Props) {
  const land = study.land;
  const e = land.extent;
  const span = Math.max(e.x1 - e.x0, e.y1 - e.y0);
  const pad = span * 0.03;
  const minX = e.x0 - pad, maxX = e.x1 + pad, minY = -e.y1 - pad, maxY = -e.y0 + pad * 2.2;
  const vb = `${minX.toFixed(0)} ${minY.toFixed(0)} ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}`;
  const u = span / 1000; // unidade de traço/texto proporcional ao estudo
  const vertical = study.development.vertical;
  const titleId = `map-title-${study.development.id}`;
  const scale = niceScale(span);
  const clipId = `clip-${study.development.id}`;

  return (
    <svg viewBox={vb} role="group" aria-labelledby={titleId} className={`land-map${compact ? ' is-compact' : ''}`} data-vertical={vertical}>
      <title id={titleId}>{title ?? `Mapa 2D — ${study.development.title}`}</title>
      <defs>
        <clipPath id={clipId}>
          <rect x={minX} y={minY} width={maxX - minX} height={maxY - minY} />
        </clipPath>
      </defs>
      <rect x={minX} y={minY} width={maxX - minX} height={maxY - minY} fill={vertical === 'industrial' ? '#e1dfcf' : '#dde0c9'} />
      <g clipPath={`url(#${clipId})`}>
        {land.town && <circle cx={land.town.cx} cy={-land.town.cy} r={land.town.r} fill="#d2cec2" />}
        {study.sectors.map((s) => (
          <polygon key={s.id} points={pts(s.ring)} fill={SECTOR_FILL[s.use] ?? '#ddd'} opacity={0.85}>
            <title>{`${s.label} (uso ilustrativo)`}</title>
          </polygon>
        ))}
        {land.water.map((w) => (
          <ellipse key={w.id} cx={w.cx} cy={-w.cy} rx={w.rx} ry={w.ry} transform={`rotate(${(-w.rot * 180) / Math.PI} ${w.cx} ${-w.cy})`} fill="#86aeb1" />
        ))}
        {land.roads.map((r) => (
          <polyline
            key={r.id}
            points={pts(r.points)}
            fill="none"
            stroke={r.kind === 'highway' ? '#8c8f88' : r.kind === 'paved' ? '#a3a39b' : '#b9a684'}
            strokeWidth={Math.max(r.width, r.kind === 'highway' ? 7 * u : r.kind === 'paved' ? 4 * u : 2.4 * u)}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={r.kind === 'internal' ? `${6 * u} ${4 * u}` : undefined}
          />
        ))}
      </g>

      {study.lots.map((l) => {
        if (!l.boundary || l.publication !== 'published') return null;
        const dim = visibleIds ? !visibleIds.has(l.id) : false;
        const sel = l.id === selectedId;
        const label = `${parcelTitle(l, vertical)}, ${formatArea(l.areaM2)}`;
        return (
          <a
            key={l.id}
            href={lotHref(study, l.id)}
            aria-label={label}
            data-lot={l.id}
            aria-current={sel ? 'true' : undefined}
            onClick={
              onSelect
                ? (ev) => {
                    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button === 1) return;
                    ev.preventDefault();
                    onSelect(l.id);
                  }
                : undefined
            }
          >
            <polygon
              className={`lot parcel${sel ? ' is-selected' : ''}${dim ? ' is-dim' : ''}`}
              points={pts(l.boundary)}
              fill={sel ? 'rgba(217,165,91,.42)' : 'rgba(250,246,236,.42)'}
              style={{ strokeWidth: (sel ? 3.2 : 1.6) * u }}
            />
          </a>
        );
      })}
      {study.lots.map((l) =>
        l.implant && l.publication === 'published' ? (
          <rect
            key={`im-${l.id}`}
            x={l.implant.x - l.implant.pad.w / 2}
            y={-l.implant.y - l.implant.pad.d / 2}
            width={l.implant.pad.w}
            height={l.implant.pad.d}
            transform={`rotate(${(Math.atan2(-l.implant.facing[0], -l.implant.facing[1]) * 180) / Math.PI} ${l.implant.x} ${-l.implant.y})`}
            fill="none"
            stroke="rgba(23,37,31,.45)"
            strokeWidth={0.9 * u}
            strokeDasharray={`${3 * u} ${2 * u}`}
            pointerEvents="none"
          >
            <title>Ponto de implantação ilustrativo</title>
          </rect>
        ) : null,
      )}
      {!compact &&
        study.lots.map((l) =>
          l.publication === 'published' ? (
            <text key={`t-${l.id}`} className="block-label" x={l.centroid[0]} y={-l.centroid[1]} textAnchor="middle" dominantBaseline="middle" pointerEvents="none" style={{ fontSize: 18 * u }}>
              {l.code}
            </text>
          ) : null,
        )}
      {land.landmarks.map((m) => (
        <g key={m.id} pointerEvents="none">
          <circle cx={m.x} cy={-m.y} r={5 * u} fill="#17251f" />
          <title>{m.label}</title>
        </g>
      ))}
      <g transform={`translate(${minX + pad} ${maxY - pad * 1.6})`} aria-hidden="true">
        <path d={`M0 ${12 * u} L${6 * u} ${-8 * u} L${12 * u} ${12 * u} L${6 * u} ${7 * u} Z`} fill="#17251f" />
        <text x={6 * u} y={26 * u} textAnchor="middle" fontSize={11 * u} fontWeight="700" fill="#17251f">
          N
        </text>
      </g>
      <g transform={`translate(${maxX - pad - scale} ${maxY - pad})`} aria-hidden="true">
        <rect width={scale} height={3 * u} fill="#17251f" />
        <text x={scale / 2} y={-5 * u} textAnchor="middle" fontSize={10 * u} fill="#17251f">
          {scale >= 1000 ? `${scale / 1000} km` : `${scale} m`} (escala do estudo)
        </text>
      </g>
    </svg>
  );
}
