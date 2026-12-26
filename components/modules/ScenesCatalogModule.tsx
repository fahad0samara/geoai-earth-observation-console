'use client';

import React, { useMemo, useState } from 'react';
import { Cloud, RotateCcw, Search } from 'lucide-react';
import SyriaMap from '@/components/map/SyriaMap';
import { GOV_BY_ID, GovernorateId } from '@/lib/geo/syria';
import { LayerKey } from '@/lib/data/ramps';
import { SATELLITE_SCENES, SatelliteScene } from '@/lib/data/seed';
import { Lang, STRINGS } from '@/lib/i18n';

interface ScenesCatalogModuleProps {
  lang: Lang;
  date: string;
  layer: LayerKey;
  selectedGovId: GovernorateId | null;
  onSelectGov: (id: GovernorateId | null) => void;
}

export default function ScenesCatalogModule({
  lang,
  date,
  layer,
  selectedGovId,
  onSelectGov,
}: ScenesCatalogModuleProps) {
  const t = STRINGS[lang];
  const [search, setSearch] = useState('');
  const [sensor, setSensor] = useState<'all' | SatelliteScene['sensor']>('all');
  const [maxCloud, setMaxCloud] = useState(50);
  const [hoveredTile, setHoveredTile] = useState<string | null>(null);
  const [pinnedSceneId, setPinnedSceneId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SATELLITE_SCENES.filter((sc) => {
      if (sensor !== 'all' && sc.sensor !== sensor) return false;
      if (sc.cloudPct > maxCloud) return false;
      if (selectedGovId && !sc.govIds.includes(selectedGovId)) return false;
      if (q) {
        const govText = sc.govIds
          .map((id) => `${GOV_BY_ID[id].nameEn} ${GOV_BY_ID[id].nameAr}`)
          .join(' ')
          .toLowerCase();
        if (
          !sc.id.toLowerCase().includes(q) &&
          !sc.tile.toLowerCase().includes(q) &&
          !govText.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [search, sensor, maxCloud, selectedGovId]);

  const activeTiles = useMemo(() => Array.from(new Set(filtered.map((s) => s.tile))), [filtered]);
  const pinnedScene = filtered.find((s) => s.id === pinnedSceneId) || null;
  const highlightedTile = hoveredTile || pinnedScene?.tile || null;

  const resetFilters = () => {
    setSearch('');
    setSensor('all');
    setMaxCloud(100);
    onSelectGov(null);
  };

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="hud-panel p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-[340px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.scenes.searchPlaceholder}
              className="w-full rounded-lg bg-[#090e16] border border-white/15 ps-9 pe-3 py-1.5 text-[13px] text-slate-100 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            />
          </div>

          <select
            value={sensor}
            onChange={(e) => setSensor(e.target.value as typeof sensor)}
            className="rounded-lg bg-[#090e16] border border-white/15 px-3 py-1.5 text-[13px] text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <option value="all">{t.scenes.allSensors}</option>
            <option value="Sentinel-2A">Sentinel-2A (10m)</option>
            <option value="Sentinel-2B">Sentinel-2B (10m)</option>
            <option value="Landsat-8">Landsat-8 (30m)</option>
            <option value="Landsat-9">Landsat-9 (30m)</option>
          </select>

          <label className="flex items-center gap-2 text-[11px] text-slate-300">
            <Cloud className="w-3.5 h-3.5 text-slate-400" />
            <span className="whitespace-nowrap">{t.scenes.maxCloud}</span>
            <input
              type="range"
              min={5}
              max={100}
              value={maxCloud}
              onChange={(e) => setMaxCloud(Number(e.target.value))}
              className="w-24 accent-cyan-400 cursor-pointer"
            />
            <span className="font-data w-9 text-end">{maxCloud}%</span>
          </label>
        </div>

        <span className="font-data text-[12px] text-slate-400 whitespace-nowrap">
          {filtered.length} {t.scenes.resultsCount}
        </span>
      </div>

      {/* Main Split: Scene Table + Footprint Mini-Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 hud-panel overflow-hidden flex flex-col">
          <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="py-16 px-4 text-center space-y-3">
                <p className="text-[13px] text-slate-400">{t.noResults}</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-[12px] font-medium text-cyan-200 hover:bg-cyan-500/25"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.resetFilters}
                </button>
              </div>
            ) : (
              <table className="w-full text-[12px] border-collapse">
                <thead className="sticky top-0 bg-[#0d121a] z-10 border-b border-white/[0.08]">
                  <tr className="text-[10.5px] uppercase tracking-[0.06em] text-slate-400">
                    <th className="py-2.5 px-3 text-start font-medium">{t.scenes.colScene}</th>
                    <th className="py-2.5 px-3 text-start font-medium">{t.scenes.colDate}</th>
                    <th className="py-2.5 px-3 text-start font-medium">{t.scenes.colSensor}</th>
                    <th className="py-2.5 px-3 text-start font-medium">{t.scenes.colTile}</th>
                    <th className="py-2.5 px-3 text-end font-medium">{t.scenes.colCloud}</th>
                    <th className="py-2.5 px-3 text-start font-medium">{t.scenes.colCoverage}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {filtered.map((sc) => {
                    const active = pinnedSceneId === sc.id;
                    return (
                      <tr
                        key={sc.id}
                        onMouseEnter={() => setHoveredTile(sc.tile)}
                        onMouseLeave={() => setHoveredTile(null)}
                        onClick={() => setPinnedSceneId(active ? null : sc.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-cyan-500/12 text-slate-50' : 'hover:bg-white/[0.04] text-slate-200'
                        }`}
                      >
                        <td className="py-2 px-3 font-data text-[11px] whitespace-nowrap">{sc.id}</td>
                        <td className="py-2 px-3 font-data whitespace-nowrap text-slate-300">{sc.date}</td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {sc.sensor}
                          <span className="ms-1 text-[10px] font-data text-slate-500">{sc.resolutionM}m</span>
                        </td>
                        <td className="py-2 px-3 font-data text-cyan-300 whitespace-nowrap">{sc.tile}</td>
                        <td
                          className={`py-2 px-3 text-end font-data whitespace-nowrap ${
                            sc.cloudPct > 35 ? 'text-amber-300' : sc.cloudPct < 10 ? 'text-emerald-300' : 'text-slate-200'
                          }`}
                        >
                          {sc.cloudPct.toFixed(1)}%
                        </td>
                        <td className="py-2 px-3 text-slate-400 truncate max-w-[180px]">
                          {sc.govIds
                            .map((id) => (lang === 'ar' ? GOV_BY_ID[id].nameAr : GOV_BY_ID[id].nameEn))
                            .join(', ')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Footprint Mini-Map */}
        <div className="lg:col-span-4 hud-panel overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-white/[0.08] flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium">
              {t.scenes.footprintTitle}
            </span>
            {highlightedTile && (
              <span className="font-data text-[11px] text-cyan-300">{highlightedTile}</span>
            )}
          </div>
          <div className="flex-1 min-h-[320px]">
            <SyriaMap
              lang={lang}
              date={date}
              layer={layer}
              selectedGovId={selectedGovId}
              onSelectGov={onSelectGov}
              activeTiles={activeTiles}
              highlightedTile={highlightedTile}
              compact
              showLegend={false}
              showLabels={false}
              minHeightClass="min-h-[320px] h-full"
              opacity={0.48}
            />
          </div>
          <div className="px-4 py-3 border-t border-white/[0.08] text-[11px] text-slate-400">
            {pinnedScene ? (
              <div className="space-y-1 font-data text-slate-300">
                <div className="text-cyan-200 font-semibold">{pinnedScene.id}</div>
                <div className="flex justify-between">
                  <span>{pinnedScene.date} · {pinnedScene.sensor}</span>
                  <span>Sun {pinnedScene.sunElevation}°</span>
                </div>
              </div>
            ) : (
              <span>{t.scenes.hoverHint}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
