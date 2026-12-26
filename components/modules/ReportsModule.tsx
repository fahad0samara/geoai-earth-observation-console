'use client';

import React, { useMemo, useState } from 'react';
import { Check, Download, FileJson, FileSpreadsheet, Printer } from 'lucide-react';
import { GOV_BY_ID, GOVERNORATES, GovernorateId } from '@/lib/geo/syria';
import { LAYER_SPECS, LayerKey } from '@/lib/data/ramps';
import {
  getAggregateForDate,
  getBaseline,
  getRecord,
} from '@/lib/data/seed';
import { Lang, STRINGS, formatMonthLabel } from '@/lib/i18n';

interface ReportsModuleProps {
  lang: Lang;
  date: string;
  layer: LayerKey;
  selectedGovId: GovernorateId | null;
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ReportsModule({
  lang,
  date,
  layer,
  selectedGovId,
}: ReportsModuleProps) {
  const t = STRINGS[lang];
  const month = Number(date.split('-')[1]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const agg = useMemo(() => getAggregateForDate(date, selectedGovId), [date, selectedGovId]);

  const rows = useMemo(() => {
    const govs = selectedGovId ? GOVERNORATES.filter((g) => g.id === selectedGovId) : GOVERNORATES;
    return govs.map((g) => {
      const r = getRecord(date, g.id);
      const b = getBaseline(g.id, month);
      return {
        code: g.code,
        nameEn: g.nameEn,
        nameAr: g.nameAr,
        areaKm2: g.areaKm2,
        ndvi: r.ndvi,
        ndviAnomaly: Number((r.ndvi - b.ndvi).toFixed(3)),
        ndwi: r.ndwi,
        lstC: r.lst,
        rainfallMm: r.rainfall,
        soilMoisturePct: r.soilMoisture,
        irrigationStress: r.irrigationStress,
        spi3: r.spi3,
      };
    });
  }, [date, month, selectedGovId]);

  const scopeLabel = selectedGovId
    ? lang === 'ar'
      ? GOV_BY_ID[selectedGovId].nameAr
      : GOV_BY_ID[selectedGovId].nameEn
    : t.regionAll;

  const notify = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2600);
  };

  const handleCsv = () => {
    const header = [
      'date',
      'code',
      'governorate_en',
      'governorate_ar',
      'area_km2',
      'ndvi',
      'ndvi_anomaly',
      'ndwi',
      'lst_c',
      'rainfall_mm',
      'soil_moisture_pct',
      'irrigation_stress',
      'spi3',
    ].join(',');
    const body = rows
      .map((r) =>
        [
          date,
          r.code,
          `"${r.nameEn}"`,
          `"${r.nameAr}"`,
          r.areaKm2,
          r.ndvi,
          r.ndviAnomaly,
          r.ndwi,
          r.lstC,
          r.rainfallMm,
          r.soilMoisturePct,
          r.irrigationStress,
          r.spi3,
        ].join(',')
      )
      .join('\n');
    triggerDownload(`geoai-syria-${date}.csv`, `${header}\n${body}`, 'text/csv;charset=utf-8;');
    notify(t.reports.downloadedCsv);
  };

  const handleJson = () => {
    const payload = {
      disclaimer: 'SYNTHETIC DEMO DATA — simulated satellite indices, not operational',
      generatedAt: new Date().toISOString(),
      filter: {
        date,
        layer,
        governorate: selectedGovId ?? 'ALL_SYRIA',
      },
      summary: agg,
      governorates: rows,
    };
    triggerDownload(
      `geoai-syria-${date}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8;'
    );
    notify(t.reports.downloadedJson);
  };

  return (
    <div className="space-y-4">
      {/* Export Actions */}
      <div className="hud-panel p-4 flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-[14px] font-semibold text-slate-100">{t.reports.previewTitle}</h2>
          <p className="text-[12px] text-slate-400 mt-0.5">{t.reports.generatedNote}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {feedback && (
            <span className="inline-flex items-center gap-1 text-[12px] text-emerald-300 me-2">
              <Check className="w-3.5 h-3.5" />
              {feedback}
            </span>
          )}
          <button
            type="button"
            onClick={handleCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-[12px] font-medium text-cyan-100 hover:bg-cyan-500/25 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{t.reports.exportCsv}</span>
            <Download className="w-3 h-3 opacity-75" />
          </button>

          <button
            type="button"
            onClick={handleJson}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/[0.05] border border-white/15 text-[12px] font-medium text-slate-100 hover:bg-white/[0.1] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>{t.reports.exportJson}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/[0.05] border border-white/15 text-[12px] font-medium text-slate-100 hover:bg-white/[0.1] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.reports.printBtn}</span>
          </button>
        </div>
      </div>

      {/* Printable Summary Sheet */}
      <div className="hud-panel p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div>
            <div className="text-[11px] uppercase tracking-[0.08em] text-amber-300 font-medium">
              {t.banner}
            </div>
            <h3 className="text-[22px] font-semibold tracking-tight text-slate-50 mt-1">
              {t.brandFull} — {formatMonthLabel(date, lang)}
            </h3>
            <p className="text-[12px] text-slate-400 mt-1">
              {t.reports.scopeLabel}: <span className="text-slate-200">{scopeLabel}</span> ·{' '}
              {t.layerLabel}: <span className="text-slate-200">{t.layers[layer]} ({LAYER_SPECS[layer].unit})</span>
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-start">
            <div>
              <div className="text-[10px] uppercase tracking-[0.08em] text-slate-400">{t.kpi.meanNdvi}</div>
              <div className="font-data text-[18px] font-semibold text-emerald-300">{agg.ndvi.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.08em] text-slate-400">{t.kpi.rainfallAnomaly}</div>
              <div className="font-data text-[18px] font-semibold text-sky-300">
                {agg.anomalies.rainfallPct >= 0 ? '+' : ''}
                {agg.anomalies.rainfallPct.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.08em] text-slate-400">{t.kpi.meanLst}</div>
              <div className="font-data text-[18px] font-semibold text-amber-300">{agg.lst.toFixed(1)}°C</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.08em] text-slate-400">{t.kpi.waterStress}</div>
              <div className="font-data text-[18px] font-semibold text-rose-300">{agg.waterStressPct.toFixed(1)}%</div>
            </div>
          </div>
        </div>

        {/* Snapshot Table */}
        <div>
          <h4 className="text-[11px] uppercase tracking-[0.08em] text-slate-400 font-medium mb-2.5">
            {t.reports.snapshotTable}
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-[12px] border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[10.5px] uppercase tracking-[0.06em] text-slate-400">
                  <th className="py-2 px-3 text-start font-medium">{t.overview.colGov}</th>
                  <th className="py-2 px-3 text-end font-medium">NDVI</th>
                  <th className="py-2 px-3 text-end font-medium">NDWI</th>
                  <th className="py-2 px-3 text-end font-medium">LST °C</th>
                  <th className="py-2 px-3 text-end font-medium">Rain mm</th>
                  <th className="py-2 px-3 text-end font-medium">SM %</th>
                  <th className="py-2 px-3 text-end font-medium">SPI-3</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {rows.map((r) => (
                  <tr key={r.code}>
                    <td className="py-1.5 px-3 font-medium text-slate-100 whitespace-nowrap">
                      {lang === 'ar' ? r.nameAr : r.nameEn}{' '}
                      <span className="font-data text-[10px] text-slate-500">{r.code}</span>
                    </td>
                    <td className="py-1.5 px-3 text-end font-data text-slate-200">{r.ndvi.toFixed(3)}</td>
                    <td className="py-1.5 px-3 text-end font-data text-slate-200">{r.ndwi.toFixed(3)}</td>
                    <td className="py-1.5 px-3 text-end font-data text-slate-200">{r.lstC.toFixed(1)}</td>
                    <td className="py-1.5 px-3 text-end font-data text-slate-200">{r.rainfallMm.toFixed(1)}</td>
                    <td className="py-1.5 px-3 text-end font-data text-slate-200">{r.soilMoisturePct.toFixed(1)}</td>
                    <td className="py-1.5 px-3 text-end font-data text-slate-200">
                      {r.spi3 >= 0 ? '+' : ''}
                      {r.spi3.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="pt-4 border-t border-white/[0.08] text-[12px] text-slate-400">
          <div className="font-medium text-amber-300 mb-1">{t.reports.disclaimerTitle}</div>
          <p className="leading-relaxed max-w-3xl">{t.reports.disclaimerBody}</p>
        </div>
      </div>
    </div>
  );
}
