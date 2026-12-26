'use client';

import React, { useMemo, useState } from 'react';
import { TransitionFlow } from '@/lib/data/seed';
import { Lang, STRINGS } from '@/lib/i18n';

const CLASS_ORDER: Array<TransitionFlow['from']> = ['cropland', 'pasture', 'water', 'bare', 'urban'];

const CLASS_COLORS: Record<TransitionFlow['from'], string> = {
  cropland: '#10b981',
  pasture: '#84cc16',
  water: '#22d3ee',
  bare: '#94a3b8',
  urban: '#f59e0b',
};

interface SankeyTransitionsProps {
  flows: TransitionFlow[];
  lang: Lang;
}

export default function SankeyTransitions({ flows, lang }: SankeyTransitionsProps) {
  const t = STRINGS[lang];
  const [hoveredFlow, setHoveredFlow] = useState<TransitionFlow | null>(null);

  const layout = useMemo(() => {
    const width = 560;
    const height = 260;
    const nodeW = 14;
    const padX = 112;
    const padY = 18;
    const gap = 10;

    const total = flows.reduce((s, f) => s + f.hectares, 0);
    const leftTotals = new Map<string, number>();
    const rightTotals = new Map<string, number>();

    for (const c of CLASS_ORDER) {
      leftTotals.set(c, flows.filter((f) => f.from === c).reduce((s, f) => s + f.hectares, 0));
      rightTotals.set(c, flows.filter((f) => f.to === c).reduce((s, f) => s + f.hectares, 0));
    }

    const availH = height - padY * 2 - gap * (CLASS_ORDER.length - 1);
    const leftNodes: Record<string, { y: number; h: number; total: number }> = {};
    const rightNodes: Record<string, { y: number; h: number; total: number }> = {};

    let ly = padY;
    let ry = padY;
    for (const c of CLASS_ORDER) {
      const lt = leftTotals.get(c) || 0;
      const lh = Math.max(8, (lt / Math.max(1, total)) * availH);
      leftNodes[c] = { y: ly, h: lh, total: lt };
      ly += lh + gap;

      const rt = rightTotals.get(c) || 0;
      const rh = Math.max(8, (rt / Math.max(1, total)) * availH);
      rightNodes[c] = { y: ry, h: rh, total: rt };
      ry += rh + gap;
    }

    const leftOffsets: Record<string, number> = {};
    const rightOffsets: Record<string, number> = {};
    for (const c of CLASS_ORDER) {
      leftOffsets[c] = leftNodes[c].y;
      rightOffsets[c] = rightNodes[c].y;
    }

    const ribbons = flows.map((f) => {
      const ln = leftNodes[f.from];
      const rn = rightNodes[f.to];
      const lh = (f.hectares / Math.max(1, ln.total)) * ln.h;
      const rh = (f.hectares / Math.max(1, rn.total)) * rn.h;
      const sy0 = leftOffsets[f.from];
      const sy1 = sy0 + lh;
      const ty0 = rightOffsets[f.to];
      const ty1 = ty0 + rh;
      leftOffsets[f.from] = sy1;
      rightOffsets[f.to] = ty1;

      const x0 = padX + nodeW;
      const x1 = width - padX - nodeW;
      const cx = (x0 + x1) / 2;

      const path = `M${x0},${sy0} C${cx},${sy0} ${cx},${ty0} ${x1},${ty0} L${x1},${ty1} C${cx},${ty1} ${cx},${sy1} ${x0},${sy1} Z`;
      return { flow: f, path, color: CLASS_COLORS[f.from], isChanged: f.from !== f.to };
    });

    return { width, height, nodeW, padX, leftNodes, rightNodes, ribbons };
  }, [flows]);

  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${layout.width} ${layout.height}`} className="w-full h-auto block select-none">
        {/* Column headers */}
        <text x={layout.padX} y={10} textAnchor="end" fill="#64748b" fontSize={10} fontWeight={600} className="uppercase">
          {t.explorer.before}
        </text>
        <text x={layout.width - layout.padX} y={10} textAnchor="start" fill="#64748b" fontSize={10} fontWeight={600} className="uppercase">
          {t.explorer.after}
        </text>

        {/* Ribbons */}
        {layout.ribbons.map((r, i) => {
          const isHov = hoveredFlow === r.flow;
          const dim = hoveredFlow && !isHov;
          return (
            <path
              key={i}
              d={r.path}
              fill={r.color}
              fillOpacity={isHov ? 0.8 : dim ? 0.08 : r.isChanged ? 0.45 : 0.24}
              stroke={isHov ? '#f8fafc' : 'none'}
              strokeWidth={isHov ? 1 : 0}
              className="cursor-pointer transition-[fill-opacity] duration-150"
              onMouseEnter={() => setHoveredFlow(r.flow)}
              onMouseLeave={() => setHoveredFlow(null)}
            />
          );
        })}

        {/* Left Nodes */}
        {CLASS_ORDER.map((c) => {
          const n = layout.leftNodes[c];
          return (
            <g key={`l-${c}`}>
              <rect x={layout.padX} y={n.y} width={layout.nodeW} height={n.h} rx={3} fill={CLASS_COLORS[c]} />
              <text x={layout.padX - 8} y={n.y + n.h / 2 + 3.5} textAnchor="end" fill="#cbd5e1" fontSize={10.5}>
                {t.change.lcShort[c]}
              </text>
            </g>
          );
        })}

        {/* Right Nodes */}
        {CLASS_ORDER.map((c) => {
          const n = layout.rightNodes[c];
          return (
            <g key={`r-${c}`}>
              <rect x={layout.width - layout.padX - layout.nodeW} y={n.y} width={layout.nodeW} height={n.h} rx={3} fill={CLASS_COLORS[c]} />
              <text x={layout.width - layout.padX + 8} y={n.y + n.h / 2 + 3.5} textAnchor="start" fill="#cbd5e1" fontSize={10.5}>
                {t.change.lcShort[c]}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="min-h-[20px] flex items-center justify-between text-[11px] font-data text-slate-300 px-1 border-t border-white/[0.06] pt-2">
        {hoveredFlow ? (
          <>
            <span>
              {t.change.lcShort[hoveredFlow.from]} → {t.change.lcShort[hoveredFlow.to]}
            </span>
            <span className="text-cyan-300 font-semibold">
              {hoveredFlow.hectares.toLocaleString()} {t.change.hectares}
            </span>
          </>
        ) : (
          <span className="text-slate-400 font-ui">
            {lang === 'ar' ? 'مرّر على أي شريط لعرض مساحة التحول بالهكتار.' : 'Hover any flow ribbon to inspect transition hectares.'}
          </span>
        )}
      </div>
    </div>
  );
}
