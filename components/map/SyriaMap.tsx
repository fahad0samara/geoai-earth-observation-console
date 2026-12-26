'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  EUPHRATES_RIVER_PATH,
  GOV_BY_ID,
  GOVERNORATES,
  GRATICULE_LATS,
  GRATICULE_LONS,
  GovernorateId,
  KHABUR_RIVER_PATH,
  LAKE_ASSAD_PATH,
  MAP_VIEWBOX,
  MGRS_TILES,
  ORONTES_RIVER_PATH,
  getTileSvgRect,
  project,
  unproject,
} from '@/lib/geo/syria';
import {
  DIVERGING_CHANGE_STOPS,
  LAYER_SPECS,
  LayerKey,
  getChangeColor,
  getLayerColor,
} from '@/lib/data/ramps';
import { getLayerBaseline, getLayerValue, getRecord } from '@/lib/data/seed';
import { Lang, STRINGS, formatMonthLabel } from '@/lib/i18n';

interface SyriaMapProps {
  lang: Lang;
  date: string;
  layer: LayerKey;
  selectedGovId: GovernorateId | null;
  onSelectGov?: (id: GovernorateId | null) => void;
  opacity?: number;
  showRivers?: boolean;
  showGraticule?: boolean;
  compareDate?: string | null;
  changeMode?: boolean;
  changeDeltas?: Partial<Record<GovernorateId, { delta: number; beforeVal: number; afterVal: number }>>;
  changeMaxAbs?: number;
  highlightedTile?: string | null;
  activeTiles?: string[];
  compact?: boolean;
  showLegend?: boolean;
  showLabels?: boolean;
  minHeightClass?: string;
}

// Leader-line callout anchor coordinates for small governorates so labels never crowd polygons
const LEADER_CALLOUTS: Partial<
  Record<GovernorateId, { tx: number; ty: number; anchor: 'start' | 'end'; elbowX?: number }>
> = {
  tartus: { tx: 82, ty: 306, anchor: 'end', elbowX: 94 },
  damascus: { tx: 82, ty: 402, anchor: 'end', elbowX: 112 },
  quneitra: { tx: 82, ty: 478, anchor: 'end', elbowX: 94 },
};

function classifyIndex(layer: LayerKey, value: number, lang: Lang): string {
  const ar = lang === 'ar';
  if (layer === 'ndvi') {
    if (value >= 0.5) return ar ? 'غطاء كثيف' : 'Dense vegetation';
    if (value >= 0.34) return ar ? 'محاصيل معتدلة' : 'Moderate crop';
    if (value >= 0.22) return ar ? 'غطاء متناثر' : 'Sparse cover';
    return ar ? 'أراضٍ جرداء / إجهاد' : 'Bare / stressed';
  }
  if (layer === 'lst') {
    if (value >= 36) return ar ? 'حرارة شديدة' : 'Extreme heat';
    if (value >= 28) return ar ? 'دافئ / حار' : 'Warm / hot';
    if (value >= 18) return ar ? 'معتدل' : 'Temperate';
    return ar ? 'بارد' : 'Cool';
  }
  if (layer === 'rainfall') {
    if (value >= 75) return ar ? 'هطول غزير' : 'Heavy rain';
    if (value >= 35) return ar ? 'هطول معتدل' : 'Moderate rain';
    if (value >= 10) return ar ? 'هطول خفيف' : 'Light rain';
    return ar ? 'جاف' : 'Dry';
  }
  if (layer === 'soilMoisture') {
    if (value >= 34) return ar ? 'رطوبة مرتفعة' : 'Wet soil';
    if (value >= 22) return ar ? 'معتدل' : 'Adequate';
    if (value >= 14) return ar ? 'ناقص الرطوبة' : 'Deficit';
    return ar ? 'جاف جداً' : 'Critically dry';
  }
  if (layer === 'ndwi') {
    if (value >= 0.05) return ar ? 'رطوبة سطحية جيدة' : 'High surface water';
    if (value >= -0.15) return ar ? 'توازن متوسط' : 'Moderate moisture';
    return ar ? 'عجز مائي' : 'Water deficit';
  }
  return ar ? 'انعكاس سطحي' : 'Surface reflectance';
}

export default function SyriaMap({
  lang,
  date,
  layer,
  selectedGovId,
  onSelectGov,
  opacity = 0.92,
  showRivers = true,
  showGraticule = true,
  compareDate = null,
  changeMode = false,
  changeDeltas,
  changeMaxAbs = 0.16,
  highlightedTile = null,
  activeTiles,
  compact = false,
  showLegend = true,
  showLabels = true,
  minHeightClass = 'min-h-[420px]',
}: SyriaMapProps) {
  const t = STRINGS[lang];
  const spec = LAYER_SPECS[layer];
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredGov, setHoveredGov] = useState<GovernorateId | null>(null);
  const [cursorSvg, setCursorSvg] = useState<{ x: number; y: number; lon: number; lat: number } | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0,
    y: 0,
    w: 600,
    h: 480,
  });
  const [splitPct, setSplitPct] = useState<number>(50);
  const [draggingSplit, setDraggingSplit] = useState<boolean>(false);

  const month = Number(date.split('-')[1]);

  const { govFillsAfter, weightedMean } = useMemo(() => {
    const out = {} as Record<GovernorateId, { color: string; value: number; baseline: number; anomaly: number }>;
    let sumArea = 0;
    let weightedSum = 0;
    for (const g of GOVERNORATES) {
      const rec = getRecord(date, g.id);
      const val = getLayerValue(rec, layer);
      const base = getLayerBaseline(g.id, month, layer);
      const deltaInfo = changeDeltas?.[g.id];
      const color = changeMode && deltaInfo
        ? getChangeColor(deltaInfo.delta, changeMaxAbs)
        : getLayerColor(layer, val);
      out[g.id] = {
        color,
        value: val,
        baseline: base,
        anomaly: val - base,
      };
      sumArea += g.areaKm2;
      weightedSum += (changeMode && deltaInfo ? deltaInfo.delta : val) * g.areaKm2;
    }
    return { govFillsAfter: out, weightedMean: sumArea > 0 ? weightedSum / sumArea : 0 };
  }, [date, layer, month, changeMode, changeDeltas, changeMaxAbs]);

  const govFillsBefore = useMemo(() => {
    if (!compareDate) return null;
    const out = {} as Record<GovernorateId, { color: string; value: number }>;
    for (const g of GOVERNORATES) {
      const rec = getRecord(compareDate, g.id);
      const val = getLayerValue(rec, layer);
      out[g.id] = { color: getLayerColor(layer, val), value: val };
    }
    return out;
  }, [compareDate, layer]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!containerRef.current || !svgRef.current) return;
    const box = containerRef.current.getBoundingClientRect();
    setTooltipPos({
      x: e.clientX - box.left,
      y: e.clientY - box.top,
      w: box.width,
      h: box.height,
    });

    const svgBox = svgRef.current.getBoundingClientRect();
    const normX = (e.clientX - svgBox.left) / svgBox.width;
    const normY = (e.clientY - svgBox.top) / svgBox.height;
    const sx = normX * MAP_VIEWBOX.width;
    const sy = normY * MAP_VIEWBOX.height;
    const [lon, lat] = unproject(sx, sy);
    setCursorSvg({ x: sx, y: sy, lon, lat });

    if (draggingSplit && compareDate) {
      const pct = Math.max(8, Math.min(92, normX * 100));
      setSplitPct(pct);
    }
  };

  const handlePointerUp = () => {
    if (draggingSplit) setDraggingSplit(false);
  };

  const splitX = (splitPct / 100) * MAP_VIEWBOX.width;
  const hoverInfo = hoveredGov ? govFillsAfter[hoveredGov] : null;
  const hoverGeo = hoveredGov ? GOV_BY_ID[hoveredGov] : null;
  const hoverBefore = hoveredGov && govFillsBefore ? govFillsBefore[hoveredGov] : null;
  const hoverChange = hoveredGov && changeDeltas ? changeDeltas[hoveredGov] : null;

  const [sbX1] = project(36.0, 32.5);
  const [sbX2] = project(37.096, 32.5);
  const scaleBarPx = Math.max(52, Math.round(sbX2 - sbX1));

  const legendStops = changeMode ? DIVERGING_CHANGE_STOPS : spec.stops;
  const meanPct = changeMode
    ? Math.max(2, Math.min(98, 50 + (weightedMean / Math.max(0.001, changeMaxAbs)) * 50))
    : Math.max(2, Math.min(98, ((weightedMean - spec.min) / Math.max(0.001, spec.max - spec.min)) * 100));

  const formatShortVal = (v: number) => {
    if (layer === 'lst') return `${v.toFixed(1)}°`;
    if (layer === 'rainfall') return `${Math.round(v)}`;
    if (layer === 'soilMoisture') return `${v.toFixed(0)}%`;
    return v.toFixed(2);
  };

  const renderPolygons = (mode: 'after' | 'before') =>
    GOVERNORATES.map((g) => {
      const isSelected = selectedGovId === g.id;
      const isHovered = hoveredGov === g.id;
      const fill = mode === 'before' && govFillsBefore
        ? govFillsBefore[g.id].color
        : govFillsAfter[g.id].color;
      return (
        <path
          key={`${mode}-${g.id}`}
          d={g.path}
          fill={fill}
          fillOpacity={opacity}
          stroke={isSelected ? '#22d3ee' : isHovered ? '#e2e8f0' : 'rgba(255,255,255,0.22)'}
          strokeWidth={isSelected ? 2.4 : isHovered ? 1.6 : 0.9}
          strokeLinejoin="round"
          className="cursor-pointer transition-[fill-opacity,stroke,stroke-width] duration-150 outline-none focus-visible:stroke-cyan-300"
          role="button"
          tabIndex={compact ? -1 : 0}
          aria-label={lang === 'ar' ? g.nameAr : g.nameEn}
          onMouseEnter={() => setHoveredGov(g.id)}
          onMouseLeave={() => setHoveredGov((cur) => (cur === g.id ? null : cur))}
          onClick={() => {
            if (!onSelectGov) return;
            onSelectGov(selectedGovId === g.id ? null : g.id);
          }}
          onKeyDown={(e) => {
            if (!onSelectGov) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectGov(selectedGovId === g.id ? null : g.id);
            }
          }}
        />
      );
    });

  const renderWaterOverlays = () => (
    <g className="pointer-events-none">
      <path d={EUPHRATES_RIVER_PATH} fill="none" stroke="#38bdf8" strokeWidth={2.0} strokeOpacity={0.72} strokeLinecap="round" strokeLinejoin="round" />
      <path d={KHABUR_RIVER_PATH} fill="none" stroke="#38bdf8" strokeWidth={1.1} strokeOpacity={0.55} strokeLinecap="round" strokeLinejoin="round" />
      <path d={ORONTES_RIVER_PATH} fill="none" stroke="#38bdf8" strokeWidth={1.3} strokeOpacity={0.62} strokeLinecap="round" strokeLinejoin="round" />
      <path d={LAKE_ASSAD_PATH} fill="#0ea5e9" fillOpacity={0.85} stroke="#7dd3fc" strokeWidth={0.8} strokeOpacity={0.85} />
    </g>
  );

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full flex flex-col select-none overflow-hidden rounded-[12px] bg-[#080d14] ${minHeightClass}`}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        setDraggingSplit(false);
        setHoveredGov(null);
        setCursorSvg(null);
      }}
    >
      <div className="relative flex-1 w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
          className="w-full h-full block cursor-crosshair"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <clipPath id="clip-before">
              <rect x={0} y={0} width={splitX} height={MAP_VIEWBOX.height} />
            </clipPath>
            <clipPath id="clip-after">
              <rect x={splitX} y={0} width={MAP_VIEWBOX.width - splitX} height={MAP_VIEWBOX.height} />
            </clipPath>
            <filter id="syria-shadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="8" stdDeviation="14" floodColor="#000000" floodOpacity="0.65" />
            </filter>
          </defs>

          <rect x={0} y={0} width={MAP_VIEWBOX.width} height={MAP_VIEWBOX.height} fill="#080d14" />

          {/* Graticule grid */}
          {showGraticule && (
            <g className="pointer-events-none">
              {GRATICULE_LONS.map((lon) => {
                const [x] = project(lon, 32.15);
                return (
                  <g key={`lon-${lon}`}>
                    <line x1={x} y1={18} x2={x} y2={MAP_VIEWBOX.height - 20} stroke="rgba(255,255,255,0.05)" strokeDasharray="3 5" />
                    {!compact && (
                      <text x={x} y={MAP_VIEWBOX.height - 6} textAnchor="middle" fill="rgba(148,163,184,0.65)" fontSize={10} className="font-data">
                        {lon}°E
                      </text>
                    )}
                  </g>
                );
              })}
              {GRATICULE_LATS.map((lat) => {
                const [, y] = project(36, lat);
                return (
                  <g key={`lat-${lat}`}>
                    <line x1={28} y1={y} x2={MAP_VIEWBOX.width - 14} y2={y} stroke="rgba(255,255,255,0.05)" strokeDasharray="3 5" />
                    {!compact && (
                      <text x={8} y={y + 3} textAnchor="start" fill="rgba(148,163,184,0.62)" fontSize={9.5} className="font-data">
                        {lat}°N
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* Main Syria geometry */}
          {compareDate && govFillsBefore ? (
            <g filter="url(#syria-shadow)">
              <g clipPath="url(#clip-before)">
                {renderPolygons('before')}
                {showRivers && renderWaterOverlays()}
              </g>
              <g clipPath="url(#clip-after)">
                {renderPolygons('after')}
                {showRivers && renderWaterOverlays()}
              </g>
            </g>
          ) : (
            <g filter="url(#syria-shadow)">
              {renderPolygons('after')}
              {showRivers && renderWaterOverlays()}
            </g>
          )}

          {selectedGovId && GOV_BY_ID[selectedGovId] && (
            <path
              d={GOV_BY_ID[selectedGovId].path}
              fill="none"
              stroke="#22d3ee"
              strokeWidth={2.6}
              strokeLinejoin="round"
              className="pointer-events-none"
            />
          )}

          {/* Optional MGRS Tile Footprints Overlay */}
          {(activeTiles || highlightedTile) && (
            <g className="pointer-events-none">
              {MGRS_TILES.map((tile) => {
                const isHl = highlightedTile === tile.id;
                const isAct = activeTiles?.includes(tile.id);
                if (!isHl && !isAct) return null;
                const r = getTileSvgRect(tile.bounds);
                return (
                  <g key={tile.id}>
                    <rect
                      x={r.x}
                      y={r.y}
                      width={r.width}
                      height={r.height}
                      fill={isHl ? 'rgba(34,211,238,0.22)' : 'rgba(34,211,238,0.06)'}
                      stroke={isHl ? '#22d3ee' : 'rgba(34,211,238,0.35)'}
                      strokeWidth={isHl ? 2 : 1}
                      strokeDasharray={isHl ? undefined : '4 3'}
                    />
                    {isHl && (
                      <text
                        x={r.x + r.width / 2}
                        y={r.y + r.height / 2 + 3}
                        textAnchor="middle"
                        fill="#e0f2fe"
                        fontSize={10}
                        fontWeight={600}
                        className="font-data"
                      >
                        {tile.id}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* Governorate Labels: Name + Value inside large polygons; Leader lines for Quneitra/Damascus/Tartus */}
          {showLabels && !compact && (
            <g className="pointer-events-none" direction="ltr">
              {GOVERNORATES.map((g) => {
                const label = lang === 'ar' ? g.nameAr : g.nameEn;
                const info = govFillsAfter[g.id];
                const dInfo = changeMode && changeDeltas?.[g.id];
                const valueStr = dInfo
                  ? `${dInfo.delta >= 0 ? '+' : ''}${formatShortVal(dInfo.delta)}`
                  : formatShortVal(info.value);
                const isSel = selectedGovId === g.id;
                const isHov = hoveredGov === g.id;
                const callout = LEADER_CALLOUTS[g.id];

                if (callout) {
                  const ex = callout.elbowX ?? (g.cx + callout.tx) / 2;
                  return (
                    <g key={`lbl-${g.id}`}>
                      <polyline
                        points={`${g.cx},${g.cy} ${ex},${callout.ty} ${callout.tx + (callout.anchor === 'end' ? 4 : -4)},${callout.ty}`}
                        fill="none"
                        stroke={isSel ? '#22d3ee' : 'rgba(203,213,225,0.6)'}
                        strokeWidth={isSel ? 1.4 : 0.9}
                      />
                      <circle
                        cx={g.cx}
                        cy={g.cy}
                        r={isSel ? 3.2 : 2.3}
                        fill={isSel ? '#22d3ee' : '#f8fafc'}
                        stroke="#070a0f"
                        strokeWidth={1}
                      />
                      <text
                        x={callout.tx}
                        y={callout.ty - 2}
                        textAnchor={callout.anchor}
                        fill={isSel ? '#67e8f9' : isHov ? '#ffffff' : '#e2e8f0'}
                        fontSize={10}
                        fontWeight={isSel || isHov ? 600 : 500}
                        style={{ paintOrder: 'stroke', stroke: 'rgba(7,10,15,0.9)', strokeWidth: 3 }}
                      >
                        {label}
                      </text>
                      <text
                        x={callout.tx}
                        y={callout.ty + 10}
                        textAnchor={callout.anchor}
                        fill={isSel ? '#a5f3fc' : '#cbd5e1'}
                        fontSize={9.5}
                        fontWeight={600}
                        className="font-data"
                        style={{ paintOrder: 'stroke', stroke: 'rgba(7,10,15,0.9)', strokeWidth: 3 }}
                      >
                        {valueStr}
                      </text>
                    </g>
                  );
                }

                const dx = g.labelOffset?.[0] ?? 0;
                const dy = g.labelOffset?.[1] ?? 0;
                const isLarge = g.areaKm2 >= 5000;
                return (
                  <g key={`lbl-${g.id}`}>
                    <text
                      x={g.cx + dx}
                      y={g.cy + dy - (isLarge ? 2 : 0)}
                      textAnchor="middle"
                      fill={isSel ? '#67e8f9' : isHov ? '#ffffff' : 'rgba(248,250,252,0.94)'}
                      fontSize={isLarge ? 10.8 : 9.6}
                      fontWeight={isSel || isHov ? 600 : 500}
                      style={{ paintOrder: 'stroke', stroke: 'rgba(7,10,15,0.88)', strokeWidth: 3.2 }}
                    >
                      {label}
                    </text>
                    <text
                      x={g.cx + dx}
                      y={g.cy + dy + (isLarge ? 11 : 10)}
                      textAnchor="middle"
                      fill={isSel ? '#a5f3fc' : '#f1f5f9'}
                      fontSize={isLarge ? 10 : 9}
                      fontWeight={600}
                      className="font-data"
                      style={{ paintOrder: 'stroke', stroke: 'rgba(7,10,15,0.9)', strokeWidth: 3 }}
                    >
                      {valueStr}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Before/After Interactive Split Handle */}
          {compareDate && (
            <g>
              <line x1={splitX} y1={0} x2={splitX} y2={MAP_VIEWBOX.height} stroke="#22d3ee" strokeWidth={2} />
              <g
                className="cursor-ew-resize"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDraggingSplit(true);
                }}
              >
                <rect x={splitX - 18} y={0} width={36} height={MAP_VIEWBOX.height} fill="transparent" />
                <circle cx={splitX} cy={MAP_VIEWBOX.height / 2} r={14} fill="#0d121a" stroke="#22d3ee" strokeWidth={2} />
                <path
                  d={`M${splitX - 4},${MAP_VIEWBOX.height / 2 - 4} L${splitX - 8},${MAP_VIEWBOX.height / 2} L${splitX - 4},${MAP_VIEWBOX.height / 2 + 4} M${splitX + 4},${MAP_VIEWBOX.height / 2 - 4} L${splitX + 8},${MAP_VIEWBOX.height / 2} L${splitX + 4},${MAP_VIEWBOX.height / 2 + 4}`}
                  fill="none"
                  stroke="#e0f2fe"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          )}

          {/* North Arrow */}
          {!compact && (
            <g transform={`translate(${MAP_VIEWBOX.width - 42}, 38)`} className="pointer-events-none">
              <circle cx={0} cy={0} r={16} fill="rgba(13,18,26,0.75)" stroke="rgba(255,255,255,0.14)" />
              <polygon points="0,-11 -4,4 0,1 4,4" fill="#22d3ee" />
              <text x={0} y={13} textAnchor="middle" fill="#cbd5e1" fontSize={8} fontWeight={600}>
                {t.explorer.north}
              </text>
            </g>
          )}

          {/* Scale Bar */}
          {!compact && (
            <g transform={`translate(${MAP_VIEWBOX.width - scaleBarPx - 36}, ${MAP_VIEWBOX.height - 40})`} className="pointer-events-none">
              <rect x={-10} y={-18} width={scaleBarPx + 24} height={28} rx={6} fill="rgba(13,18,26,0.78)" stroke="rgba(255,255,255,0.09)" />
              <line x1={0} y1={0} x2={scaleBarPx} y2={0} stroke="#e2e8f0" strokeWidth={1.8} />
              <line x1={0} y1={-4} x2={0} y2={4} stroke="#e2e8f0" strokeWidth={1.5} />
              <line x1={scaleBarPx / 2} y1={-3} x2={scaleBarPx / 2} y2={3} stroke="#94a3b8" strokeWidth={1} />
              <line x1={scaleBarPx} y1={-4} x2={scaleBarPx} y2={4} stroke="#e2e8f0" strokeWidth={1.5} />
              <text x={0} y={-7} fill="#cbd5e1" fontSize={9.5} className="font-data">0</text>
              <text x={scaleBarPx} y={-7} textAnchor="end" fill="#cbd5e1" fontSize={9.5} className="font-data">100 km</text>
            </g>
          )}
        </svg>

        {compareDate && (
          <>
            <div className="pointer-events-none absolute top-3 start-3 px-2.5 py-1 rounded-md bg-[#0b1018]/90 border border-white/15 text-[11px] font-medium text-slate-200 font-data">
              {t.explorer.before}: {formatMonthLabel(compareDate, lang)}
            </div>
            <div className="pointer-events-none absolute top-3 end-3 px-2.5 py-1 rounded-md bg-[#0b1018]/90 border border-cyan-400/40 text-[11px] font-medium text-cyan-200 font-data">
              {t.explorer.after}: {formatMonthLabel(date, lang)}
            </div>
          </>
        )}

        {!compact && (
          <div className="pointer-events-none absolute bottom-3 start-3 px-2 py-0.5 rounded-md bg-[#0b1018]/85 border border-white/10 text-[10.5px] text-slate-300 font-data">
            {cursorSvg && cursorSvg.lon >= 34 && cursorSvg.lon <= 44 && cursorSvg.lat >= 31 && cursorSvg.lat <= 38.5
              ? `${cursorSvg.lat.toFixed(3)}°N, ${cursorSvg.lon.toFixed(3)}°E`
              : '35.000°N, 38.500°E'}
          </div>
        )}

        {/* Floating Tooltip */}
        {hoverGeo && hoverInfo && (
          <div
            className="pointer-events-none absolute z-20 w-[212px] rounded-[10px] bg-[#0a0f17]/95 border border-white/15 px-3 py-2.5 shadow-xl backdrop-blur-sm text-[12px]"
            style={{
              left: Math.min(Math.max(10, tooltipPos.x + 14), Math.max(10, tooltipPos.w - 224)),
              top: Math.min(Math.max(10, tooltipPos.y - 12), Math.max(10, tooltipPos.h - 130)),
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-semibold text-slate-100 truncate">
                {lang === 'ar' ? hoverGeo.nameAr : hoverGeo.nameEn}
              </span>
              <span className="font-data text-[10px] text-slate-400">{hoverGeo.code}</span>
            </div>

            {changeMode && hoverChange ? (
              <div className="space-y-1">
                <div className="flex justify-between font-data">
                  <span className="text-slate-400">Δ {t.layers[layer]}</span>
                  <span className={hoverChange.delta >= 0 ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                    {hoverChange.delta >= 0 ? '+' : ''}
                    {hoverChange.delta.toFixed(spec.decimals)} {spec.unit}
                  </span>
                </div>
                <div className="flex justify-between font-data text-[11px] text-slate-400">
                  <span>{hoverChange.beforeVal.toFixed(spec.decimals)} → {hoverChange.afterVal.toFixed(spec.decimals)}</span>
                  <span>{hoverGeo.areaKm2.toLocaleString()} km²</span>
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex justify-between items-baseline">
                  <span className="text-slate-400">{t.layers[layer]}</span>
                  <span className="font-data font-semibold text-cyan-200">
                    {hoverInfo.value.toFixed(spec.decimals)} <span className="text-[10px] text-slate-400">{spec.unit}</span>
                  </span>
                </div>
                {hoverBefore && compareDate && (
                  <div className="flex justify-between text-[11px] font-data text-slate-300">
                    <span>{formatMonthLabel(compareDate, lang, true)}</span>
                    <span>{hoverBefore.value.toFixed(spec.decimals)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">{t.explorer.anomaly}</span>
                  <span className={`font-data font-medium ${hoverInfo.anomaly >= 0 ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {hoverInfo.anomaly >= 0 ? '+' : ''}
                    {hoverInfo.anomaly.toFixed(spec.decimals)}
                  </span>
                </div>
                <div className="pt-1 mt-1 border-t border-white/10 text-[11px] text-slate-300 flex justify-between">
                  <span>{classifyIndex(layer, hoverInfo.value, lang)}</span>
                  <span className="font-data text-slate-400">{hoverGeo.areaKm2.toLocaleString()} km²</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Legend Bar with Area-Weighted Mean Marker */}
      {showLegend && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 border-t border-white/[0.08] bg-[#0a0f17]/95">
          <div className="flex items-center gap-2 text-[11px] whitespace-nowrap">
            <span className="uppercase tracking-[0.08em] text-slate-300 font-medium">
              {changeMode ? t.change.diffMap : t.layers[layer]}
            </span>
            {layer !== 'ndvi' && layer !== 'ndwi' && (
              <span className="font-data text-slate-400">({spec.unit})</span>
            )}
          </div>

          <div className="flex-1 max-w-[340px] min-w-[160px] pt-3">
            <div className="relative">
              {/* Area-weighted mean marker */}
              <div
                className="absolute -top-3.5 -translate-x-1/2 flex flex-col items-center pointer-events-none z-10"
                style={{ left: `${meanPct}%` }}
                title={lang === 'ar' ? 'المتوسط الموزون بالمساحة' : 'Area-weighted mean'}
              >
                <span className="text-[9px] leading-none font-data font-semibold text-cyan-200 whitespace-nowrap mb-0.5">
                  {lang === 'ar' ? 'م ' : 'μ '}
                  {weightedMean >= 0 && changeMode ? '+' : ''}
                  {weightedMean.toFixed(spec.decimals)}
                </span>
                <span className="w-0 h-0 border-l-[3.5px] border-r-[3.5px] border-t-[4.5px] border-l-transparent border-r-transparent border-t-cyan-300" />
              </div>

              <div
                className="h-2 w-full rounded-full border border-white/10 relative overflow-hidden"
                style={{
                  background: `linear-gradient(to right, ${legendStops.map((s) => `${s.color} ${s.offset * 100}%`).join(', ')})`,
                }}
              >
                <div
                  className="absolute inset-y-0 w-[1.5px] bg-white shadow-[0_0_4px_#000]"
                  style={{ left: `${meanPct}%` }}
                />
              </div>
            </div>

            <div className="flex justify-between mt-1 text-[10px] font-data text-slate-400">
              {changeMode ? (
                <>
                  <span>-{changeMaxAbs.toFixed(spec.decimals)}</span>
                  <span>0</span>
                  <span>+{changeMaxAbs.toFixed(spec.decimals)}</span>
                </>
              ) : (
                spec.ticks.map((tk) => <span key={tk}>{tk}</span>)
              )}
            </div>
          </div>

          {!compact && selectedGovId && onSelectGov && (
            <button
              type="button"
              onClick={() => onSelectGov(null)}
              className="text-[11px] text-cyan-300 hover:text-cyan-200 underline-offset-2 hover:underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded px-1"
            >
              {t.clearFilter}: {lang === 'ar' ? GOV_BY_ID[selectedGovId].nameAr : GOV_BY_ID[selectedGovId].nameEn}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
