'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Droplets,
  ThermometerSun,
} from 'lucide-react';
import KpiStrip, { KpiCardItem } from '@/components/layout/KpiStrip';
import SyriaMap from '@/components/map/SyriaMap';
import { GOV_BY_ID, GOVERNORATES, GovernorateId } from '@/lib/geo/syria';
import { LAYER_SPECS, LayerKey, buildGradientCss, getLayerColor } from '@/lib/data/ramps';
import {
  AlertItem,
  getActiveAlerts,
  getAggregateForDate,
  getBaseline,
  getLayerValue,
  getMonthlySeries,
  getRecord,
} from '@/lib/data/seed';
import { Lang, ModuleId, STRINGS, formatMonthLabel } from '@/lib/i18n';

interface OverviewModuleProps {
  lang: Lang;
  date: string;
  layer: LayerKey;
  selectedGovId: GovernorateId | null;
  onSelectGov: (id: GovernorateId | null) => void;
  onSelectLayer: (l: LayerKey) => void;
  onNavigate: (m: ModuleId) => void;
}

const LAYER_ORDER: LayerKey[] = ['ndvi', 'rainfall', 'lst', 'soilMoisture', 'ndwi', 'trueColor'];

interface AlertGroup {
  groupKey: AlertItem['groupKey'];
  severity: AlertItem['severity'];
  label: string;
  summary: string;
  latestRel: string;
  items: AlertItem[];
}

export default function OverviewModule({
  lang,
  date,
  layer,
  selectedGovId,
  onSelectGov,
  onSelectLayer,
  onNavigate,
}: OverviewModuleProps) {
  const t = STRINGS[lang];
  const spec = LAYER_SPECS[layer];
  const month = Number(date.split('-')[1]);
  const [sortAsc, setSortAsc] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<string | null>('water_stress');

  const series = useMemo(() => getMonthlySeries(selectedGovId), [selectedGovId]);
  const recent24 = useMemo(() => {
    const idx = series.findIndex((s) => s.date === date);
    const end = idx >= 0 ? idx + 1 : series.length;
    const start = Math.max(0, end - 24);
    return series.slice(start, end);
  }, [series, date]);

  const agg = useMemo(() => getAggregateForDate(date, selectedGovId), [date, selectedGovId]);

  const kpis: KpiCardItem[] = useMemo(() => {
    const ndviDiff = agg.anomalies.ndvi;
    const ndviSign = ndviDiff >= 0 ? '+' : '';
    const rainPct = agg.anomalies.rainfallPct;
    const rainSign = rainPct >= 0 ? '+' : '';
    const lstDiff = agg.anomalies.lst;
    const lstSign = lstDiff >= 0 ? '+' : '';
    const stressPct = agg.waterStressPct;
    const ar = lang === 'ar';
    const vsBase = ar ? 'مقابل خط الأساس ٢٠٢٠–٢٤' : 'vs 2020–24 baseline';

    return [
      {
        id: 'ndvi',
        label: t.kpi.meanNdvi,
        value: agg.ndvi.toFixed(2),
        delta: `${ndviSign}${ndviDiff.toFixed(2)}`,
        deltaArrow: ndviDiff > 0.005 ? '↑' : ndviDiff < -0.005 ? '↓' : '→',
        deltaTooltip: `${ndviSign}${ndviDiff.toFixed(2)} ${vsBase} (${agg.baseline.ndvi.toFixed(2)})`,
        deltaTone: ndviDiff >= 0.01 ? 'good' : ndviDiff <= -0.04 ? 'bad' : 'warn',
        sparkPoints: recent24.map((d) => ({ date: d.date, value: d.ndvi })),
        sparkColor: '#10b981',
        sparkDecimals: 2,
      },
      {
        id: 'rain',
        label: t.kpi.rainfallAnomaly,
        value: `${rainSign}${rainPct.toFixed(0)}`,
        unit: '%',
        delta: `${agg.rainfall.toFixed(0)} mm`,
        deltaArrow: rainPct > 2 ? '↑' : rainPct < -2 ? '↓' : '→',
        deltaTooltip: `${agg.rainfall.toFixed(1)} mm ${ar ? 'مقابل' : 'observed vs'} ${agg.baseline.rainfall.toFixed(1)} mm ${vsBase} (${rainSign}${rainPct.toFixed(1)}%)`,
        deltaTone: rainPct >= 0 ? 'good' : rainPct <= -25 ? 'bad' : 'warn',
        sparkPoints: recent24.map((d) => ({ date: d.date, value: d.rainfall })),
        sparkColor: '#38bdf8',
        sparkDecimals: 0,
        sparkUnitSuffix: ' mm',
      },
      {
        id: 'lst',
        label: t.kpi.meanLst,
        value: agg.lst.toFixed(1),
        unit: '°C',
        delta: `${lstSign}${lstDiff.toFixed(1)}°`,
        deltaArrow: lstDiff > 0.2 ? '↑' : lstDiff < -0.2 ? '↓' : '→',
        deltaTooltip: `${lstSign}${lstDiff.toFixed(1)}°C ${vsBase} (${agg.baseline.lst.toFixed(1)}°C)`,
        deltaTone: lstDiff <= 0.3 ? 'good' : lstDiff >= 1.5 ? 'bad' : 'warn',
        sparkPoints: recent24.map((d) => ({ date: d.date, value: d.lst })),
        sparkColor: '#f59e0b',
        sparkDecimals: 1,
        sparkUnitSuffix: '°',
      },
      {
        id: 'stress',
        label: t.kpi.waterStress,
        value: `${(agg.waterStressKm2 / 1000).toFixed(1)}k`,
        unit: 'km²',
        delta: `${stressPct.toFixed(0)}% ${ar ? 'مساحة' : 'area'}`,
        deltaArrow: stressPct >= 50 ? '↑' : stressPct <= 30 ? '↓' : '→',
        deltaTooltip: `${stressPct.toFixed(1)}% ${ar ? 'من المساحة تحت إجهاد مائي' : 'of selected area under water stress'} (${agg.waterStressKm2.toLocaleString()} / ${agg.totalAreaKm2.toLocaleString()} km²)`,
        deltaTone: stressPct >= 62 ? 'bad' : stressPct >= 44 ? 'warn' : 'good',
        sparkPoints: recent24.map((d) => ({ date: d.date, value: d.waterStressKm2 / 1000 })),
        sparkColor: '#f43f5e',
        sparkDecimals: 1,
        sparkUnitSuffix: 'k',
      },
    ];
  }, [agg, recent24, t, lang]);

  const rankedGovs = useMemo(() => {
    const rows = GOVERNORATES.map((g) => {
      const rec = getRecord(date, g.id);
      const base = getBaseline(g.id, month);
      const value = getLayerValue(rec, layer);
      const anomaly = value - base[layer];
      return {
        gov: g,
        value,
        anomaly,
        stress: rec.irrigationStress,
      };
    });
    rows.sort((a, b) => (sortAsc ? a.value - b.value : b.value - a.value));
    return rows;
  }, [date, month, layer, sortAsc]);

  const maxAbsVal = useMemo(() => {
    const vals = rankedGovs.map((r) => r.value);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    return { min, max, span: Math.max(0.001, max - min) };
  }, [rankedGovs]);

  // Deduplicate alerts by type/category with count & relative timestamps
  const alertGroups: AlertGroup[] = useMemo(() => {
    const all = getActiveAlerts(date, lang);
    const scoped = selectedGovId ? all.filter((a) => a.govId === selectedGovId) : all;
    const ar = lang === 'ar';

    const meta: Record<
      AlertItem['groupKey'],
      { severity: AlertItem['severity']; label: string; summary: string }
    > = {
      water_stress: {
        severity: 'high',
        label: ar ? 'إجهاد مائي حرج' : 'Critical Water Stress',
        summary: ar ? 'مؤشر إجهاد الري ≥ 74 أو هبوط حاد في NDVI' : 'Irrigation stress ≥ 74 or severe NDVI drop',
      },
      soil_deficit: {
        severity: 'med',
        label: ar ? 'عجز رطوبة التربة' : 'Elevated Soil Deficit',
        summary: ar ? 'رطوبة سطحية منخفضة مقارنة بخط الأساس' : 'Sub-baseline topsoil moisture across belt',
      },
      thermal: {
        severity: 'low',
        label: ar ? 'شذوذ حراري' : 'Thermal Anomaly',
        summary: ar ? 'ارتفاع حرارة السطح ≥ +1.6°م عن الأساس' : 'Surface temperature ≥ +1.6°C vs baseline',
      },
    };

    const order: AlertItem['groupKey'][] = ['water_stress', 'soil_deficit', 'thermal'];
    return order
      .map((key) => {
        const items = scoped.filter((a) => a.groupKey === key);
        if (items.length === 0) return null;
        return {
          groupKey: key,
          severity: meta[key].severity,
          label: meta[key].label,
          summary: meta[key].summary,
          latestRel: items[0].relTime,
          items,
        };
      })
      .filter((g): g is AlertGroup => g !== null);
  }, [date, lang, selectedGovId]);

  const getStressBadge = (stress: number) => {
    const ar = lang === 'ar';
    if (stress >= 74) {
      return {
        label: ar ? 'حرج' : 'Critical',
        cls: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
      };
    }
    if (stress >= 60) {
      return {
        label: ar ? 'مرتفع' : 'High',
        cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
      };
    }
    if (stress >= 44) {
      return {
        label: ar ? 'متوسط' : 'Moderate',
        cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
      };
    }
    return {
      label: ar ? 'منخفض' : 'Low',
      cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    };
  };

  return (
    <div className="space-y-3">
      {/* Compact 4-across KPI strip (single row down to 740px content, <= 100px tall) */}
      <KpiStrip items={kpis} lang={lang} />

      {/* Hero Split: Map >= 60% width & visible above fold; Alerts rail collapses below map < 900px */}
      <div className="grid grid-cols-1 min-[900px]:grid-cols-12 gap-3.5 items-stretch">
        {/* Hero Syria Map */}
        <div
          className="min-[900px]:col-span-8 hud-panel flex flex-col overflow-hidden animate-fade-up"
          style={{ animationDelay: '70ms' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b border-white/[0.08]">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-4 h-2 rounded-[2px] border border-white/20 shrink-0"
                style={{ background: buildGradientCss(spec.stops) }}
                aria-hidden="true"
              />
              <span className="text-[11px] uppercase tracking-[0.08em] text-slate-200 font-medium whitespace-nowrap">
                {t.layers[layer]}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-[11px] font-data text-slate-400 whitespace-nowrap">
                {formatMonthLabel(date, lang)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
              <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.06]">
                {LAYER_ORDER.slice(0, 4).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => onSelectLayer(l)}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      layer === l
                        ? 'bg-cyan-500/20 text-cyan-100 border border-cyan-400/35'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    <span
                      className="w-3.5 h-1.5 rounded-[2px] border border-white/20 shrink-0"
                      style={{ background: buildGradientCss(LAYER_SPECS[l].stops) }}
                      aria-hidden="true"
                    />
                    <span>{t.layers[l]}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('explorer')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-cyan-300 hover:text-cyan-200 hover:bg-white/[0.05] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span>{t.overview.openExplorer}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-[380px] sm:min-h-[430px] min-[900px]:min-h-[450px]">
            <SyriaMap
              lang={lang}
              date={date}
              layer={layer}
              selectedGovId={selectedGovId}
              onSelectGov={onSelectGov}
              minHeightClass="min-h-[380px] sm:min-h-[430px] min-[900px]:min-h-[450px] h-full"
            />
          </div>
        </div>

        {/* Alerts Rail (deduplicated/grouped by type, collapses below map < 900px) */}
        <div
          className="min-[900px]:col-span-4 hud-panel flex flex-col overflow-hidden animate-fade-up"
          style={{ animationDelay: '120ms' }}
        >
          <div className="px-3.5 py-2 border-b border-white/[0.08] flex items-center justify-between gap-2">
            <span className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium">
              {t.overview.alertsTitle}
            </span>
            <span className="text-[10.5px] font-data text-slate-400">
              {alertGroups.reduce((s, g) => s + g.items.length, 0)}{' '}
              {lang === 'ar' ? 'نشط' : 'active'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2 max-h-[455px]">
            {alertGroups.length === 0 ? (
              <div className="px-3 py-10 text-center text-[13px] text-slate-400">
                {lang === 'ar'
                  ? 'لا توجد تنبيهات نشطة لهذا النطاق.'
                  : 'No active anomaly alerts for the current filter.'}
              </div>
            ) : (
              alertGroups.map((grp) => {
                const isOpen = expandedGroup === grp.groupKey || alertGroups.length === 1;
                const borderTone =
                  grp.severity === 'high'
                    ? 'border-s-rose-500 bg-rose-500/[0.04]'
                    : grp.severity === 'med'
                    ? 'border-s-amber-400 bg-amber-500/[0.04]'
                    : 'border-s-cyan-400 bg-cyan-500/[0.04]';
                const textTone =
                  grp.severity === 'high'
                    ? 'text-rose-300'
                    : grp.severity === 'med'
                    ? 'text-amber-300'
                    : 'text-cyan-300';
                const badgeTone =
                  grp.severity === 'high'
                    ? 'bg-rose-500/20 text-rose-200 border-rose-500/35'
                    : grp.severity === 'med'
                    ? 'bg-amber-500/20 text-amber-200 border-amber-500/35'
                    : 'bg-cyan-500/20 text-cyan-200 border-cyan-500/35';

                const Icon =
                  grp.groupKey === 'water_stress'
                    ? AlertTriangle
                    : grp.groupKey === 'soil_deficit'
                    ? Droplets
                    : ThermometerSun;

                return (
                  <div
                    key={grp.groupKey}
                    className={`rounded-lg border border-white/[0.07] border-s-2 overflow-hidden ${borderTone}`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedGroup((cur) => (cur === grp.groupKey ? null : grp.groupKey))
                      }
                      className="w-full text-start px-3 py-2.5 flex items-start justify-between gap-2 hover:bg-white/[0.03] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Icon className={`w-3.5 h-3.5 shrink-0 ${textTone}`} />
                          <span className="text-[12.5px] font-semibold text-slate-100 truncate">
                            {grp.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {grp.summary}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`px-1.5 py-0.5 rounded-full border text-[10px] font-data font-medium whitespace-nowrap ${badgeTone}`}
                        >
                          {grp.items.length} {lang === 'ar' ? 'محافظة' : grp.items.length === 1 ? 'gov' : 'govs'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-data text-slate-500">
                          {grp.latestRel}
                          {isOpen ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </span>
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-2.5 pb-2.5 pt-1 border-t border-white/[0.06] space-y-1">
                        {grp.items.map((item) => {
                          const gov = GOV_BY_ID[item.govId];
                          const isSel = selectedGovId === item.govId;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onSelectGov(isSel ? null : item.govId)}
                              className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-[11.5px] transition-colors ${
                                isSel
                                  ? 'bg-cyan-500/20 text-cyan-100'
                                  : 'bg-white/[0.02] hover:bg-white/[0.06] text-slate-200'
                              }`}
                            >
                              <span className="font-medium truncate">
                                {lang === 'ar' ? gov.nameAr : gov.nameEn}
                              </span>
                              <span className="flex items-center gap-2 shrink-0 font-data text-[10.5px]">
                                <span className="text-slate-300">{item.metric}</span>
                                <span className="text-slate-500">{item.relTime}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Ranked Governorate Table with inline VALUE bars & color-coded labeled stress pills */}
      <div className="hud-panel overflow-hidden animate-fade-up" style={{ animationDelay: '160ms' }}>
        <div className="px-4 py-2.5 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] uppercase tracking-[0.08em] text-slate-300 font-medium">
              {t.overview.rankedTitle}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-[11px] text-slate-400">
              {t.layers[layer]}
              {layer !== 'ndvi' && layer !== 'ndwi' ? ` (${spec.unit})` : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSortAsc((s) => !s)}
            className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 hover:text-cyan-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded px-1.5 py-0.5"
          >
            <ArrowUpDown className="w-3 h-3" />
            <span>
              {sortAsc
                ? lang === 'ar'
                  ? 'الأدنى أولاً'
                  : 'Lowest first'
                : lang === 'ar'
                ? 'الأعلى أولاً'
                : 'Highest first'}
            </span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="border-b border-white/[0.07] text-[11px] uppercase tracking-[0.06em] text-slate-400">
                <th className="py-2 px-4 text-start font-medium w-10">#</th>
                <th className="py-2 px-4 text-start font-medium">{t.overview.colGov}</th>
                <th className="py-2 px-4 text-end font-medium w-[170px]">{t.overview.colValue}</th>
                <th className="py-2 px-4 text-end font-medium">{t.overview.colAnomaly}</th>
                <th className="py-2 px-4 text-end font-medium">{t.overview.colStress}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rankedGovs.map(({ gov, value, anomaly, stress }, idx) => {
                const isSel = selectedGovId === gov.id;
                const valRatio = Math.max(6, Math.min(100, ((value - maxAbsVal.min) / maxAbsVal.span) * 100));
                const barColor = getLayerColor(layer, value);
                const badge = getStressBadge(stress);
                return (
                  <tr
                    key={gov.id}
                    onClick={() => onSelectGov(isSel ? null : gov.id)}
                    className={`cursor-pointer transition-colors ${
                      isSel ? 'bg-cyan-500/12 text-slate-50' : 'hover:bg-white/[0.03] text-slate-200'
                    }`}
                  >
                    <td className="py-2 px-4 font-data text-[11px] text-slate-500">{idx + 1}</td>
                    <td className="py-2 px-4 font-medium whitespace-nowrap">
                      <span>{lang === 'ar' ? gov.nameAr : gov.nameEn}</span>
                      <span className="ms-2 font-data text-[11px] text-slate-500">{gov.code}</span>
                    </td>
                    {/* Inline proportional bar behind VALUE */}
                    <td className="py-1.5 px-4 text-end">
                      <div className="relative h-6 flex items-center justify-end px-2 rounded overflow-hidden bg-white/[0.02]">
                        <span
                          className="absolute inset-y-0 end-0 rounded-sm opacity-30 transition-all duration-200"
                          style={{ width: `${valRatio}%`, backgroundColor: barColor }}
                          aria-hidden="true"
                        />
                        <span className="relative z-10 font-data text-[12.5px] font-semibold text-slate-50">
                          {value.toFixed(spec.decimals)}
                          {layer !== 'ndvi' && layer !== 'ndwi' && (
                            <span className="ms-1 text-[11px] font-normal text-slate-300">
                              {spec.unit}
                            </span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td
                      className={`py-2 px-4 text-end font-data text-[12.5px] ${
                        anomaly >= 0 ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                      title={lang === 'ar' ? 'مقابل خط الأساس ٢٠٢٠–٢٤' : 'vs 2020–24 baseline'}
                    >
                      {anomaly >= 0 ? '↑ +' : '↓ '}
                      {anomaly.toFixed(spec.decimals)}
                    </td>
                    <td className="py-2 px-4 text-end whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-medium ${badge.cls}`}
                      >
                        <span>{badge.label}</span>
                        <span className="font-data opacity-85">{Math.round(stress)}</span>
                      </span>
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
