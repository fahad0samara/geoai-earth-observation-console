'use client';

import React from 'react';
import { Lang, formatMonthLabel } from '@/lib/i18n';

interface BrushSliderProps {
  months: string[];
  values: number[];
  startIdx: number;
  endIdx: number;
  onChange: (start: number, end: number) => void;
  lang: Lang;
  accentColor: string;
}

export default function BrushSlider({
  months,
  values,
  startIdx,
  endIdx,
  onChange,
  lang,
  accentColor,
}: BrushSliderProps) {
  const w = 760;
  const h = 44;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.001, max - min);

  const lineD = values
    .map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * w;
      const y = 6 + (1 - (v - min) / span) * (h - 12);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const leftPct = (startIdx / Math.max(1, months.length - 1)) * 100;
  const rightPct = (endIdx / Math.max(1, months.length - 1)) * 100;

  return (
    <div className="space-y-2">
      <div className="relative h-[44px] rounded-lg bg-[#080d14] border border-white/[0.08] overflow-hidden">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full block" preserveAspectRatio="none">
          <path d={lineD} fill="none" stroke="rgba(148,163,184,0.35)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        </svg>

        {/* Active window highlight */}
        <div
          className="absolute inset-y-0 pointer-events-none border-x"
          style={{
            left: `${leftPct}%`,
            width: `${Math.max(2, rightPct - leftPct)}%`,
            backgroundColor: `${accentColor}1c`,
            borderColor: `${accentColor}99`,
          }}
        />
      </div>

      {/* Dual accessible range sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
        <label className="flex items-center gap-2 text-[11px] text-slate-400">
          <span className="w-10 shrink-0 uppercase tracking-[0.06em]">From</span>
          <input
            type="range"
            min={0}
            max={Math.max(0, endIdx - 5)}
            value={startIdx}
            onChange={(e) => onChange(Number(e.target.value), endIdx)}
            className="flex-1 accent-cyan-400 cursor-pointer"
          />
          <span className="font-data text-slate-200 w-16 text-end">{formatMonthLabel(months[startIdx], lang, true)}</span>
        </label>
        <label className="flex items-center gap-2 text-[11px] text-slate-400">
          <span className="w-10 shrink-0 uppercase tracking-[0.06em]">To</span>
          <input
            type="range"
            min={Math.min(months.length - 1, startIdx + 5)}
            max={months.length - 1}
            value={endIdx}
            onChange={(e) => onChange(startIdx, Number(e.target.value))}
            className="flex-1 accent-cyan-400 cursor-pointer"
          />
          <span className="font-data text-slate-200 w-16 text-end">{formatMonthLabel(months[endIdx], lang, true)}</span>
        </label>
      </div>
    </div>
  );
}
