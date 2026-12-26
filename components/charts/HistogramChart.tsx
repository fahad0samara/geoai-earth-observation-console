'use client';

import React, { useState } from 'react';
import { getChangeColor } from '@/lib/data/ramps';
import { Lang, STRINGS } from '@/lib/i18n';

interface HistogramBin {
  label: number;
  start: number;
  end: number;
  count: number;
}

interface HistogramChartProps {
  bins: HistogramBin[];
  absMax: number;
  unit: string;
  decimals: number;
  lang: Lang;
}

export default function HistogramChart({
  bins,
  absMax,
  unit,
  decimals,
  lang,
}: HistogramChartProps) {
  const t = STRINGS[lang];
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 460;
  const height = 210;
  const pad = { top: 20, right: 16, bottom: 36, left: 34 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxCount = Math.max(1, ...bins.map((b) => b.count));
  const barGap = 4;
  const barW = Math.max(8, (plotW - barGap * (bins.length - 1)) / bins.length);
  const zeroX = pad.left + plotW / 2;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto block select-none">
        {/* Horizontal baseline grid */}
        {[0, 0.5, 1].map((frac) => {
          const y = pad.top + (1 - frac) * plotH;
          return (
            <g key={frac}>
              <line x1={pad.left} y1={y} x2={pad.left + plotW} y2={y} stroke="rgba(255,255,255,0.06)" />
              <text x={pad.left - 8} y={y + 3} textAnchor="end" fill="#64748b" fontSize={10} className="font-data">
                {Math.round(maxCount * frac)}
              </text>
            </g>
          );
        })}

        {/* Zero change reference line */}
        <line x1={zeroX} y1={pad.top - 4} x2={zeroX} y2={pad.top + plotH} stroke="rgba(255,255,255,0.28)" strokeDasharray="3 3" />

        {bins.map((b, i) => {
          const x = pad.left + i * (barW + barGap);
          const bh = (b.count / maxCount) * plotH;
          const y = pad.top + plotH - bh;
          const fill = getChangeColor(b.label, absMax);
          const isHov = hoverIdx === i;

          return (
            <g
              key={i}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(2, bh)}
                rx={3}
                fill={fill}
                fillOpacity={isHov ? 1 : 0.85}
                stroke={isHov ? '#e2e8f0' : 'rgba(255,255,255,0.08)'}
                strokeWidth={isHov ? 1.4 : 0.6}
              />
              {b.count > 0 && (
                <text
                  x={x + barW / 2}
                  y={y - 5}
                  textAnchor="middle"
                  fill={isHov ? '#ffffff' : '#cbd5e1'}
                  fontSize={10}
                  className="font-data"
                >
                  {b.count}
                </text>
              )}
              {(i === 0 || i === Math.floor(bins.length / 2) || i === bins.length - 1) && (
                <text
                  x={x + barW / 2}
                  y={height - 14}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize={10}
                  className="font-data"
                >
                  {b.label >= 0 ? '+' : ''}
                  {b.label.toFixed(decimals === 0 ? 0 : Math.min(2, decimals))}
                </text>
              )}
            </g>
          );
        })}

        <text x={pad.left} y={height - 2} fill="#f43f5e" fontSize={9.5} fontWeight={500}>
          {t.change.loss}
        </text>
        <text x={pad.left + plotW} y={height - 2} textAnchor="end" fill="#10b981" fontSize={9.5} fontWeight={500}>
          {t.change.gain}
        </text>
      </svg>

      {hoverIdx !== null && (
        <div className="mt-1 flex items-center justify-between text-[11px] font-data text-slate-300 px-1">
          <span>
            [{bins[hoverIdx].start >= 0 ? '+' : ''}{bins[hoverIdx].start.toFixed(decimals)} to{' '}
            {bins[hoverIdx].end >= 0 ? '+' : ''}{bins[hoverIdx].end.toFixed(decimals)} {unit}]
          </span>
          <span className="text-cyan-300 font-semibold">
            {bins[hoverIdx].count} {t.change.pixelShare}
          </span>
        </div>
      )}
    </div>
  );
}
