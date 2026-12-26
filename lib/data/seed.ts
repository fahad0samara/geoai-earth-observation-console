import { GOVERNORATES, GovernorateId, MGRS_TILES } from '@/lib/geo/syria';
import type { LayerKey } from '@/lib/data/ramps';

// Deterministic Mulberry32 PRNG — guarantees identical datasets across renders/SSR
function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface MonthlyRecord {
  date: string; // YYYY-MM
  year: number;
  month: number; // 1-12
  govId: GovernorateId;
  trueColor: number;
  ndvi: number;
  ndwi: number;
  lst: number; // °C
  rainfall: number; // mm
  soilMoisture: number; // %
  irrigationStress: number; // 0-100
  spi3: number; // Standardized Precipitation Index proxy
  waterStressShare: number; // fraction of gov area under stress 0-1
}

export interface CropProfile {
  govId: GovernorateId;
  wheat: number; // 0-100 health index
  olive: number;
  cotton: number;
  wheatShare: number; // dominance %
  oliveShare: number;
  cottonShare: number;
}

export interface ReservoirSeriesPoint {
  date: string;
  assadPct: number; // % of full capacity
  assadBcm: number; // billion cubic meters (max 11.7)
  euphratesM3s: number; // m³/s
  orontesM3s: number; // m³/s
}

export interface SatelliteScene {
  id: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  sensor: 'Sentinel-2A' | 'Sentinel-2B' | 'Landsat-8' | 'Landsat-9';
  tile: string;
  cloudPct: number;
  govIds: GovernorateId[];
  resolutionM: number;
  sunElevation: number;
}

export interface ChangeClassSummary {
  key: 'vegLoss' | 'vegGain' | 'water' | 'urban' | 'bare';
  hectares: number;
  deltaPct: number;
  color: string;
}

export interface TransitionFlow {
  from: 'cropland' | 'pasture' | 'water' | 'urban' | 'bare';
  to: 'cropland' | 'pasture' | 'water' | 'urban' | 'bare';
  hectares: number;
}

// Generate all 84 months: 2020-01 through 2026-12
export const ALL_MONTHS: string[] = [];
for (let y = 2020; y <= 2026; y++) {
  for (let m = 1; m <= 12; m++) {
    ALL_MONTHS.push(`${y}-${String(m).padStart(2, '0')}`);
  }
}

// Realistic baseline profiles per governorate (reflecting Levant agro-climatic zones)
const GOV_CLIMATE: Record<
  GovernorateId,
  { ndviBase: number; ndviAmp: number; rainWinter: number; lstMean: number; lstAmp: number; irrigBuffer: number; soilBase: number; seedOffset: number }
> = {
  latakia:      { ndviBase: 0.56, ndviAmp: 0.14, rainWinter: 128, lstMean: 21.2, lstAmp: 9.5,  irrigBuffer: 0.72, soilBase: 36, seedOffset: 11 },
  tartus:       { ndviBase: 0.55, ndviAmp: 0.13, rainWinter: 132, lstMean: 21.8, lstAmp: 9.0,  irrigBuffer: 0.70, soilBase: 37, seedOffset: 22 },
  idlib:        { ndviBase: 0.42, ndviAmp: 0.21, rainWinter: 82,  lstMean: 22.8, lstAmp: 12.6, irrigBuffer: 0.45, soilBase: 28, seedOffset: 33 },
  aleppo:       { ndviBase: 0.34, ndviAmp: 0.20, rainWinter: 64,  lstMean: 23.8, lstAmp: 13.8, irrigBuffer: 0.52, soilBase: 24, seedOffset: 44 },
  raqqa:        { ndviBase: 0.26, ndviAmp: 0.14, rainWinter: 36,  lstMean: 25.8, lstAmp: 14.5, irrigBuffer: 0.68, soilBase: 19, seedOffset: 55 },
  hasakah:      { ndviBase: 0.33, ndviAmp: 0.22, rainWinter: 58,  lstMean: 25.2, lstAmp: 15.2, irrigBuffer: 0.58, soilBase: 22, seedOffset: 66 },
  deir_ez_zor:  { ndviBase: 0.19, ndviAmp: 0.09, rainWinter: 24,  lstMean: 27.6, lstAmp: 15.0, irrigBuffer: 0.64, soilBase: 14, seedOffset: 77 },
  hama:         { ndviBase: 0.38, ndviAmp: 0.18, rainWinter: 70,  lstMean: 23.5, lstAmp: 12.8, irrigBuffer: 0.54, soilBase: 26, seedOffset: 88 },
  homs:         { ndviBase: 0.22, ndviAmp: 0.10, rainWinter: 32,  lstMean: 25.4, lstAmp: 13.4, irrigBuffer: 0.36, soilBase: 17, seedOffset: 99 },
  rif_dimashq:  { ndviBase: 0.25, ndviAmp: 0.11, rainWinter: 42,  lstMean: 24.4, lstAmp: 12.8, irrigBuffer: 0.44, soilBase: 18, seedOffset: 110 },
  damascus:     { ndviBase: 0.28, ndviAmp: 0.09, rainWinter: 46,  lstMean: 24.1, lstAmp: 12.2, irrigBuffer: 0.58, soilBase: 21, seedOffset: 121 },
  quneitra:     { ndviBase: 0.45, ndviAmp: 0.19, rainWinter: 94,  lstMean: 20.6, lstAmp: 11.4, irrigBuffer: 0.55, soilBase: 31, seedOffset: 132 },
  daraa:        { ndviBase: 0.36, ndviAmp: 0.18, rainWinter: 62,  lstMean: 23.2, lstAmp: 11.9, irrigBuffer: 0.42, soilBase: 24, seedOffset: 143 },
  suwayda:      { ndviBase: 0.31, ndviAmp: 0.14, rainWinter: 58,  lstMean: 21.6, lstAmp: 11.8, irrigBuffer: 0.34, soilBase: 22, seedOffset: 154 },
};

// Realistic multi-year climate shocks (2021 drought, 2022–23 partial recovery, 2024 wet spring, 2025 acute drought, 2026 mild recovery)
const YEAR_SHOCK: Record<number, { rainFactor: number; lstBias: number; ndviBias: number }> = {
  2020: { rainFactor: 1.06, lstBias: -0.3, ndviBias: 0.025 },
  2021: { rainFactor: 0.62, lstBias: 1.9,  ndviBias: -0.075 },
  2022: { rainFactor: 0.84, lstBias: 0.8,  ndviBias: -0.028 },
  2023: { rainFactor: 0.96, lstBias: 0.5,  ndviBias: 0.008 },
  2024: { rainFactor: 1.12, lstBias: -0.2, ndviBias: 0.036 },
  2025: { rainFactor: 0.66, lstBias: 2.1,  ndviBias: -0.068 },
  2026: { rainFactor: 0.88, lstBias: 1.1,  ndviBias: -0.018 },
};

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function round(v: number, decimals: number) {
  const f = Math.pow(10, decimals);
  return Math.round(v * f) / f;
}

// Build full monthly dataset once at module initialization
const RECORDS: MonthlyRecord[] = [];
const RECORD_MAP = new Map<string, MonthlyRecord>();

for (const gov of GOVERNORATES) {
  const cfg = GOV_CLIMATE[gov.id];
  const rng = createRng(20260501 + cfg.seedOffset * 97);

  for (const ym of ALL_MONTHS) {
    const [year, month] = ym.split('-').map(Number);
    const shock = YEAR_SHOCK[year];

    // Mediterranean precipitation curve: peaks Jan/Feb, near-zero Jun-Aug
    const rainSeason = Math.pow(Math.max(0, Math.cos(((month - 1.3) / 12) * Math.PI * 2) * 0.5 + 0.5), 1.9);
    const rainNoise = 0.78 + rng() * 0.46;
    const rainfall = round(clamp(cfg.rainWinter * rainSeason * shock.rainFactor * rainNoise, 0, 145), 1);

    // Vegetation peaks Mar-Apr in Syria's winter wheat belt, dips Aug-Sep
    const ndviSeason = Math.sin(((month - 0.8) / 12) * Math.PI * 2);
    const ndviNoise = (rng() - 0.5) * 0.045;
    const eastPenalty = gov.region === 'eastern' ? shock.ndviBias * 0.9 : shock.ndviBias;
    const ndvi = round(clamp(cfg.ndviBase + cfg.ndviAmp * ndviSeason + eastPenalty + ndviNoise, 0.06, 0.74), 3);

    // Temperature peaks July-August
    const lstSeason = -Math.cos(((month - 1.2) / 12) * Math.PI * 2);
    const lstNoise = (rng() - 0.5) * 1.9;
    const lst = round(clamp(cfg.lstMean + cfg.lstAmp * lstSeason + shock.lstBias + lstNoise, 4.2, 47.4), 1);

    // Soil moisture responds to rain + irrigation buffer
    const soilSeason = Math.cos(((month - 1.9) / 12) * Math.PI * 2);
    const soilNoise = (rng() - 0.5) * 4.2;
    const soilMoisture = round(
      clamp(
        cfg.soilBase + soilSeason * 10.5 + (shock.rainFactor - 1) * 16 + cfg.irrigBuffer * 4 + soilNoise,
        6.5,
        52.8
      ),
      1
    );

    // NDWI follows moisture and coastal/river proximity
    const ndwi = round(
      clamp(-0.36 + (soilMoisture - 8) * 0.014 + (cfg.irrigBuffer - 0.4) * 0.14 + (rng() - 0.5) * 0.04, -0.44, 0.34),
      3
    );

    // True Color reflectance proxy (higher NDVI = darker green lower reflectance)
    const trueColor = round(clamp(0.58 - ndvi * 0.62 + (rng() - 0.5) * 0.03, 0.09, 0.64), 3);

    // Irrigation stress index (0-100, higher = worse stress)
    const irrigStress = round(
      clamp(
        38 + (1 - cfg.irrigBuffer) * 32 + (24 - soilMoisture) * 1.35 + (lst - 25) * 1.05 + (rng() - 0.5) * 6,
        12,
        96
      ),
      1
    );

    // SPI-3 proxy (-2.6 extreme drought to +2.1 wet)
    const spi3 = round(
      clamp((shock.rainFactor - 0.94) * 4.2 + (rng() - 0.5) * 0.85 + (gov.region === 'coastal' ? 0.18 : gov.region === 'eastern' ? -0.15 : 0), -2.5, 2.2),
      2
    );

    const waterStressShare = round(clamp((irrigStress - 24) / 86, 0.06, 0.94), 3);

    const rec: MonthlyRecord = {
      date: ym,
      year,
      month,
      govId: gov.id,
      trueColor,
      ndvi,
      ndwi,
      lst,
      rainfall,
      soilMoisture,
      irrigationStress: irrigStress,
      spi3,
      waterStressShare,
    };
    RECORDS.push(rec);
    RECORD_MAP.set(`${ym}:${gov.id}`, rec);
  }
}

// Compute 2020-2024 climatology baseline per governorate + calendar month
export interface BaselineStats {
  ndvi: number;
  rainfall: number;
  lst: number;
  soilMoisture: number;
  ndwi: number;
  trueColor: number;
}

const BASELINE_MAP = new Map<string, BaselineStats>();

for (const gov of GOVERNORATES) {
  for (let m = 1; m <= 12; m++) {
    const subset = RECORDS.filter(
      (r) => r.govId === gov.id && r.month === m && r.year >= 2020 && r.year <= 2024
    );
    const n = Math.max(1, subset.length);
    BASELINE_MAP.set(`${gov.id}:${m}`, {
      ndvi: round(subset.reduce((s, r) => s + r.ndvi, 0) / n, 3),
      rainfall: round(subset.reduce((s, r) => s + r.rainfall, 0) / n, 1),
      lst: round(subset.reduce((s, r) => s + r.lst, 0) / n, 1),
      soilMoisture: round(subset.reduce((s, r) => s + r.soilMoisture, 0) / n, 1),
      ndwi: round(subset.reduce((s, r) => s + r.ndwi, 0) / n, 3),
      trueColor: round(subset.reduce((s, r) => s + r.trueColor, 0) / n, 3),
    });
  }
}

export function getRecord(date: string, govId: GovernorateId): MonthlyRecord {
  return (
    RECORD_MAP.get(`${date}:${govId}`) ||
    RECORD_MAP.get(`2026-04:${govId}`)!
  );
}

export function getBaseline(govId: GovernorateId, month: number): BaselineStats {
  return BASELINE_MAP.get(`${govId}:${month}`)!;
}

export function getAggregateForDate(date: string, govId: GovernorateId | null) {
  const month = Number(date.split('-')[1]);
  const targetGovs = govId ? GOVERNORATES.filter((g) => g.id === govId) : GOVERNORATES;
  const totalArea = targetGovs.reduce((s, g) => s + g.areaKm2, 0);

  let ndvi = 0;
  let ndwi = 0;
  let lst = 0;
  let rainfall = 0;
  let soilMoisture = 0;
  let trueColor = 0;
  let stressAreaKm2 = 0;
  let bNdvi = 0;
  let bRain = 0;
  let bLst = 0;
  let bSoil = 0;
  let bNdwi = 0;
  let bTrue = 0;

  for (const g of targetGovs) {
    const r = getRecord(date, g.id);
    const b = getBaseline(g.id, month);
    const w = g.areaKm2 / totalArea;
    ndvi += r.ndvi * w;
    ndwi += r.ndwi * w;
    lst += r.lst * w;
    rainfall += r.rainfall * w;
    soilMoisture += r.soilMoisture * w;
    trueColor += r.trueColor * w;
    stressAreaKm2 += g.areaKm2 * r.waterStressShare;
    bNdvi += b.ndvi * w;
    bRain += b.rainfall * w;
    bLst += b.lst * w;
    bSoil += b.soilMoisture * w;
    bNdwi += b.ndwi * w;
    bTrue += b.trueColor * w;
  }

  return {
    date,
    ndvi: round(ndvi, 3),
    ndwi: round(ndwi, 3),
    lst: round(lst, 1),
    rainfall: round(rainfall, 1),
    soilMoisture: round(soilMoisture, 1),
    trueColor: round(trueColor, 3),
    waterStressKm2: Math.round(stressAreaKm2),
    waterStressPct: round((stressAreaKm2 / totalArea) * 100, 1),
    totalAreaKm2: totalArea,
    baseline: {
      ndvi: round(bNdvi, 3),
      rainfall: round(bRain, 1),
      lst: round(bLst, 1),
      soilMoisture: round(bSoil, 1),
      ndwi: round(bNdwi, 3),
      trueColor: round(bTrue, 3),
    },
    anomalies: {
      ndvi: round(ndvi - bNdvi, 3),
      ndwi: round(ndwi - bNdwi, 3),
      lst: round(lst - bLst, 1),
      rainfallPct: bRain > 1 ? round(((rainfall - bRain) / bRain) * 100, 1) : 0,
      rainfallMm: round(rainfall - bRain, 1),
      soilMoisture: round(soilMoisture - bSoil, 1),
      trueColor: round(trueColor - bTrue, 3),
    },
  };
}

export function getLayerValue(rec: MonthlyRecord, layer: LayerKey): number {
  return rec[layer];
}

export function getLayerBaseline(govId: GovernorateId, month: number, layer: LayerKey): number {
  return getBaseline(govId, month)[layer];
}

export function getMonthlySeries(govId: GovernorateId | null) {
  return ALL_MONTHS.map((ym) => getAggregateForDate(ym, govId));
}

export function getRecordsForDate(date: string): MonthlyRecord[] {
  return GOVERNORATES.map((g) => getRecord(date, g.id));
}

// Crop profiles seeded from governorate agricultural mix + selected date conditions
const BASE_CROP_SHARES: Record<GovernorateId, [number, number, number]> = {
  latakia:     [18, 76, 6],
  tartus:      [22, 72, 6],
  idlib:       [38, 52, 10],
  aleppo:      [54, 28, 18],
  raqqa:       [52, 8,  40],
  hasakah:     [68, 4,  28],
  deir_ez_zor: [48, 6,  46],
  hama:        [48, 34, 18],
  homs:        [44, 42, 14],
  rif_dimashq: [34, 58, 8],
  damascus:    [20, 74, 6],
  quneitra:    [46, 48, 6],
  daraa:       [62, 30, 8],
  suwayda:     [44, 52, 4],
};

export function getCropProfiles(date: string): CropProfile[] {
  const rng = createRng(date.split('-').reduce((a, b) => a * 100 + Number(b), 7));
  return GOVERNORATES.map((g) => {
    const rec = getRecord(date, g.id);
    const [wheatShare, oliveShare, cottonShare] = BASE_CROP_SHARES[g.id];
    const vigFactor = (rec.ndvi / 0.55) * 68 + (100 - rec.irrigationStress) * 0.34;
    return {
      govId: g.id,
      wheat: Math.round(clamp(vigFactor + (rng() - 0.5) * 14, 18, 96)),
      olive: Math.round(clamp(vigFactor * 0.96 + 10 + (rng() - 0.5) * 12, 24, 96)),
      cotton: Math.round(clamp(vigFactor * 0.88 + (g.region === 'eastern' ? 12 : -4) + (rng() - 0.5) * 15, 16, 94)),
      wheatShare,
      oliveShare,
      cottonShare,
    };
  });
}

// Reservoir & river hydrograph series (2020-01 to 2026-12)
export const RESERVOIR_SERIES: ReservoirSeriesPoint[] = (() => {
  const rng = createRng(991177);
  let assadLevel = 72;
  return ALL_MONTHS.map((ym) => {
    const [year, month] = ym.split('-').map(Number);
    const shock = YEAR_SHOCK[year];
    const meltSeason = Math.sin(((month - 2.0) / 12) * Math.PI * 2);
    const targetPct = clamp(62 + (shock.rainFactor - 0.9) * 34 + meltSeason * 9.5, 28, 88);
    assadLevel = assadLevel * 0.68 + targetPct * 0.32 + (rng() - 0.5) * 2.2;
    const assadPct = round(clamp(assadLevel, 24, 90), 1);
    const assadBcm = round((assadPct / 100) * 11.7, 2);
    const euphratesM3s = Math.round(
      clamp(460 * shock.rainFactor + meltSeason * 145 + (rng() - 0.5) * 48, 210, 820)
    );
    const orontesM3s = Math.round(
      clamp(38 * shock.rainFactor + meltSeason * 16 + (rng() - 0.5) * 6, 12, 78)
    );
    return { date: ym, assadPct, assadBcm, euphratesM3s, orontesM3s };
  });
})();

// Synthetic Sentinel-2 / Landsat scene catalog (56 scenes across 2024-2026)
export const SATELLITE_SCENES: SatelliteScene[] = (() => {
  const rng = createRng(440012);
  const sensors: SatelliteScene['sensor'][] = ['Sentinel-2A', 'Sentinel-2B', 'Landsat-8', 'Landsat-9'];
  const list: SatelliteScene[] = [];

  for (let i = 0; i < 56; i++) {
    const year = i < 20 ? 2026 : i < 40 ? 2025 : 2024;
    const maxMonth = 12;
    const month = 1 + Math.floor(rng() * maxMonth);
    const day = 1 + Math.floor(rng() * 27);
    const sensor = sensors[Math.floor(rng() * sensors.length)];
    const tileObj = MGRS_TILES[Math.floor(rng() * MGRS_TILES.length)];
    // Higher cloud probability in winter months
    const winterBoost = month <= 3 || month >= 11 ? 26 : 4;
    const cloudPct = round(clamp(rng() * (winterBoost + 18) * (rng() > 0.72 ? 1.8 : 0.75), 0.2, 86.4), 1);
    const isS2 = sensor.startsWith('Sentinel');
    const prefix = isS2 ? (sensor === 'Sentinel-2A' ? 'S2A' : 'S2B') : sensor === 'Landsat-8' ? 'LC08' : 'LC09';
    const dCompact = `${year}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}`;
    const id = `${prefix}_${tileObj.id}_${dCompact}_${String(100 + i).slice(1)}`;

    list.push({
      id,
      date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      monthKey: `${year}-${String(month).padStart(2, '0')}`,
      sensor,
      tile: tileObj.id,
      cloudPct,
      govIds: tileObj.primaryGovs,
      resolutionM: isS2 ? 10 : 30,
      sunElevation: round(28 + Math.sin(((month - 1) / 12) * Math.PI * 2 - 1.1) * 26 + (rng() - 0.5) * 4, 1),
    });
  }

  return list.sort((a, b) => b.date.localeCompare(a.date));
})();

// Bi-temporal Change Detection summary & transition flows
export function computeChangeDetection(
  beforeDate: string,
  afterDate: string,
  layer: LayerKey,
  govFilter: GovernorateId | null
) {
  const govs = govFilter ? GOVERNORATES.filter((g) => g.id === govFilter) : GOVERNORATES;
  const rows = govs.map((g) => {
    const rBefore = getRecord(beforeDate, g.id);
    const rAfter = getRecord(afterDate, g.id);
    const beforeVal = getLayerValue(rBefore, layer);
    const afterVal = getLayerValue(rAfter, layer);
    const delta = round(afterVal - beforeVal, layer === 'lst' || layer === 'rainfall' || layer === 'soilMoisture' ? 1 : 3);
    const pct = beforeVal !== 0 ? round((delta / Math.abs(beforeVal)) * 100, 1) : 0;
    return { govId: g.id, beforeVal, afterVal, delta, pct, areaKm2: g.areaKm2 };
  });

  // Compute land-cover change hectares deterministically from NDVI/NDWI delta
  let vegLossHa = 0;
  let vegGainHa = 0;
  let waterHa = 0;
  let urbanHa = 0;
  let bareHa = 0;

  const rng = createRng(beforeDate.localeCompare(afterDate) * 31 + Number(beforeDate.replace('-', '')) + Number(afterDate.replace('-', '')));

  for (const g of govs) {
    const rb = getRecord(beforeDate, g.id);
    const ra = getRecord(afterDate, g.id);
    const dNdvi = ra.ndvi - rb.ndvi;
    const dNdwi = ra.ndwi - rb.ndwi;
    const totalHa = g.areaKm2 * 100;
    if (dNdvi < 0) {
      vegLossHa += Math.abs(dNdvi) * totalHa * 0.24;
      bareHa += Math.abs(dNdvi) * totalHa * 0.14;
    } else {
      vegGainHa += dNdvi * totalHa * 0.22;
    }
    waterHa += Math.abs(dNdwi) * totalHa * 0.032;
    urbanHa += totalHa * (0.0012 + rng() * 0.0016);
  }

  const classes: ChangeClassSummary[] = [
    { key: 'vegLoss', hectares: Math.round(vegLossHa), deltaPct: -round((vegLossHa / (vegLossHa + vegGainHa + 1)) * 100, 1), color: '#f43f5e' },
    { key: 'vegGain', hectares: Math.round(vegGainHa), deltaPct: round((vegGainHa / (vegLossHa + vegGainHa + 1)) * 100, 1), color: '#10b981' },
    { key: 'water', hectares: Math.round(waterHa), deltaPct: round((waterHa / 180000) * 100, 1), color: '#22d3ee' },
    { key: 'urban', hectares: Math.round(urbanHa), deltaPct: round((urbanHa / 140000) * 100, 1), color: '#f59e0b' },
    { key: 'bare', hectares: Math.round(bareHa), deltaPct: round((bareHa / 350000) * 100, 1), color: '#94a3b8' },
  ];

  const baseScale = Math.max(4000, Math.round(govs.reduce((s, g) => s + g.areaKm2, 0) * 0.9));
  const transitions: TransitionFlow[] = [
    { from: 'cropland', to: 'cropland', hectares: Math.round(baseScale * 3.1) },
    { from: 'cropland', to: 'bare',     hectares: Math.round(Math.max(800, vegLossHa * 0.52)) },
    { from: 'cropland', to: 'pasture',  hectares: Math.round(Math.max(600, vegLossHa * 0.34)) },
    { from: 'cropland', to: 'urban',    hectares: Math.round(Math.max(420, urbanHa * 0.65)) },
    { from: 'pasture',  to: 'cropland', hectares: Math.round(Math.max(700, vegGainHa * 0.55)) },
    { from: 'pasture',  to: 'pasture',  hectares: Math.round(baseScale * 2.2) },
    { from: 'pasture',  to: 'bare',     hectares: Math.round(Math.max(650, bareHa * 0.48)) },
    { from: 'water',    to: 'water',    hectares: Math.round(baseScale * 0.62) },
    { from: 'water',    to: 'bare',     hectares: Math.round(Math.max(300, waterHa * 0.38)) },
    { from: 'bare',     to: 'cropland', hectares: Math.round(Math.max(500, vegGainHa * 0.36)) },
    { from: 'bare',     to: 'bare',     hectares: Math.round(baseScale * 2.9) },
    { from: 'bare',     to: 'urban',    hectares: Math.round(Math.max(280, urbanHa * 0.35)) },
    { from: 'urban',    to: 'urban',    hectares: Math.round(baseScale * 0.85) },
  ];

  // Build histogram bins for delta values across governorates (+ synthetic sub-grid sampling)
  const values = rows.map((r) => r.delta);
  const absMax = Math.max(layer === 'lst' ? 6 : layer === 'rainfall' ? 40 : layer === 'soilMoisture' ? 14 : 0.16, ...values.map((v) => Math.abs(v)));
  const binCount = 11;
  const binWidth = (absMax * 2) / binCount;
  const bins = Array.from({ length: binCount }, (_, idx) => {
    const start = -absMax + idx * binWidth;
    const end = start + binWidth;
    const mid = (start + end) / 2;
    return { label: mid, start, end, count: 0 };
  });

  // Count actual governorates
  for (const r of rows) {
    const idx = Math.max(0, Math.min(binCount - 1, Math.floor((r.delta + absMax) / binWidth)));
    bins[idx].count += 1;
  }

  return { rows, classes, transitions, bins, absMax };
}

export interface AlertItem {
  id: string;
  govId: GovernorateId;
  severity: 'high' | 'med' | 'low';
  groupKey: 'water_stress' | 'soil_deficit' | 'thermal';
  title: string;
  metric: string;
  detail: string;
  relTime: string;
}

export function getActiveAlerts(date: string, lang: 'en' | 'ar'): AlertItem[] {
  const alerts: AlertItem[] = [];
  const monthHash = Number(date.replace('-', '')) % 12;

  for (let i = 0; i < GOVERNORATES.length; i++) {
    const g = GOVERNORATES[i];
    const r = getRecord(date, g.id);
    const b = getBaseline(g.id, Number(date.split('-')[1]));
    const ndviDelta = r.ndvi - b.ndvi;
    const govName = lang === 'ar' ? g.nameAr : g.nameEn;
    const hoursAgo = 2 + ((i * 5 + monthHash * 3) % 42);
    const relTime =
      hoursAgo < 24
        ? lang === 'ar'
          ? `قبل ${hoursAgo} س`
          : `${hoursAgo}h ago`
        : lang === 'ar'
        ? `قبل ${Math.round(hoursAgo / 24)} ي`
        : `${Math.round(hoursAgo / 24)}d ago`;

    if (r.irrigationStress >= 74 || ndviDelta <= -0.07) {
      alerts.push({
        id: `${date}-${g.id}-crit`,
        govId: g.id,
        severity: 'high',
        groupKey: 'water_stress',
        title: lang === 'ar' ? `إجهاد مائي حرج — ${govName}` : `Critical Water Stress — ${govName}`,
        metric: `SPI-3 ${r.spi3 >= 0 ? '+' : ''}${r.spi3.toFixed(2)}`,
        detail:
          lang === 'ar'
            ? `انخفاض NDVI بمقدار ${ndviDelta.toFixed(2)} عن الأساس`
            : `NDVI ${ndviDelta >= 0 ? '+' : ''}${ndviDelta.toFixed(2)} vs baseline`,
        relTime,
      });
    } else if (r.irrigationStress >= 62 || ndviDelta <= -0.04) {
      alerts.push({
        id: `${date}-${g.id}-elev`,
        govId: g.id,
        severity: 'med',
        groupKey: 'soil_deficit',
        title: lang === 'ar' ? `عجز رطوبة مرتفع — ${govName}` : `Elevated Soil Deficit — ${govName}`,
        metric: `${r.soilMoisture.toFixed(1)}% SM`,
        detail:
          lang === 'ar'
            ? `إجهاد الري ${r.irrigationStress.toFixed(0)}/100`
            : `Irrigation stress ${r.irrigationStress.toFixed(0)}/100`,
        relTime,
      });
    } else if (r.lst - b.lst >= 1.6) {
      alerts.push({
        id: `${date}-${g.id}-heat`,
        govId: g.id,
        severity: 'low',
        groupKey: 'thermal',
        title: lang === 'ar' ? `ارتفاع حراري — ${govName}` : `Thermal Anomaly — ${govName}`,
        metric: `+${(r.lst - b.lst).toFixed(1)}°C`,
        detail:
          lang === 'ar'
            ? `حرارة السطح ${r.lst.toFixed(1)}°م`
            : `Surface temp ${r.lst.toFixed(1)}°C`,
        relTime,
      });
    }
  }

  return alerts.sort((a, b) => {
    const rank = { high: 0, med: 1, low: 2 };
    return rank[a.severity] - rank[b.severity];
  });
}

export function getTrendStats(values: number[], spiValues: number[]) {
  const n = Math.max(1, values.length);
  const mean = values.reduce((s, v) => s + v, 0) / n;
  let min = values[0] ?? 0;
  let max = values[0] ?? 0;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  // Ordinary least squares slope per year (12 months)
  const xMean = (n - 1) / 2;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dx = i - xMean;
    num += dx * (values[i] - mean);
    den += dx * dx;
  }
  const slopePerYear = den > 0 ? (num / den) * 12 : 0;
  const droughtMonths = spiValues.filter((s) => s <= -1.0).length;
  return { mean, min, max, slopePerYear, droughtMonths };
}
