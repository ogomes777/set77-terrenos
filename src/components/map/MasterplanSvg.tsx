// Mapa 2D do masterplan — mesma geometria canônica do 3D (planta em metros,
// SVG y = -planta.y). Funciona sem JavaScript: cada lote é um link para a ficha.
// Com JS, `onSelect` intercepta o clique e seleciona pelo mesmo ID.
import type { Masterplan } from '@/domain/types';
import { STATUS_COLOR, STATUS_LABEL, STATUS_PATTERN, formatArea, lotTitle } from '@/domain/lots';
import { bbox } from '@/domain/geometry';

interface Props {
  plan: Masterplan;
  selectedId?: string | null;
  visibleIds?: Set<string> | null;
  onSelect?: (id: string) => void;
  title?: string;
  compact?: boolean;
}

const pts = (ring: [number, number][]) => ring.map(([x, y]) => `${x.toFixed(1)},${(-y).toFixed(1)}`).join(' ');

export function lotHref(plan: Masterplan, id: string) {
  return `/empreendimentos/${plan.development.slug}/lotes/${id}`;
}

export function MasterplanSvg({ plan, selectedId = null, visibleIds = null, onSelect, title = 'Mapa do masterplan', compact = false }: Props) {
  const b = bbox(plan.site.boundary);
  const lake = plan.site.lake;
  const minX = Math.min(b.x0, lake.cx - lake.rx) - 14;
  const maxX = b.x1 + 14;
  const minY = -b.y1 - 14;
  const maxY = -b.y0 + 30;
  const vb = `${minX.toFixed(0)} ${minY.toFixed(0)} ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}`;
  const blockLabels = plan.blocks.map((bl) => {
    const ls = plan.lots.filter((l) => l.block === bl.id);
    const cx = ls.reduce((s, l) => s + l.centroid[0], 0) / ls.length;
    const cy = ls.reduce((s, l) => s + l.centroid[1], 0) / ls.length;
    return { id: bl.id, x: cx, y: cy };
  });
  const titleId = `map-title-${plan.development.id}`;

  return (
    <svg viewBox={vb} role="group" aria-labelledby={titleId} className={compact ? 'is-compact' : undefined}>
      <title id={titleId}>{title}</title>
      <defs>
        <pattern id="pat-diagonal" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="5" height="5" fill={STATUS_COLOR.reserved} />
          <line x1="0" y1="0" x2="0" y2="5" stroke="rgba(23,37,31,.45)" strokeWidth="1.6" />
        </pattern>
        <pattern id="pat-dense" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <rect width="3.2" height="3.2" fill={STATUS_COLOR.sold} />
          <line x1="0" y1="0" x2="0" y2="3.2" stroke="rgba(243,240,233,.35)" strokeWidth="1" />
        </pattern>
        <pattern id="pat-cross" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill={STATUS_COLOR.unavailable} />
          <path d="M0 0L6 6M6 0L0 6" stroke="rgba(23,37,31,.4)" strokeWidth="0.9" />
        </pattern>
        <pattern id="pat-dots" width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill={STATUS_COLOR.held} />
          <circle cx="2.5" cy="2.5" r="1" fill="rgba(23,37,31,.45)" />
        </pattern>
        <pattern id="pat-none" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill={STATUS_COLOR.unknown} />
          <path d="M0 6L6 0" stroke="rgba(23,37,31,.25)" strokeWidth="0.6" strokeDasharray="1.4 1.4" />
        </pattern>
      </defs>

      <polygon points={pts(plan.site.boundary)} fill="#dfe0cf" stroke="rgba(23,37,31,.4)" strokeWidth="1.2" />
      {plan.site.greenBelts.map((g) => (
        <rect key={g.id} x={g.x0} y={-g.y1} width={g.x1 - g.x0} height={g.y1 - g.y0} fill="#c9d1b5" />
      ))}
      <ellipse cx={lake.cx} cy={-lake.cy} rx={lake.rx} ry={lake.ry} fill="#86aeb1" />
      {plan.streets.map((s) => (
        <polyline
          key={s.id}
          className="street"
          points={pts(s.points as [number, number][]) + (s.closed ? ` ${s.points[0][0].toFixed(1)},${(-s.points[0][1]).toFixed(1)}` : '')}
          strokeWidth={s.width}
        />
      ))}
      {plan.roundabouts.map((r) => (
        <circle key={r.id} cx={r.x} cy={-r.y} r={r.r} fill="#c9d1b5" stroke="#8c8f88" strokeWidth="6" />
      ))}
      {plan.amenities.map((a) => {
        const f = a.footprint;
        const water = a.group === 'agua';
        return (
          <rect
            key={a.id}
            className={water ? 'amen water' : 'amen'}
            x={f.cx - f.w / 2}
            y={-f.cy - f.d / 2}
            width={f.w}
            height={f.d}
            rx={water ? 1.5 : 2}
            transform={f.rot ? `rotate(${(-f.rot * 180) / Math.PI} ${f.cx} ${-f.cy})` : undefined}
          >
            <title>{a.title}</title>
          </rect>
        );
      })}

      {plan.lots.map((l) => {
        if (!l.boundary || l.publication !== 'published') return null;
        const pattern = STATUS_PATTERN[l.status];
        const fill = pattern === 'solid' ? STATUS_COLOR[l.status] : `url(#pat-${pattern})`;
        const dim = visibleIds ? !visibleIds.has(l.id) : false;
        const sel = l.id === selectedId;
        const label = `${lotTitle(l)}, ${formatArea(l.areaM2)}, ${STATUS_LABEL[l.status]}`;
        return (
          <a
            key={l.id}
            href={lotHref(plan, l.id)}
            aria-label={label}
            data-lot={l.id}
            aria-current={sel ? 'true' : undefined}
            onClick={
              onSelect
                ? (e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
                    e.preventDefault();
                    onSelect(l.id);
                  }
                : undefined
            }
          >
            <polygon className={`lot${sel ? ' is-selected' : ''}${dim ? ' is-dim' : ''}`} points={pts(l.boundary)} fill={fill} />
          </a>
        );
      })}
      {plan.buildings.map((bd) => {
        const l = plan.lots.find((x) => x.id === bd.lotId);
        if (!l) return null;
        return (
          <g key={bd.id} pointerEvents="none">
            <circle cx={l.centroid[0]} cy={-l.centroid[1]} r="4.2" fill="#17251f" />
            <title>{`${bd.label} — casa conceitual existente`}</title>
          </g>
        );
      })}
      {!compact &&
        blockLabels.map((bl) => (
          <text key={bl.id} className="block-label" x={bl.x} y={-bl.y} textAnchor="middle" dominantBaseline="middle" pointerEvents="none">
            {bl.id}
          </text>
        ))}
      <g transform={`translate(${minX + 22} ${maxY - 30})`} aria-hidden="true">
        <path d="M0 10 L5 -6 L10 10 L5 6 Z" fill="#17251f" />
        <text x="5" y="22" textAnchor="middle" fontSize="9" fontWeight="700" fill="#17251f">
          N
        </text>
      </g>
      <g transform={`translate(${maxX - 120} ${maxY - 16})`} aria-hidden="true">
        <rect width="100" height="3" fill="#17251f" />
        <text x="50" y="-4" textAnchor="middle" fontSize="8.5" fill="#17251f">
          100 m (escala do estudo)
        </text>
      </g>
    </svg>
  );
}
