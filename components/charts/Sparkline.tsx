'use client';

import React, { useId, useMemo, useState } from 'react';
import { Lang, formatMonthLabel } from '@/lib/i18n';

export interface SparkPoint {
  date: string;
  value: number;
}

interface SparklineProps {
  points: SparkPoint[];
  stroke: string;
  height?: number;
  decimals?: number;
  unitSuffix?: string;
  lang: Lang;
  onHoverPoint?: (pt: SparkPoint | null) => void;
}

export default function Sparkline({
  points,
  stroke,
  height = 38,
  decimals = 2,
  unitSuffix = '',
  lang,
  onHoverPoint,
}: SparklineProps) {
  const gradId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const w = 220;
  const padTop = 10;
  const padBottom = 6;
  const padX = 4;

  const stats = useMemo(() => {
    if (points.length < 2) return null;
    let minVal = points[0].value;
    let maxVal = points[0].value;
    let minIdx = 0;
    let maxIdx = 0;
    for (let i = 1; i < points.length; i++) {
      const v = points[i].value;
      if (v < minVal) {
        minVal = v;
        minIdx = i;
      }
      if (v > maxVal) {
        maxVal = v;
        maxIdx = i;
      }
    }
    const span = Math.max(0.0001, maxVal - minVal);
    const coords = points.map((p, i) => {
      const x = padX + (i / (points.length - 1)) * (w - padX * 2);
      const y = padTop + (1 - (p.value - minVal) / span) * (height - padTop - padBottom);
      return { x, y, ...p };
    });
    const lineD = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(' ');
    const areaD = `${lineD} L${coords[coords.length - 1].x.toFixed(1)},${height} L${coords[0].x.toFixed(1)},${height} Z`;
    return { coords, lineD, areaD, minIdx, maxIdx, minVal, maxVal };
  }, [points, height]);

  if (!stats) return null;

  const { coords, lineD, areaD, minIdx, maxIdx, minVal, maxVal } = stats;
  const fmt = (v: number) => `${v.toFixed(decimals)}${unitSuffix}`;
  const minPt = coords[minIdx];
  const maxPt = coords[maxIdx];
  const hovPt = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div
      className="relative w-full leading-none select-none"
      style={{ height }}
      onMouseLeave={() => {
        setHoverIdx(null);
        onHoverPoint?.(null);
      }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const rel = (e.clientX - rect.left) / Math.max(1, rect.width);
        const idx = Math.max(0, Math.min(points.length - 1, Math.round(rel * (points.length - 1))));
        setHoverIdx(idx);
        onHoverPoint?.(points[idx]);
      }}
    >
      <svg
        viewBox={`0 0 ${w} ${height}`}
        className="w-full h-full block cursor-crosshair"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.30" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaD} fill={`url(#${gradId})`} />
        {/* Actual monthly polyline — crisp sharp segments, no fake sine smoothing */}
        <path
          d={lineD}
          fill="none"
          stroke={stroke}
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="miter"
        />

        {/* Hover crosshair */}
        {hovPt && (
          <line
            x1={hovPt.x}
            y1={0}
            x2={hovPt.x}
            y2={height}
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1"
            strokeDasharray="2 2"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>

      {/* Non-distorted overlay markers (min/max dots + hover dot + direct labels) */}
      <div className="pointer-events-none absolute inset-0">
        {/* Min marker */}
        <span
          className="absolute w-[5px] h-[5px] rounded-full bg-rose-400 border border-[#0b1018] -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${(minPt.x / w) * 100}%`, top: `${(minPt.y / height) * 100}%` }}
        />
        {hoverIdx === null && (
          <span
            className="absolute text-[9px] leading-none font-data text-rose-200/90 px-1 py-[1px] rounded bg-[#070b11]/80 whitespace-nowrap"
            style={{
              left: minPt.x > w * 0.68 ? undefined : `${Math.max(2, (minPt.x / w) * 100)}%`,
              right: minPt.x > w * 0.68 ? `${Math.max(2, ((w - minPt.x) / w) * 100)}%` : undefined,
              bottom: '1px',
            }}
          >
            min {fmt(minVal)}
          </span>
        )}

        {/* Max marker */}
        <span
          className="absolute w-[5px] h-[5px] rounded-full bg-emerald-300 border border-[#0b1018] -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${(maxPt.x / w) * 100}%`, top: `${(maxPt.y / height) * 100}%` }}
        />
        {hoverIdx === null && (
          <span
            className="absolute text-[9px] leading-none font-data text-emerald-200/90 px-1 py-[1px] rounded bg-[#070b11]/80 whitespace-nowrap"
            style={{
              left: maxPt.x > w * 0.68 ? undefined : `${Math.max(2, (maxPt.x / w) * 100)}%`,
              right: maxPt.x > w * 0.68 ? `${Math.max(2, ((w - maxPt.x) / w) * 100)}%` : undefined,
              top: '1px',
            }}
          >
            max {fmt(maxVal)}
          </span>
        )}

        {/* Hover active dot & compact inline tooltip */}
        {hovPt && (
          <>
            <span
              className="absolute w-[7px] h-[7px] rounded-full border border-[#0b1018] -translate-x-1/2 -translate-y-1/2"
              style={{
                left: `${(hovPt.x / w) * 100}%`,
                top: `${(hovPt.y / height) * 100}%`,
                backgroundColor: stroke,
              }}
            />
            <span
              className="absolute top-0 z-10 text-[9.5px] leading-none font-data text-slate-50 px-1.5 py-0.5 rounded bg-[#0a1019]/95 border border-white/20 shadow whitespace-nowrap"
              style={{
                left: hovPt.x > w * 0.55 ? undefined : `calc(${(hovPt.x / w) * 100}% + 5px)`,
                right: hovPt.x > w * 0.55 ? `calc(${((w - hovPt.x) / w) * 100}% + 5px)` : undefined,
              }}
            >
              {formatMonthLabel(hovPt.date, lang, true)} · {fmt(hovPt.value)}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
