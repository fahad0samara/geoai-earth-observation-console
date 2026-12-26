'use client';

import React, { useMemo, useState } from 'react';
import SyriaMap from '@/components/map/SyriaMap';
import HistogramChart from '@/components/charts/HistogramChart';
import SankeyTransitions from '@/components/charts/SankeyTransitions';
import { GovernorateId } from '@/lib/geo/syria';
import { LAYER_SPECS, LayerKey } from '@/lib/data/ramps';
import { ALL_MONTHS, computeChangeDetection } from '@/lib/data/seed';
import { Lang, STRINGS, formatMonthLabel } from '@/lib/i18n';

interface ChangeDetectionModuleProps {
  lang: Lang;
  layer: LayerKey;
  selectedGovId: GovernorateId | null;
  onSelectGov: (id: GovernorateId | null) => void;
  onSelectLayer: (l: LayerKey) => void;
}

export default function ChangeDetectionModule({
  lang,
  layer,
  selectedGovId,
  onSelectGov,
  onSelectLayer,
}: ChangeDetectionModuleProps) {
  const t = STRINGS[lang];
  const [beforeDate, setBeforeDate] = useState('2021-04');
  const [afterDate, setAfterDate] = useState('2025-04');

  const spec = LAYER_SPECS[layer];

  const detection = useMemo(
    () => computeChangeDetection(beforeDate, afterDate, layer, selectedGovId),
    [beforeDate, afterDate, layer, selectedGovId]
  );

  // Full-Syria delta map for SVG polygon coloring regardless of selection
  const fullMapDetection = useMemo(
    () => computeChangeDetection(beforeDate, afterDate, layer, null),
    [beforeDate, afterDate, layer]
  );

  const changeDeltas = useMemo(() => {
    const out: Partial<Record<GovernorateId, { delta: number; beforeVal: number; afterVal: number }>> = {};
    for (const r of fullMapDetection.rows) {
      out[r.govId] = { delta: r.delta, beforeVal: r.beforeVal, afterVal: r.afterVal };
    }
    return out;
  }, [fullMapDetection]);

  const maxClassHa = Math.max(1, ...detection.classes.map((c) => c.hectares));

  return (
    <div className="space-y-4">
      {/* Two-Date & Layer Picker Bar */}
      <div className="hud-panel p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-[11px] uppercase tracking-[0.08em] text-slate-400">
            <span className="block mb-1">{t.change.beforeDate}</span>
            <select
              value={beforeDate}
              onChange={(e) => setBeforeDate(e.target.value)}
              className="rounded-lg bg-[#090e16] border border-white/15 px-3 py-1.5 text-[13px] font-data text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {ALL_MONTHS.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthLabel(ym, lang)}
                </option>
              ))}
            </select>
          </label>

          <label className="text-[11px] uppercase tracking-[0.08em] text-slate-400">
            <span className="block mb-1">{t.change.afterDate}</span>
            <select
              value={afterDate}
              onChange={(e) => setAfterDate(e.target.value)}
              className="rounded-lg bg-[#090e16] border border-white/15 px-3 py-1.5 text-[13px] font-data text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {ALL_MONTHS.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthLabel(ym, lang)}
                </option>
              ))}
            </select>
          </label>

          <label className="text-[11px] uppercase tracking-[0.08em] text-slate-400">
            <span className="block mb-1">{t.layerLabel}</span>
            <select
              value={layer}
              onChange={(e) => onSelectLayer(e.target.value as LayerKey)}
              className="rounded-lg bg-[#090e16] border border-white/15 px-3 py-1.5 text-[13px] text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {(['ndvi', 'ndwi', 'lst', 'rainfall', 'soilMoisture'] as LayerKey[]).map((l) => (
                <option key={l} value={l}>
                  {t.layers[l]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-data text-slate-400">
          <button
            type="button"
            onClick={() => {
              setBeforeDate('2021-04');
              setAfterDate('2024-04');
            }}
            className="px-2.5 py-1.5 rounded-md border border-white/10 hover:bg-white/[0.06] text-slate-200"
          >
            2021→2024
          </button>
          <button
            type="button"
            onClick={() => {
              setBeforeDate('2024-04');
              setAfterDate('2025-04');
            }}
            className="px-2.5 py-1.5 rounded-md border border-white/10 hover:bg-white/[0.06] text-slate-200"
          >
            2024→2025
          </button>
        </div>
      </div>

      {/* Main Grid: Difference Map + Histogram / Hectares Changed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 hud-panel overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-white/[0.08] flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium">
              {t.change.diffMap}
            </span>
            <span className="font-data text-[11px] text-slate-400">
              {formatMonthLabel(beforeDate, lang, true)} → {formatMonthLabel(afterDate, lang, true)}
            </span>
          </div>
          <div className="flex-1 min-h-[420px]">
            <SyriaMap
              lang={lang}
              date={afterDate}
              layer={layer}
              selectedGovId={selectedGovId}
              onSelectGov={onSelectGov}
              changeMode
              changeDeltas={changeDeltas}
              changeMaxAbs={fullMapDetection.absMax}
              minHeightClass="min-h-[420px] h-full"
            />
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="hud-panel p-4">
            <h3 className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium mb-3">
              {t.change.histogram}
            </h3>
            <HistogramChart
              bins={fullMapDetection.bins}
              absMax={fullMapDetection.absMax}
              unit={spec.unit}
              decimals={spec.decimals}
              lang={lang}
            />
          </div>

          <div className="hud-panel p-4 flex-1">
            <h3 className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium mb-3">
              {t.change.classTitle}
            </h3>
            <div className="space-y-3">
              {detection.classes.map((c) => {
                const widthPct = Math.max(4, (c.hectares / maxClassHa) * 100);
                return (
                  <div key={c.key} className="space-y-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-slate-200">{t.change.classes[c.key]}</span>
                      <span className="font-data text-slate-300">
                        {c.hectares.toLocaleString()} {t.change.hectares}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${widthPct}%`, backgroundColor: c.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Sankey-ish Land-Cover Transitions */}
      <div className="hud-panel p-4">
        <h3 className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium mb-3">
          {t.change.sankeyTitle}
        </h3>
        <SankeyTransitions flows={detection.transitions} lang={lang} />
      </div>
    </div>
  );
}
