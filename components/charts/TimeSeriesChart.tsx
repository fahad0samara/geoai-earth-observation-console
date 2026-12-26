'use client';

import React, { useId, useMemo, useState } from 'react';
import { Lang, formatMonthLabel } from '@/lib/i18n';

export interface TimeSeriesPoint {
  date: string;
  observed: number;
  baseline: number;
  secondary?: number;
}

interface TimeSeriesChartProps {
  data: TimeSeriesPoint[];
  lang: Lang;
  unit: string;
  decimals?: number;
  primaryColor: string;
  secondaryColor?: string;
  primaryLabel: string;
  baselineLabel: string;
  secondaryLabel?: string;
  height?: number;
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
  showAnomalyShading?: boolean;
}

export default function TimeSeriesChart({
  data,
  lang,
  unit,
  decimals = 2,
  primaryColor,
  primaryLabel,
  baselineLabel,
  height = 280,
  selectedDate,
  onSelectDate,
  showAnomalyShading = true,
}: TimeSeriesChartProps) {
  const uid = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const pad = { top: 22, right: 56, bottom: 32, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { minY, maxY, ticks } = useMemo(() => {
    const all = data.flatMap((d) => [d.observed, d.baseline]);
    const rawMin = Math.min(...all);
    const rawMax = Math.max(...all);
    const span = Math.max(0.01, rawMax - rawMin);
    const lo = rawMin - span * 0.14;
    const hi = rawMax + span * 0.14;
    const stepCount = 4;
    const tks = Array.from({ length: stepCount + 1 }, (_, i) => lo + ((hi - lo) * i) / stepCount);
    return { minY: lo, maxY: hi, ticks: tks };
  }, [data]);

  const anomalyPolygons = useMemo(() => {
    if (!showAnomalyShading || data.length < 2) return [];
    const spanY = Math.max(0.0001, maxY - minY);
    const getX = (i: number) => pad.left + (i / Math.max(1, data.length - 1)) * plotW;
    const getY = (v: number) => pad.top + (1 - (v - minY) / spanY) * plotH;
    const segs: Array<{ path: string; positive: boolean }> = [];
    for (let i = 0; i < data.length - 1; i++) {
      const x1 = getX(i);
      const x2 = getX(i + 1);
      const o1 = getY(data[i].observed);
      const o2 = getY(data[i + 1].observed);
      const b1 = getY(data[i].baseline);
      const b2 = getY(data[i + 1].baseline);
      const avgDiff =
        (data[i].observed - data[i].baseline + (data[i + 1].observed - data[i + 1].baseline)) / 2;
      segs.push({
        positive: avgDiff >= 0,
        path: `M${x1.toFixed(1)},${o1.toFixed(1)} L${x2.toFixed(1)},${o2.toFixed(1)} L${x2.toFixed(1)},${b2.toFixed(1)} L${x1.toFixed(1)},${b1.toFixed(1)} Z`,
      });
    }
    return segs;
  }, [data, minY, maxY, showAnomalyShading, pad.left, pad.top, plotW, plotH]);

  if (data.length < 2) {
    return (
      <div className="h-[240px] flex items-center justify-center text-[13px] text-slate-400">
        No time-series points in range.
      </div>
    );
  }

  const xAt = (i: number) => pad.left + (i / Math.max(1, data.length - 1)) * plotW;
  const yAt = (v: number) => pad.top + (1 - (v - minY) / Math.max(0.0001, maxY - minY)) * plotH;

  const obsPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(d.observed).toFixed(1)}`)
    .join(' ');
  const basePath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(d.baseline).toFixed(1)}`)
    .join(' ');
  const areaPath = `${obsPath} L${xAt(data.length - 1).toFixed(1)},${(pad.top + plotH).toFixed(1)} L${pad.left},${(pad.top + plotH).toFixed(1)} Z`;

  // X-axis labels evenly spaced (~6-8 ticks)
  const xStep = Math.max(1, Math.ceil(data.length / 7));
  const xLabels = data
    .map((d, i) => ({ d, i }))
    .filter(({ i }) => i % xStep === 0 || i === data.length - 1);

  const selIdx = selectedDate ? data.findIndex((d) => d.date === selectedDate) : -1;
  const activeIdx = hoverIdx !== null ? hoverIdx : selIdx >= 0 ? selIdx : null;
  const lastPoint = data[data.length - 1];

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block select-none"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const sx = ((e.clientX - rect.left) / rect.width) * width;
          const rel = (sx - pad.left) / plotW;
          const idx = Math.max(0, Math.min(data.length - 1, Math.round(rel * (data.length - 1))));
          setHoverIdx(idx);
        }}
        onClick={() => {
          if (hoverIdx !== null && onSelectDate) {
            onSelectDate(data[hoverIdx].date);
          }
        }}
      >
        <defs>
          <linearGradient id={`${uid}-area`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={primaryColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={primaryColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines + Y ticks */}
        {ticks.map((tk, i) => {
          const y = yAt(tk);
          return (
            <g key={i}>
              <line x1={pad.left} y1={y} x2={pad.left + plotW} y2={y} stroke="rgba(255,255,255,0.06)" />
              <text x={pad.left - 8} y={y + 3.5} textAnchor="end" fill="#94a3b8" fontSize={10.5} className="font-data">
                {tk.toFixed(decimals === 0 ? 0 : Math.min(2, decimals))}
              </text>
            </g>
          );
        })}

        {/* Area fill under observed */}
        <path d={areaPath} fill={`url(#${uid}-area)`} />

        {/* Anomaly vs baseline shading */}
        {anomalyPolygons.map((s, i) => (
          <path
            key={i}
            d={s.path}
            fill={s.positive ? 'rgba(16,185,129,0.20)' : 'rgba(244,63,94,0.20)'}
          />
        ))}

        {/* Baseline climatology curve */}
        <path
          d={basePath}
          fill="none"
          stroke="rgba(148,163,184,0.68)"
          strokeWidth={1.3}
          strokeDasharray="4 4"
        />

        {/* Observed curve */}
        <path
          d={obsPath}
          fill="none"
          stroke={primaryColor}
          strokeWidth={2.2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Direct end labels */}
        <text
          x={pad.left + plotW + 6}
          y={yAt(lastPoint.observed) + 3}
          fill={primaryColor}
          fontSize={10.5}
          fontWeight={600}
          className="font-data"
        >
          {lastPoint.observed.toFixed(decimals)}
        </text>
        {Math.abs(yAt(lastPoint.observed) - yAt(lastPoint.baseline)) > 14 && (
          <text
            x={pad.left + plotW + 6}
            y={yAt(lastPoint.baseline) + 3}
            fill="#94a3b8"
            fontSize={10}
            className="font-data"
          >
            {lastPoint.baseline.toFixed(decimals)}
          </text>
        )}

        {/* X axis ticks */}
        {xLabels.map(({ d, i }) => (
          <text
            key={d.date}
            x={xAt(i)}
            y={height - 10}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize={10.5}
            className="font-data"
          >
            {formatMonthLabel(d.date, lang, true)}
          </text>
        ))}

        {/* Selected date marker */}
        {selIdx >= 0 && (
          <line
            x1={xAt(selIdx)}
            y1={pad.top}
            x2={xAt(selIdx)}
            y2={pad.top + plotH}
            stroke="rgba(34,211,238,0.45)"
            strokeWidth={1.2}
            strokeDasharray="2 3"
          />
        )}

        {/* Hover crosshair */}
        {activeIdx !== null && (
          <g>
            <line
              x1={xAt(activeIdx)}
              y1={pad.top}
              x2={xAt(activeIdx)}
              y2={pad.top + plotH}
              stroke="rgba(255,255,255,0.28)"
              strokeWidth={1}
            />
            <circle
              cx={xAt(activeIdx)}
              cy={yAt(data[activeIdx].baseline)}
              r={3}
              fill="#94a3b8"
              stroke="#0b1018"
              strokeWidth={1.2}
            />
            <circle
              cx={xAt(activeIdx)}
              cy={yAt(data[activeIdx].observed)}
              r={4.2}
              fill={primaryColor}
              stroke="#0b1018"
              strokeWidth={1.5}
            />
          </g>
        )}
      </svg>

      {/* Interactive tooltip */}
      {hoverIdx !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 rounded-[10px] bg-[#0a0f17]/95 border border-white/15 px-3 py-2 text-[11px] shadow-xl backdrop-blur-sm min-w-[170px]"
          style={{
            left: hoverIdx > data.length * 0.65 ? undefined : `calc(${(hoverIdx / data.length) * 100}% + 12px)`,
            right: hoverIdx > data.length * 0.65 ? `calc(${((data.length - hoverIdx) / data.length) * 100}% + 12px)` : undefined,
          }}
        >
          <div className="font-semibold text-slate-100 mb-1">
            {formatMonthLabel(data[hoverIdx].date, lang)}
          </div>
          <div className="flex justify-between gap-4 font-data">
            <span className="text-slate-400">{primaryLabel}</span>
            <span style={{ color: primaryColor }} className="font-semibold">
              {data[hoverIdx].observed.toFixed(decimals)} {unit}
            </span>
          </div>
          <div className="flex justify-between gap-4 font-data">
            <span className="text-slate-400">{baselineLabel}</span>
            <span className="text-slate-200">{data[hoverIdx].baseline.toFixed(decimals)} {unit}</span>
          </div>
          <div className="flex justify-between gap-4 font-data pt-1 mt-1 border-t border-white/10">
            <span className="text-slate-400">Δ</span>
            <span className={data[hoverIdx].observed >= data[hoverIdx].baseline ? 'text-emerald-300' : 'text-rose-300'}>
              {data[hoverIdx].observed >= data[hoverIdx].baseline ? '+' : ''}
              {(data[hoverIdx].observed - data[hoverIdx].baseline).toFixed(decimals)} {unit}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
