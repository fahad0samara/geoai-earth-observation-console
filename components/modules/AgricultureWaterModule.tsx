'use client';

import React, { useMemo, useState } from 'react';
import TimeSeriesChart from '@/components/charts/TimeSeriesChart';
import { GOV_BY_ID, GOVERNORATES, GovernorateId } from '@/lib/geo/syria';
import {
  RESERVOIR_SERIES,
  getBaseline,
  getCropProfiles,
  getRecord,
} from '@/lib/data/seed';
import { Lang, STRINGS } from '@/lib/i18n';

interface AgricultureWaterModuleProps {
  lang: Lang;
  date: string;
  selectedGovId: GovernorateId | null;
  onSelectGov: (id: GovernorateId | null) => void;
}

type CropFilter = 'all' | 'wheat' | 'olive' | 'cotton';

export default function AgricultureWaterModule({
  lang,
  date,
  selectedGovId,
  onSelectGov,
}: AgricultureWaterModuleProps) {
  const t = STRINGS[lang];
  const month = Number(date.split('-')[1]);
  const [cropFilter, setCropFilter] = useState<CropFilter>('all');
  const [basin, setBasin] = useState<'assad' | 'euphrates' | 'orontes'>('assad');

  const crops = useMemo(() => {
    const all = getCropProfiles(date);
    return selectedGovId ? all.filter((c) => c.govId === selectedGovId) : all;
  }, [date, selectedGovId]);

  const currentHydro = useMemo(
    () => RESERVOIR_SERIES.find((p) => p.date === date) || RESERVOIR_SERIES[RESERVOIR_SERIES.length - 1],
    [date]
  );

  const hydroChartData = useMemo(() => {
    return RESERVOIR_SERIES.slice(-48).map((p) => {
      if (basin === 'assad') return { date: p.date, observed: p.assadPct, baseline: 62 };
      if (basin === 'euphrates') return { date: p.date, observed: p.euphratesM3s, baseline: 460 };
      return { date: p.date, observed: p.orontesM3s, baseline: 38 };
    });
  }, [basin]);

  const hydroMeta = {
    assad: { label: t.agriwater.assad, unit: '%', color: '#22d3ee', decimals: 1 },
    euphrates: { label: t.agriwater.euphrates, unit: 'm³/s', color: '#38bdf8', decimals: 0 },
    orontes: { label: t.agriwater.orontes, unit: 'm³/s', color: '#10b981', decimals: 0 },
  }[basin];

  const droughtRanking = useMemo(() => {
    return GOVERNORATES.map((g) => {
      const r = getRecord(date, g.id);
      const b = getBaseline(g.id, month);
      const ndviDelta = r.ndvi - b.ndvi;
      const riskScore = r.irrigationStress * 0.65 + Math.max(0, -r.spi3) * 18 + Math.max(0, -ndviDelta * 120);
      const tier =
        riskScore >= 68
          ? 'severe'
          : riskScore >= 52
          ? 'high'
          : riskScore >= 36
          ? 'moderate'
          : 'low';
      return {
        gov: g,
        spi3: r.spi3,
        ndviDelta,
        irrigationStress: r.irrigationStress,
        tier,
        riskScore,
      };
    }).sort((a, b) => b.riskScore - a.riskScore);
  }, [date, month]);

  const cropColors = {
    wheat: '#eab308',
    olive: '#10b981',
    cotton: '#38bdf8',
  };

  return (
    <div className="space-y-4">
      {/* Reservoir & River Hydrograph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-4 flex flex-col gap-3">
          {[
            {
              id: 'assad' as const,
              title: t.agriwater.assad,
              val: `${currentHydro.assadPct.toFixed(1)}%`,
              sub: `${currentHydro.assadBcm.toFixed(2)} / 11.7 BCM`,
              pct: currentHydro.assadPct,
              color: '#22d3ee',
            },
            {
              id: 'euphrates' as const,
              title: t.agriwater.euphrates,
              val: `${currentHydro.euphratesM3s} m³/s`,
              sub: `${t.agriwater.flowRate}`,
              pct: Math.min(100, (currentHydro.euphratesM3s / 780) * 100),
              color: '#38bdf8',
            },
            {
              id: 'orontes' as const,
              title: t.agriwater.orontes,
              val: `${currentHydro.orontesM3s} m³/s`,
              sub: `${t.agriwater.flowRate}`,
              pct: Math.min(100, (currentHydro.orontesM3s / 78) * 100),
              color: '#10b981',
            },
          ].map((b) => {
            const active = basin === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setBasin(b.id)}
                className={`hud-panel hud-panel-interactive text-start p-4 flex-1 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  active ? 'border-cyan-400/50 bg-cyan-500/[0.06]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] uppercase tracking-[0.08em] text-slate-400">{b.title}</div>
                    <div className="mt-1 text-[24px] font-data font-semibold text-slate-50 leading-none">
                      {b.val}
                    </div>
                  </div>
                  <span className="text-[11px] font-data text-slate-400">{b.sub}</span>
                </div>
                <div className="mt-3 h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(5, b.pct)}%`, backgroundColor: b.color }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 hud-panel p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div>
              <span className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium">
                {t.agriwater.reservoirs}
              </span>
              <span className="mx-2 text-slate-600">·</span>
              <span className="text-[11px] text-cyan-300">{hydroMeta.label}</span>
            </div>
            <span className="font-data text-[11px] text-slate-400">48 {t.timeseries.monthsUnit}</span>
          </div>

          <div className="flex-1 flex items-center">
            <TimeSeriesChart
              data={hydroChartData}
              lang={lang}
              unit={hydroMeta.unit}
              decimals={hydroMeta.decimals}
              primaryColor={hydroMeta.color}
              primaryLabel={hydroMeta.label}
              baselineLabel={t.timeseries.baseline}
              selectedDate={date}
              height={250}
            />
          </div>
        </div>
      </div>

      {/* Crop Health by Governorate */}
      <div className="hud-panel p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium">
            {t.agriwater.cropHealth}
          </h3>
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.06]">
            {(['all', 'wheat', 'olive', 'cotton'] as CropFilter[]).map((cf) => (
              <button
                key={cf}
                type="button"
                onClick={() => setCropFilter(cf)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                  cropFilter === cf
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cf === 'all' ? t.agriwater.allCrops : t.agriwater[cf]}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3">
          {crops.map((c) => {
            const gov = GOV_BY_ID[c.govId];
            const isSel = selectedGovId === c.govId;
            return (
              <button
                key={c.govId}
                type="button"
                onClick={() => onSelectGov(isSel ? null : c.govId)}
                className={`text-start p-2.5 rounded-lg border transition-colors ${
                  isSel
                    ? 'bg-cyan-500/10 border-cyan-400/40'
                    : 'bg-white/[0.02] border-white/[0.05] hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between text-[12px] mb-2">
                  <span className="font-medium text-slate-100">{lang === 'ar' ? gov.nameAr : gov.nameEn}</span>
                  <span className="font-data text-[10px] text-slate-400">{gov.code}</span>
                </div>
                <div className="space-y-1.5">
                  {(['wheat', 'olive', 'cotton'] as const)
                    .filter((k) => cropFilter === 'all' || cropFilter === k)
                    .map((k) => (
                      <div key={k} className="flex items-center gap-2 text-[11px]">
                        <span className="w-12 text-slate-400 truncate">{t.agriwater[k]}</span>
                        <div className="flex-1 h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${c[k]}%`, backgroundColor: cropColors[k] }}
                          />
                        </div>
                        <span className="font-data text-slate-200 w-7 text-end">{c[k]}</span>
                      </div>
                    ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Drought Risk Ranking */}
      <div className="hud-panel overflow-hidden">
        <div className="px-4 py-2.5 border-b border-white/[0.08]">
          <h3 className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium">
            {t.agriwater.droughtRanking}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="border-b border-white/[0.07] text-[11px] uppercase tracking-[0.06em] text-slate-400">
                <th className="py-2.5 px-4 text-start font-medium">#</th>
                <th className="py-2.5 px-4 text-start font-medium">{t.overview.colGov}</th>
                <th className="py-2.5 px-4 text-end font-medium">{t.agriwater.colSpi}</th>
                <th className="py-2.5 px-4 text-end font-medium">{t.agriwater.colNdviAnom}</th>
                <th className="py-2.5 px-4 text-end font-medium">{t.agriwater.colIrrigation}</th>
                <th className="py-2.5 px-4 text-end font-medium">{t.agriwater.colRisk}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {droughtRanking.map((row, idx) => {
                const isSel = selectedGovId === row.gov.id;
                const tierColor =
                  row.tier === 'severe'
                    ? 'text-rose-300'
                    : row.tier === 'high'
                    ? 'text-amber-300'
                    : row.tier === 'moderate'
                    ? 'text-yellow-200'
                    : 'text-emerald-300';
                const tierLabel =
                  row.tier === 'severe'
                    ? t.agriwater.riskSevere
                    : row.tier === 'high'
                    ? t.agriwater.riskHigh
                    : row.tier === 'moderate'
                    ? t.agriwater.riskModerate
                    : t.agriwater.riskLow;

                return (
                  <tr
                    key={row.gov.id}
                    onClick={() => onSelectGov(isSel ? null : row.gov.id)}
                    className={`cursor-pointer transition-colors ${
                      isSel ? 'bg-cyan-500/12' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <td className="py-2 px-4 font-data text-[11px] text-slate-500">{idx + 1}</td>
                    <td className="py-2 px-4 font-medium text-slate-100 whitespace-nowrap">
                      {lang === 'ar' ? row.gov.nameAr : row.gov.nameEn}
                    </td>
                    <td
                      className={`py-2 px-4 text-end font-data ${
                        row.spi3 <= -1 ? 'text-rose-300' : row.spi3 < 0 ? 'text-amber-300' : 'text-emerald-300'
                      }`}
                    >
                      {row.spi3 >= 0 ? '+' : ''}
                      {row.spi3.toFixed(2)}
                    </td>
                    <td
                      className={`py-2 px-4 text-end font-data ${
                        row.ndviDelta >= 0 ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {row.ndviDelta >= 0 ? '+' : ''}
                      {row.ndviDelta.toFixed(3)}
                    </td>
                    <td className="py-2 px-4 text-end font-data text-slate-200">
                      {row.irrigationStress.toFixed(0)}/100
                    </td>
                    <td className={`py-2 px-4 text-end font-medium text-[12px] ${tierColor}`}>
                      {tierLabel}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
