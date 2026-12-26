'use client';

import React, { useState } from 'react';
import { Columns2, Eye, Grid3X3, Waves } from 'lucide-react';
import SyriaMap from '@/components/map/SyriaMap';
import { GOV_BY_ID, GovernorateId } from '@/lib/geo/syria';
import { LAYER_SPECS, LayerKey, buildGradientCss } from '@/lib/data/ramps';
import { ALL_MONTHS, getBaseline, getLayerValue, getRecord } from '@/lib/data/seed';
import { Lang, STRINGS, formatMonthLabel } from '@/lib/i18n';

interface MapExplorerModuleProps {
  lang: Lang;
  date: string;
  layer: LayerKey;
  selectedGovId: GovernorateId | null;
  onSelectGov: (id: GovernorateId | null) => void;
  onSelectLayer: (l: LayerKey) => void;
}

const ALL_LAYERS: LayerKey[] = [
  'trueColor',
  'ndvi',
  'ndwi',
  'lst',
  'rainfall',
  'soilMoisture',
];

export default function MapExplorerModule({
  lang,
  date,
  layer,
  selectedGovId,
  onSelectGov,
  onSelectLayer,
}: MapExplorerModuleProps) {
  const t = STRINGS[lang];
  const spec = LAYER_SPECS[layer];
  const [opacity, setOpacity] = useState(0.92);
  const [showRivers, setShowRivers] = useState(true);
  const [showGraticule, setShowGraticule] = useState(true);
  const [compareOn, setCompareOn] = useState(false);
  const [compareDate, setCompareDate] = useState('2021-04');

  const selectedGov = selectedGovId ? GOV_BY_ID[selectedGovId] : null;
  const selectedRec = selectedGovId ? getRecord(date, selectedGovId) : null;
  const selectedBase = selectedGovId ? getBaseline(selectedGovId, Number(date.split('-')[1])) : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* Left Control Column */}
      <aside className="lg:col-span-3 hud-panel p-4 flex flex-col gap-5">
        <div>
          <h2 className="text-[11px] uppercase tracking-[0.08em] text-slate-400 font-medium mb-2.5">
            {t.layerLabel}
          </h2>
          <div className="space-y-1.5">
            {ALL_LAYERS.map((l) => {
              const active = layer === l;
              return (
                <button
                  key={l}
                  type="button"
                  onClick={() => onSelectLayer(l)}
                  className={`w-full text-start px-3 py-2 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    active
                      ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-100'
                      : 'bg-white/[0.02] border-white/[0.06] text-slate-300 hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className="w-5 h-2 rounded-[2px] border border-white/20 shrink-0"
                        style={{ background: buildGradientCss(LAYER_SPECS[l].stops) }}
                        aria-hidden="true"
                      />
                      <span className="text-[13px] font-medium truncate">{t.layers[l]}</span>
                    </span>
                    <span className="font-data text-[10px] text-slate-400 shrink-0">
                      {l === 'ndvi' || l === 'ndwi' ? '' : LAYER_SPECS[l].unit}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{t.layerDesc[l]}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Opacity Slider */}
        <div className="pt-4 border-t border-white/[0.07]">
          <div className="flex items-center justify-between text-[11px] mb-2">
            <span className="inline-flex items-center gap-1.5 uppercase tracking-[0.08em] text-slate-400">
              <Eye className="w-3.5 h-3.5" />
              {t.explorer.opacity}
            </span>
            <span className="font-data text-slate-200">{Math.round(opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.25}
            max={1}
            step={0.01}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </div>

        {/* Overlay Toggles */}
        <div className="pt-4 border-t border-white/[0.07] space-y-2">
          <button
            type="button"
            onClick={() => setShowRivers((v) => !v)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-[12px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              showRivers
                ? 'bg-sky-500/15 border-sky-400/35 text-sky-200'
                : 'bg-white/[0.02] border-white/[0.06] text-slate-400'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Waves className="w-3.5 h-3.5" />
              {t.explorer.rivers}
            </span>
            <span className="font-data text-[10px]">{showRivers ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGraticule((v) => !v)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-[12px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              showGraticule
                ? 'bg-white/[0.08] border-white/20 text-slate-100'
                : 'bg-white/[0.02] border-white/[0.06] text-slate-400'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Grid3X3 className="w-3.5 h-3.5" />
              {t.explorer.graticule}
            </span>
            <span className="font-data text-[10px]">{showGraticule ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Before / After Swipe Compare */}
        <div className="pt-4 border-t border-white/[0.07] space-y-2.5">
          <div className="text-[11px] uppercase tracking-[0.08em] text-slate-400 font-medium inline-flex items-center gap-1.5">
            <Columns2 className="w-3.5 h-3.5" />
            {t.explorer.compare}
          </div>
          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.06]">
            <button
              type="button"
              onClick={() => setCompareOn(false)}
              className={`py-1.5 rounded-md text-[11px] font-medium transition-colors ${
                !compareOn ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.explorer.compareOff}
            </button>
            <button
              type="button"
              onClick={() => setCompareOn(true)}
              className={`py-1.5 rounded-md text-[11px] font-medium transition-colors ${
                compareOn ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.explorer.compareOn}
            </button>
          </div>

          {compareOn && (
            <label className="block text-[11px] text-slate-400">
              <span className="block mb-1">{t.explorer.compareDate}</span>
              <select
                value={compareDate}
                onChange={(e) => setCompareDate(e.target.value)}
                className="w-full rounded-lg bg-[#090e16] border border-white/15 px-2.5 py-1.5 text-[12px] font-data text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {ALL_MONTHS.map((ym) => (
                  <option key={ym} value={ym}>
                    {formatMonthLabel(ym, lang)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {/* Selected Governorate Summary */}
        <div className="pt-4 border-t border-white/[0.07] mt-auto">
          {selectedGov && selectedRec && selectedBase ? (
            <div className="space-y-2 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-cyan-200">
                  {lang === 'ar' ? selectedGov.nameAr : selectedGov.nameEn}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectGov(null)}
                  className="text-[11px] text-slate-400 hover:text-slate-200 underline underline-offset-2"
                >
                  {t.clearFilter}
                </button>
              </div>
              <div className="flex justify-between font-data text-slate-300">
                <span className="text-slate-400">{t.layers[layer]}</span>
                <span>
                  {getLayerValue(selectedRec, layer).toFixed(spec.decimals)} {spec.unit}
                </span>
              </div>
              <div className="flex justify-between font-data text-slate-300">
                <span className="text-slate-400">{t.explorer.anomaly}</span>
                <span
                  className={
                    getLayerValue(selectedRec, layer) - selectedBase[layer] >= 0
                      ? 'text-emerald-300'
                      : 'text-amber-300'
                  }
                >
                  {getLayerValue(selectedRec, layer) - selectedBase[layer] >= 0 ? '+' : ''}
                  {(getLayerValue(selectedRec, layer) - selectedBase[layer]).toFixed(spec.decimals)}
                </span>
              </div>
              <div className="flex justify-between font-data text-slate-400 text-[11px]">
                <span>{t.explorer.area}</span>
                <span>{selectedGov.areaKm2.toLocaleString()} km²</span>
              </div>
            </div>
          ) : (
            <p className="text-[12px] text-slate-400 leading-relaxed">{t.explorer.clickHint}</p>
          )}
        </div>
      </aside>

      {/* Main Interactive Viewport */}
      <div className="lg:col-span-9 hud-panel overflow-hidden flex flex-col">
        <SyriaMap
          lang={lang}
          date={date}
          layer={layer}
          selectedGovId={selectedGovId}
          onSelectGov={onSelectGov}
          opacity={opacity}
          showRivers={showRivers}
          showGraticule={showGraticule}
          compareDate={compareOn ? compareDate : null}
          minHeightClass="min-h-[540px] lg:min-h-[640px] h-full"
        />
      </div>
    </div>
  );
}
