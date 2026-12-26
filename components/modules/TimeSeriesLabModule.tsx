'use client';

import React, { useMemo, useState } from 'react';
import TimeSeriesChart from '@/components/charts/TimeSeriesChart';
import BrushSlider from '@/components/charts/BrushSlider';
import SeasonalitySmallMultiples from '@/components/charts/SeasonalitySmallMultiples';
import { GOV_BY_ID, GovernorateId } from '@/lib/geo/syria';
import { ALL_MONTHS, getMonthlySeries, getTrendStats } from '@/lib/data/seed';
import { Lang, STRINGS } from '@/lib/i18n';

interface TimeSeriesLabModuleProps {
  lang: Lang;
  date: string;
  selectedGovId: GovernorateId | null;
  onSelectDate: (date: string) => void;
}

type TsMetric = 'ndvi' | 'rainfall' | 'lst' | 'soilMoisture';

const METRIC_META: Record<TsMetric, { color: string; unit: string; decimals: number }> = {
  ndvi: { color: '#10b981', unit: 'idx', decimals: 3 },
  rainfall: { color: '#38bdf8', unit: 'mm', decimals: 1 },
  lst: { color: '#f59e0b', unit: '°C', decimals: 1 },
  soilMoisture: { color: '#22d3ee', unit: '%', decimals: 1 },
};

export default function TimeSeriesLabModule({
  lang,
  date,
  selectedGovId,
  onSelectDate,
}: TimeSeriesLabModuleProps) {
  const t = STRINGS[lang];
  const [metric, setMetric] = useState<TsMetric>('ndvi');
  const [range, setRange] = useState<[number, number]>([0, ALL_MONTHS.length - 1]);
  const [showShading, setShowShading] = useState(true);

  const fullSeries = useMemo(() => getMonthlySeries(selectedGovId), [selectedGovId]);

  const sliced = useMemo(
    () => fullSeries.slice(range[0], range[1] + 1),
    [fullSeries, range]
  );

  const meta = METRIC_META[metric];

  const chartData = useMemo(
    () =>
      sliced.map((p) => ({
        date: p.date,
        observed: p[metric],
        baseline: p.baseline[metric],
      })),
    [sliced, metric]
  );

  const stats = useMemo(() => {
    const vals = sliced.map((p) => p[metric]);
    // Approximate drought months using soil moisture/rainfall anomaly proxy
    const droughtProxy = sliced.map((p) =>
      (p.ndvi - p.baseline.ndvi) < -0.045 || (p.rainfall < p.baseline.rainfall * 0.65 && p.baseline.rainfall > 10)
        ? -1.4
        : 0.2
    );
    return getTrendStats(vals, droughtProxy);
  }, [sliced, metric]);

  const selectedYear = Number(date.split('-')[0]);

  const seasonalData = useMemo(() => {
    const metrics: Array<{ id: TsMetric; label: string; color: string; unit: string; decimals: number }> = [
      { id: 'ndvi', label: t.timeseries.metricNdvi, ...METRIC_META.ndvi },
      { id: 'rainfall', label: t.timeseries.metricRainfall, ...METRIC_META.rainfall },
      { id: 'lst', label: t.timeseries.metricLst, ...METRIC_META.lst },
      { id: 'soilMoisture', label: t.timeseries.metricSoil, ...METRIC_META.soilMoisture },
    ];
    return metrics.map((m) => {
      const yrRows = fullSeries.filter((r) => r.date.startsWith(`${selectedYear}-`));
      const baseline = yrRows.map((r) => r.baseline[m.id]);
      const yearValues = yrRows.map((r) => r[m.id]);
      return { ...m, baseline, yearValues };
    });
  }, [fullSeries, selectedYear, t]);

  const scopeName = selectedGovId
    ? lang === 'ar'
      ? GOV_BY_ID[selectedGovId].nameAr
      : GOV_BY_ID[selectedGovId].nameEn
    : t.regionAll;

  return (
    <div className="space-y-4">
      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.timeseries.statsMean, value: `${stats.mean.toFixed(meta.decimals)} ${meta.unit}` },
          {
            label: t.timeseries.statsSlope,
            value: `${stats.slopePerYear >= 0 ? '+' : ''}${stats.slopePerYear.toFixed(meta.decimals === 3 ? 3 : 2)} ${meta.unit}${t.timeseries.perYear}`,
            tone: stats.slopePerYear >= 0 ? 'text-emerald-300' : 'text-amber-300',
          },
          {
            label: t.timeseries.statsRange,
            value: `${stats.min.toFixed(meta.decimals === 3 ? 2 : 1)} / ${stats.max.toFixed(meta.decimals === 3 ? 2 : 1)}`,
          },
          {
            label: t.timeseries.statsDrought,
            value: `${stats.droughtMonths} ${t.timeseries.monthsUnit}`,
            tone: stats.droughtMonths >= 10 ? 'text-rose-300' : 'text-slate-100',
          },
        ].map((st) => (
          <div key={st.label} className="hud-panel px-4 py-3">
            <div className="text-[11px] uppercase tracking-[0.08em] text-slate-400">{st.label}</div>
            <div className={`mt-1 text-[20px] font-data font-semibold ${st.tone ?? 'text-slate-100'}`}>
              {st.value}
            </div>
          </div>
        ))}
      </div>

      {/* Main Multi-line Chart Panel */}
      <div className="hud-panel p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium">
              {scopeName}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-[11px] font-data text-slate-400">2020–2026</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.06]">
              {(['ndvi', 'rainfall', 'lst', 'soilMoisture'] as TsMetric[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMetric(m)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    metric === m
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {t.layers[m]}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowShading((v) => !v)}
              className={`px-2.5 py-1 rounded-md text-[11px] border transition-colors ${
                showShading
                  ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                  : 'bg-white/[0.02] border-white/10 text-slate-400'
              }`}
            >
              {lang === 'ar' ? 'تظليل الشذوذ' : 'Anomaly shading'}
            </button>
          </div>
        </div>

        <TimeSeriesChart
          data={chartData}
          lang={lang}
          unit={meta.unit}
          decimals={meta.decimals}
          primaryColor={meta.color}
          primaryLabel={t.timeseries.observed}
          baselineLabel={t.timeseries.baseline}
          selectedDate={date}
          onSelectDate={onSelectDate}
          showAnomalyShading={showShading}
          height={290}
        />

        {/* Quick Legend + Anomaly explanation */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-0.5 rounded" style={{ backgroundColor: meta.color }} />
              {t.timeseries.observed}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-0.5 border-t border-dashed border-slate-400" />
              {t.timeseries.baseline}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/30" />
              {t.timeseries.aboveBaseline}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/30" />
              {t.timeseries.belowBaseline}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {[
              { label: '2020–26', start: 0, end: 83 },
              { label: '2021–23', start: 12, end: 47 },
              { label: '2024–26', start: 48, end: 83 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setRange([p.start, p.end])}
                className="px-2 py-0.5 rounded border border-white/10 text-[10px] font-data text-slate-300 hover:bg-white/[0.06]"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Brush Range */}
        <div className="pt-3 border-t border-white/[0.07]">
          <div className="text-[11px] uppercase tracking-[0.08em] text-slate-400 mb-2">
            {t.timeseries.brushLabel}
          </div>
          <BrushSlider
            months={ALL_MONTHS}
            values={fullSeries.map((p) => p[metric])}
            startIdx={range[0]}
            endIdx={range[1]}
            onChange={(s, e) => setRange([s, e])}
            lang={lang}
            accentColor={meta.color}
          />
        </div>
      </div>

      {/* Seasonality Small Multiples */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium">
            {t.timeseries.seasonality}
          </h3>
          <span className="text-[11px] font-data text-slate-400">
            {t.timeseries.selectedYear}: {selectedYear} vs {t.timeseries.baseline}
          </span>
        </div>
        <SeasonalitySmallMultiples series={seasonalData} lang={lang} selectedYear={selectedYear} />
      </div>
    </div>
  );
}
