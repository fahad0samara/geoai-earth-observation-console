'use client';

import React from 'react';
import Sparkline, { SparkPoint } from '@/components/charts/Sparkline';
import { Lang } from '@/lib/i18n';

export interface KpiCardItem {
  id: string;
  label: string;
  valuePrefix?: string;
  value: string;
  unit?: string;
  delta: string;
  deltaArrow: '↑' | '↓' | '→';
  deltaTooltip: string;
  deltaTone: 'good' | 'warn' | 'bad' | 'neutral';
  sparkPoints: SparkPoint[];
  sparkColor: string;
  sparkDecimals: number;
  sparkUnitSuffix?: string;
}

const DELTA_STYLES: Record<KpiCardItem['deltaTone'], string> = {
  good: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  warn: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  bad: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  neutral: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

export default function KpiStrip({
  items,
  lang,
}: {
  items: KpiCardItem[];
  lang: Lang;
}) {
  return (
    <section
      aria-label="Key telemetry indicators"
      className="grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,170px),1fr))]"
    >
      {items.map((item, idx) => (
        <div
          key={item.id}
          className="hud-panel hud-panel-interactive h-[96px] max-h-[100px] min-w-0 flex flex-col justify-between overflow-hidden animate-fade-up"
          style={{ animationDelay: `${idx * 40}ms` }}
        >
          <div className="px-3 sm:px-3.5 pt-2.5 flex items-start justify-between gap-1.5 min-w-0">
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[10.5px] uppercase tracking-[0.06em] text-slate-400 font-medium truncate">
                {item.label}
              </div>
              <div className="mt-1 flex items-baseline gap-1 whitespace-nowrap">
                {item.valuePrefix && (
                  <span className="text-[12px] font-medium text-slate-400 tracking-wide">
                    {item.valuePrefix}
                  </span>
                )}
                <span className="text-[22px] sm:text-[26px] xl:text-[28px] leading-none font-semibold tracking-tight font-data text-slate-50">
                  {item.value}
                </span>
                {item.unit && (
                  <span className="text-[12px] sm:text-[13px] leading-none font-data text-slate-300 font-medium">
                    {item.unit}
                  </span>
                )}
              </div>
            </div>

            <span
              title={item.deltaTooltip}
              aria-label={item.deltaTooltip}
              className={`shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full border text-[10px] font-data font-medium whitespace-nowrap cursor-help ${DELTA_STYLES[item.deltaTone]}`}
            >
              <span aria-hidden="true">{item.deltaArrow}</span>
              <span>{item.delta}</span>
            </span>
          </div>

          <div className="w-full mt-auto leading-none">
            <Sparkline
              points={item.sparkPoints}
              stroke={item.sparkColor}
              height={38}
              decimals={item.sparkDecimals}
              unitSuffix={item.sparkUnitSuffix ?? ''}
              lang={lang}
            />
          </div>
        </div>
      ))}
    </section>
  );
}
