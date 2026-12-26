'use client';

import React, { useState } from 'react';
import { Lang, MONTH_NAMES_AR, MONTH_NAMES_EN, STRINGS } from '@/lib/i18n';

interface SeasonalitySeries {
  id: string;
  label: string;
  unit: string;
  color: string;
  decimals: number;
  baseline: number[]; // length 12
  yearValues: number[]; // length 12
}

interface SeasonalitySmallMultiplesProps {
  series: SeasonalitySeries[];
  lang: Lang;
  selectedYear: number;
}

export default function SeasonalitySmallMultiples({
  series,
  lang,
  selectedYear,
}: SeasonalitySmallMultiplesProps) {
  const t = STRINGS[lang];
  const [hovered, setHovered] = useState<{ id: string; monthIdx: number } | null>(null);
  const months = lang === 'ar' ? MONTH_NAMES_AR : MONTH_NAMES_EN;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {series.map((s) => {
        const w = 220;
        const h = 112;
        const pad = { top: 14, right: 10, bottom: 20, left: 30 };
        const plotW = w - pad.left - pad.right;
        const plotH = h - pad.top - pad.bottom;

        const all = [...s.baseline, ...s.yearValues];
        const min = Math.min(...all);
        const max = Math.max(...all);
        const span = Math.max(0.01, max - min);
        const lo = min - span * 0.1;
        const hi = max + span * 0.1;

        const xAt = (i: number) => pad.left + (i / 11) * plotW;
        const yAt = (v: number) => pad.top + (1 - (v - lo) / (hi - lo)) * plotH;

        const basePath = s.baseline.map((v, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
        const yrPath = s.yearValues.map((v, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');

        const hMonth = hovered?.id === s.id ? hovered.monthIdx : null;

        return (
          <div key={s.id} className="hud-panel p-3.5 relative">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium truncate">
                {s.label}
              </span>
              <span className="text-[10px] font-data text-slate-400">{selectedYear} · {s.unit}</span>
            </div>

            <svg
              viewBox={`0 0 ${w} ${h}`}
              className="w-full h-auto block"
              onMouseLeave={() => setHovered(null)}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const sx = ((e.clientX - rect.left) / rect.width) * w;
                const rel = (sx - pad.left) / plotW;
                const idx = Math.max(0, Math.min(11, Math.round(rel * 11)));
                setHovered({ id: s.id, monthIdx: idx });
              }}
            >
              <line x1={pad.left} y1={pad.top} x2={pad.left + plotW} y2={pad.top} stroke="rgba(255,255,255,0.06)" />
              <line x1={pad.left} y1={pad.top + plotH / 2} x2={pad.left + plotW} y2={pad.top + plotH / 2} stroke="rgba(255,255,255,0.05)" />
              <line x1={pad.left} y1={pad.top + plotH} x2={pad.left + plotW} y2={pad.top + plotH} stroke="rgba(255,255,255,0.08)" />

              <text x={pad.left - 4} y={pad.top + 3} textAnchor="end" fill="#64748b" fontSize={8.5} className="font-data">
                {max.toFixed(s.decimals === 0 ? 0 : 1)}
              </text>
              <text x={pad.left - 4} y={pad.top + plotH} textAnchor="end" fill="#64748b" fontSize={8.5} className="font-data">
                {min.toFixed(s.decimals === 0 ? 0 : 1)}
              </text>

              <path d={basePath} fill="none" stroke="rgba(148,163,184,0.6)" strokeWidth={1.2} strokeDasharray="3 3" />
              <path d={yrPath} fill="none" stroke={s.color} strokeWidth={1.9} strokeLinejoin="round" />

              {[0, 3, 6, 9, 11].map((mIdx) => (
                <text key={mIdx} x={xAt(mIdx)} y={h - 5} textAnchor="middle" fill="#64748b" fontSize={8.5}>
                  {months[mIdx].slice(0, 3)}
                </text>
              ))}

              {hMonth !== null && (
                <g>
                  <line x1={xAt(hMonth)} y1={pad.top} x2={xAt(hMonth)} y2={pad.top + plotH} stroke="rgba(255,255,255,0.25)" />
                  <circle cx={xAt(hMonth)} cy={yAt(s.yearValues[hMonth])} r={3} fill={s.color} stroke="#0b1018" strokeWidth={1} />
                </g>
              )}
            </svg>

            <div className="flex items-center justify-between text-[10px] mt-1 font-data text-slate-400">
              {hMonth !== null ? (
                <>
                  <span className="text-slate-200">{months[hMonth]}</span>
                  <span>
                    <span style={{ color: s.color }}>{s.yearValues[hMonth].toFixed(s.decimals)}</span>
                    <span className="mx-1">/</span>
                    <span>{s.baseline[hMonth].toFixed(s.decimals)}</span>
                  </span>
                </>
              ) : (
                <>
                  <span>{t.timeseries.baseline}</span>
                  <span style={{ color: s.color }}>{selectedYear}</span>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
