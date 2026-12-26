export type GovernorateId =
  | 'latakia'
  | 'tartus'
  | 'idlib'
  | 'aleppo'
  | 'hama'
  | 'homs'
  | 'raqqa'
  | 'hasakah'
  | 'deir_ez_zor'
  | 'rif_dimashq'
  | 'damascus'
  | 'quneitra'
  | 'daraa'
  | 'suwayda';

export interface GovernorateGeo {
  id: GovernorateId;
  code: string;
  nameEn: string;
  nameAr: string;
  capitalEn: string;
  capitalAr: string;
  region: 'coastal' | 'northern' | 'eastern' | 'central' | 'southern';
  areaKm2: number;
  centroid: [number, number]; // [lon, lat]
  polygon: Array<[number, number]>; // [lon, lat]
  path: string;
  cx: number;
  cy: number;
  labelOffset?: [number, number];
}

// Projection constants mapping Syria lon/lat into SVG viewBox 0 0 760 560
export const MAP_VIEWBOX = { width: 760, height: 560 };
export const LON_MIN = 35.4;
export const LON_MAX = 42.6;
export const LAT_MIN = 32.15;
export const LAT_MAX = 37.55;

export function project(lon: number, lat: number): [number, number] {
  const x = 44 + ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * (MAP_VIEWBOX.width - 88);
  const y = 30 + ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * (MAP_VIEWBOX.height - 60);
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}

export function unproject(x: number, y: number): [number, number] {
  const lon = LON_MIN + ((x - 44) / (MAP_VIEWBOX.width - 88)) * (LON_MAX - LON_MIN);
  const lat = LAT_MAX - ((y - 30) / (MAP_VIEWBOX.height - 60)) * (LAT_MAX - LAT_MIN);
  return [lon, lat];
}

function toPath(coords: Array<[number, number]>, close = true): string {
  return (
    coords
      .map(([lon, lat], idx) => {
        const [x, y] = project(lon, lat);
        return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ') + (close ? ' Z' : '')
  );
}

// Shared vertices guarantee zero gaps/overlaps between neighboring governorates
const P = {
  // Coast & NW
  c0: [35.94, 35.93] as [number, number], // Turkish coast border
  c1: [35.78, 35.53] as [number, number], // Latakia bay
  c2: [35.92, 35.24] as [number, number], // Latakia/Tartus coast
  c3: [35.88, 34.88] as [number, number], // Tartus
  c4: [35.97, 34.63] as [number, number], // N Lebanon border coast
  // Internal coastal mountain ridge
  lt_id: [36.28, 35.85] as [number, number],
  lt_hm: [36.24, 35.42] as [number, number],
  tr_hm: [36.26, 35.12] as [number, number],
  tr_ho: [36.32, 34.67] as [number, number],
  // Northern border (Turkey)
  n1: [36.46, 36.25] as [number, number],
  n2: [36.75, 36.78] as [number, number],
  n3: [37.45, 36.68] as [number, number],
  n4: [38.01, 36.84] as [number, number],
  n5: [38.94, 36.70] as [number, number],
  n6: [40.06, 36.84] as [number, number],
  n7: [41.22, 37.06] as [number, number],
  n8: [42.36, 37.34] as [number, number], // NE tip
  // Eastern border (Iraq)
  e1: [42.18, 36.76] as [number, number],
  e2: [41.28, 36.20] as [number, number],
  e3: [41.20, 35.60] as [number, number],
  e4: [41.00, 34.43] as [number, number], // Al-Bukamal
  e5: [40.42, 34.02] as [number, number],
  e6: [39.32, 33.48] as [number, number],
  e7: [38.79, 33.37] as [number, number], // Iraq-Jordan tri-point
  // Southern border (Jordan)
  s1: [37.65, 32.86] as [number, number],
  s2: [36.85, 32.33] as [number, number],
  s3: [36.12, 32.51] as [number, number],
  s4: [35.69, 32.72] as [number, number], // SW tri-point
  // Western border (Golan/Lebanon)
  w1: [35.80, 33.15] as [number, number],
  w2: [35.89, 33.42] as [number, number], // Mt Hermon
  w3: [36.14, 33.78] as [number, number],
  w4: [36.50, 34.25] as [number, number],
  w5: [36.60, 34.55] as [number, number],
  // Internal junctions
  id_al_n: [36.62, 36.24] as [number, number],
  id_al_s: [37.24, 35.64] as [number, number],
  id_hm: [36.44, 35.42] as [number, number],
  al_rq_n: [38.04, 36.75] as [number, number],
  al_rq_m: [38.18, 36.02] as [number, number],
  al_rq_s: [38.06, 35.46] as [number, number],
  hm_rq: [37.82, 35.38] as [number, number],
  hm_ho_w: [36.38, 34.96] as [number, number],
  hm_ho_e: [37.42, 35.02] as [number, number],
  hm_ho_ne: [38.12, 35.22] as [number, number],
  rq_hs_n: [39.42, 36.72] as [number, number],
  rq_hs_m: [39.55, 36.04] as [number, number],
  rq_dz_w: [39.35, 35.32] as [number, number],
  rq_ho_s: [38.58, 35.15] as [number, number],
  hs_dz_w: [39.88, 35.58] as [number, number],
  hs_dz_e: [41.15, 35.68] as [number, number],
  dz_ho_s: [39.52, 34.48] as [number, number],
  dz_ho_se: [39.96, 34.12] as [number, number],
  ho_rd_w: [36.62, 34.40] as [number, number],
  ho_rd_m: [37.48, 34.12] as [number, number],
  ho_rd_e: [38.68, 33.78] as [number, number],
  rd_sw_e: [37.24, 33.24] as [number, number],
  rd_sw_w: [36.44, 33.26] as [number, number],
  rd_dr: [36.05, 33.16] as [number, number],
  rd_qu: [35.94, 33.22] as [number, number],
  dr_sw: [36.40, 32.88] as [number, number],
  dr_sw_s: [36.45, 32.42] as [number, number],
  qu_dr: [35.95, 32.78] as [number, number],
  // Additional smooth coastal/internal curve points
  c1b: [35.80, 35.36] as [number, number],
  c3b: [35.89, 34.76] as [number, number],
  al_n_mid: [37.05, 36.62] as [number, number],
  ho_e_mid: [38.98, 33.66] as [number, number],
};

interface RawGov {
  id: GovernorateId;
  code: string;
  nameEn: string;
  nameAr: string;
  capitalEn: string;
  capitalAr: string;
  region: GovernorateGeo['region'];
  areaKm2: number;
  centroid: [number, number];
  polygon: Array<[number, number]>;
  labelOffset?: [number, number];
}

const RAW_GOVS: RawGov[] = [
  {
    id: 'latakia',
    code: 'SY-LA',
    nameEn: 'Latakia',
    nameAr: 'اللاذقية',
    capitalEn: 'Latakia',
    capitalAr: 'اللاذقية',
    region: 'coastal',
    areaKm2: 2297,
    centroid: [36.0, 35.56],
    polygon: [P.c0, P.lt_id, P.id_hm, P.lt_hm, P.c2, P.c1b, P.c1],
    labelOffset: [-14, 0],
  },
  {
    id: 'tartus',
    code: 'SY-TA',
    nameEn: 'Tartus',
    nameAr: 'طرطوس',
    capitalEn: 'Tartus',
    capitalAr: 'طرطوس',
    region: 'coastal',
    areaKm2: 1892,
    centroid: [36.05, 34.92],
    polygon: [P.c2, P.lt_hm, P.tr_hm, P.hm_ho_w, P.tr_ho, P.c4, P.c3b, P.c3],
    labelOffset: [-18, 2],
  },
  {
    id: 'idlib',
    code: 'SY-ID',
    nameEn: 'Idlib',
    nameAr: 'إدلب',
    capitalEn: 'Idlib',
    capitalAr: 'إدلب',
    region: 'northern',
    areaKm2: 6097,
    centroid: [36.68, 35.88],
    polygon: [P.lt_id, P.n1, P.id_al_n, P.id_al_s, P.id_hm],
  },
  {
    id: 'aleppo',
    code: 'SY-HL',
    nameEn: 'Aleppo',
    nameAr: 'حلب',
    capitalEn: 'Aleppo',
    capitalAr: 'حلب',
    region: 'northern',
    areaKm2: 18500,
    centroid: [37.45, 36.22],
    polygon: [P.id_al_n, P.n2, P.al_n_mid, P.n3, P.n4, P.al_rq_n, P.al_rq_m, P.al_rq_s, P.hm_rq, P.id_al_s],
  },
  {
    id: 'raqqa',
    code: 'SY-RA',
    nameEn: 'Raqqa',
    nameAr: 'الرقة',
    capitalEn: 'Raqqa',
    capitalAr: 'الرقة',
    region: 'eastern',
    areaKm2: 19616,
    centroid: [38.78, 35.98],
    polygon: [P.al_rq_n, P.n5, P.rq_hs_n, P.rq_hs_m, P.hs_dz_w, P.rq_dz_w, P.rq_ho_s, P.hm_ho_ne, P.hm_rq, P.al_rq_s, P.al_rq_m],
  },
  {
    id: 'hasakah',
    code: 'SY-HA',
    nameEn: 'Al-Hasakah',
    nameAr: 'الحسكة',
    capitalEn: 'Al-Hasakah',
    capitalAr: 'الحسكة',
    region: 'eastern',
    areaKm2: 23334,
    centroid: [40.82, 36.45],
    polygon: [P.rq_hs_n, P.n6, P.n7, P.n8, P.e1, P.e2, P.e3, P.hs_dz_e, P.hs_dz_w, P.rq_hs_m],
  },
  {
    id: 'deir_ez_zor',
    code: 'SY-DY',
    nameEn: 'Deir ez-Zor',
    nameAr: 'دير الزور',
    capitalEn: 'Deir ez-Zor',
    capitalAr: 'دير الزور',
    region: 'eastern',
    areaKm2: 33060,
    centroid: [40.22, 35.02],
    polygon: [P.hs_dz_w, P.hs_dz_e, P.e3, P.e4, P.e5, P.dz_ho_se, P.dz_ho_s, P.rq_ho_s, P.rq_dz_w],
  },
  {
    id: 'hama',
    code: 'SY-HM',
    nameEn: 'Hama',
    nameAr: 'حماة',
    capitalEn: 'Hama',
    capitalAr: 'حماة',
    region: 'central',
    areaKm2: 8883,
    centroid: [37.1, 35.22],
    polygon: [P.lt_hm, P.id_hm, P.id_al_s, P.hm_rq, P.hm_ho_ne, P.hm_ho_e, P.hm_ho_w, P.tr_hm],
  },
  {
    id: 'homs',
    code: 'SY-HI',
    nameEn: 'Homs',
    nameAr: 'حمص',
    capitalEn: 'Homs',
    capitalAr: 'حمص',
    region: 'central',
    areaKm2: 42223,
    centroid: [38.08, 34.48],
    polygon: [
      P.tr_ho,
      P.hm_ho_w,
      P.hm_ho_e,
      P.hm_ho_ne,
      P.rq_ho_s,
      P.dz_ho_s,
      P.dz_ho_se,
      P.e6,
      P.e7,
      P.ho_e_mid,
      P.ho_rd_e,
      P.ho_rd_m,
      P.ho_rd_w,
      P.w5,
    ],
  },
  {
    id: 'rif_dimashq',
    code: 'SY-RD',
    nameEn: 'Rif Dimashq',
    nameAr: 'ريف دمشق',
    capitalEn: 'Douma',
    capitalAr: 'دوما',
    region: 'southern',
    areaKm2: 18032,
    centroid: [37.05, 33.62],
    polygon: [P.w2, P.w3, P.w4, P.w5, P.ho_rd_w, P.ho_rd_m, P.ho_rd_e, P.ho_e_mid, P.e7, P.s1, P.rd_sw_e, P.rd_sw_w, P.rd_dr, P.rd_qu, P.w1],
    labelOffset: [16, -6],
  },
  {
    id: 'damascus',
    code: 'SY-DI',
    nameEn: 'Damascus',
    nameAr: 'دمشق',
    capitalEn: 'Damascus',
    capitalAr: 'دمشق',
    region: 'southern',
    areaKm2: 105,
    centroid: [36.29, 33.51],
    polygon: [
      [36.21, 33.58],
      [36.38, 33.59],
      [36.41, 33.47],
      [36.31, 33.42],
      [36.19, 33.46],
    ],
    labelOffset: [0, -14],
  },
  {
    id: 'quneitra',
    code: 'SY-QU',
    nameEn: 'Quneitra',
    nameAr: 'القنيطرة',
    capitalEn: 'Quneitra',
    capitalAr: 'القنيطرة',
    region: 'southern',
    areaKm2: 1861,
    centroid: [35.84, 33.04],
    polygon: [P.s4, P.qu_dr, P.rd_qu, P.w1, [35.72, 33.02]],
    labelOffset: [-26, 4],
  },
  {
    id: 'daraa',
    code: 'SY-DR',
    nameEn: 'Daraa',
    nameAr: 'درعا',
    capitalEn: 'Daraa',
    capitalAr: 'درعا',
    region: 'southern',
    areaKm2: 3730,
    centroid: [36.18, 32.74],
    polygon: [P.s4, P.s3, P.dr_sw_s, P.dr_sw, P.rd_sw_w, P.rd_dr, P.rd_qu, P.qu_dr],
    labelOffset: [0, 8],
  },
  {
    id: 'suwayda',
    code: 'SY-SU',
    nameEn: 'As-Suwayda',
    nameAr: 'السويداء',
    capitalEn: 'As-Suwayda',
    capitalAr: 'السويداء',
    region: 'southern',
    areaKm2: 5550,
    centroid: [36.82, 32.76],
    polygon: [P.dr_sw_s, P.s2, P.s1, P.rd_sw_e, P.rd_sw_w, P.dr_sw],
  },
];

export const GOVERNORATES: GovernorateGeo[] = RAW_GOVS.map((g) => {
  const [cx, cy] = project(g.centroid[0], g.centroid[1]);
  return {
    ...g,
    path: toPath(g.polygon, true),
    cx,
    cy,
  };
});

export const GOV_BY_ID: Record<GovernorateId, GovernorateGeo> = GOVERNORATES.reduce(
  (acc, g) => {
    acc[g.id] = g;
    return acc;
  },
  {} as Record<GovernorateId, GovernorateGeo>
);

// Major hydrological features (real lon/lat polylines)
export const EUPHRATES_RIVER_PATH = toPath(
  [
    [38.01, 36.82],
    [38.08, 36.52],
    [38.12, 36.22],
    [38.34, 35.98],
    [38.68, 35.86],
    [39.02, 35.93],
    [39.42, 35.82],
    [39.78, 35.62],
    [40.14, 35.34],
    [40.48, 35.02],
    [40.72, 34.72],
    [40.96, 34.45],
  ],
  false
);

export const KHABUR_RIVER_PATH = toPath(
  [
    [40.06, 36.82],
    [40.38, 36.64],
    [40.75, 36.50],
    [40.72, 36.15],
    [40.58, 35.72],
    [40.46, 35.22],
    [40.48, 35.02],
  ],
  false
);

export const ORONTES_RIVER_PATH = toPath(
  [
    [36.56, 34.56],
    [36.68, 34.78],
    [36.74, 35.04],
    [36.56, 35.28],
    [36.36, 35.58],
    [36.38, 35.92],
  ],
  false
);

// Lake Al-Assad reservoir polygon (along Euphrates in Raqqa/Aleppo)
export const LAKE_ASSAD_PATH = toPath(
  [
    [38.10, 36.18],
    [38.18, 36.10],
    [38.36, 35.94],
    [38.58, 35.84],
    [38.53, 35.78],
    [38.28, 35.88],
    [38.08, 36.02],
    [38.02, 36.14],
  ],
  true
);

// Sentinel-2 MGRS tile grid footprints over Syria
export interface MgrsTile {
  id: string;
  bounds: [number, number, number, number]; // [minLon, minLat, maxLon, maxLat]
  primaryGovs: GovernorateId[];
}

export const MGRS_TILES: MgrsTile[] = [
  { id: '36SYE', bounds: [35.6, 35.2, 36.5, 36.1], primaryGovs: ['latakia', 'idlib'] },
  { id: '36SYD', bounds: [35.6, 34.4, 36.5, 35.3], primaryGovs: ['tartus', 'hama', 'homs'] },
  { id: '37SBT', bounds: [36.4, 35.8, 37.5, 36.8], primaryGovs: ['aleppo', 'idlib'] },
  { id: '37SBU', bounds: [36.4, 34.9, 37.5, 35.8], primaryGovs: ['hama', 'aleppo'] },
  { id: '37SBR', bounds: [36.4, 33.9, 37.5, 34.9], primaryGovs: ['homs', 'rif_dimashq'] },
  { id: '37SBQ', bounds: [35.7, 32.4, 36.9, 33.8], primaryGovs: ['damascus', 'rif_dimashq', 'daraa', 'quneitra', 'suwayda'] },
  { id: '37SCT', bounds: [37.5, 35.8, 38.7, 36.8], primaryGovs: ['aleppo', 'raqqa'] },
  { id: '37SCU', bounds: [37.5, 34.9, 38.7, 35.8], primaryGovs: ['raqqa', 'hama', 'homs'] },
  { id: '37SCR', bounds: [37.5, 33.8, 38.7, 34.9], primaryGovs: ['homs', 'rif_dimashq'] },
  { id: '37SDT', bounds: [38.7, 35.8, 39.9, 36.8], primaryGovs: ['raqqa', 'hasakah'] },
  { id: '37SDU', bounds: [38.7, 34.8, 39.9, 35.8], primaryGovs: ['deir_ez_zor', 'raqqa'] },
  { id: '37SET', bounds: [39.9, 35.9, 41.2, 37.0], primaryGovs: ['hasakah'] },
  { id: '37SEU', bounds: [39.9, 34.6, 41.2, 35.9], primaryGovs: ['deir_ez_zor', 'hasakah'] },
  { id: '37SFT', bounds: [41.2, 36.2, 42.4, 37.3], primaryGovs: ['hasakah'] },
];

export function getTileSvgRect(bounds: [number, number, number, number]) {
  const [minLon, minLat, maxLon, maxLat] = bounds;
  const [x1, y1] = project(minLon, maxLat);
  const [x2, y2] = project(maxLon, minLat);
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}

export const GRATICULE_LONS = [36, 37, 38, 39, 40, 41, 42];
export const GRATICULE_LATS = [33, 34, 35, 36, 37];
