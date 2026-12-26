export type LayerKey =
  | 'trueColor'
  | 'ndvi'
  | 'ndwi'
  | 'lst'
  | 'rainfall'
  | 'soilMoisture';

export interface LayerSpec {
  id: LayerKey;
  unit: string;
  min: number;
  max: number;
  baselineMean: number;
  decimals: number;
  stops: Array<{ offset: number; color: string }>;
  ticks: number[];
}

export const LAYER_SPECS: Record<LayerKey, LayerSpec> = {
  trueColor: {
    id: 'trueColor',
    unit: 'refl',
    min: 0.08,
    max: 0.65,
    baselineMean: 0.28,
    decimals: 2,
    stops: [
      { offset: 0.0, color: '#8f7254' },
      { offset: 0.25, color: '#a1865f' },
      { offset: 0.5, color: '#7a7f50' },
      { offset: 0.78, color: '#426b42' },
      { offset: 1.0, color: '#1f4d2e' },
    ],
    ticks: [0.1, 0.25, 0.4, 0.55, 0.65],
  },
  ndvi: {
    id: 'ndvi',
    unit: 'index',
    min: 0.05,
    max: 0.75,
    baselineMean: 0.34,
    decimals: 2,
    stops: [
      { offset: 0.0, color: '#5c4028' },
      { offset: 0.22, color: '#9c783c' },
      { offset: 0.45, color: '#b5b84b' },
      { offset: 0.7, color: '#4ea854' },
      { offset: 1.0, color: '#0f6e3c' },
    ],
    ticks: [0.05, 0.2, 0.4, 0.6, 0.75],
  },
  ndwi: {
    id: 'ndwi',
    unit: 'index',
    min: -0.45,
    max: 0.35,
    baselineMean: -0.14,
    decimals: 2,
    stops: [
      { offset: 0.0, color: '#7a3e2e' },
      { offset: 0.32, color: '#a67b4d' },
      { offset: 0.58, color: '#4d7f8a' },
      { offset: 0.82, color: '#22a6c7' },
      { offset: 1.0, color: '#0d5ea8' },
    ],
    ticks: [-0.45, -0.25, -0.05, 0.15, 0.35],
  },
  lst: {
    id: 'lst',
    unit: '°C',
    min: 4,
    max: 48,
    baselineMean: 24.5,
    decimals: 1,
    stops: [
      { offset: 0.0, color: '#1d4f91' },
      { offset: 0.28, color: '#2a9d8f' },
      { offset: 0.52, color: '#d4b84a' },
      { offset: 0.76, color: '#e07a35' },
      { offset: 1.0, color: '#b92b27' },
    ],
    ticks: [4, 15, 26, 37, 48],
  },
  rainfall: {
    id: 'rainfall',
    unit: 'mm',
    min: 0,
    max: 145,
    baselineMean: 28,
    decimals: 0,
    stops: [
      { offset: 0.0, color: '#2c221b' },
      { offset: 0.18, color: '#4f5d66' },
      { offset: 0.42, color: '#2c7e96' },
      { offset: 0.72, color: '#2998d1' },
      { offset: 1.0, color: '#7dd3fc' },
    ],
    ticks: [0, 35, 70, 105, 145],
  },
  soilMoisture: {
    id: 'soilMoisture',
    unit: '%',
    min: 6,
    max: 54,
    baselineMean: 22,
    decimals: 1,
    stops: [
      { offset: 0.0, color: '#6b3e26' },
      { offset: 0.28, color: '#a86f38' },
      { offset: 0.52, color: '#7c9665' },
      { offset: 0.76, color: '#2e8f8a' },
      { offset: 1.0, color: '#145880' },
    ],
    ticks: [6, 18, 30, 42, 54],
  },
};

export const DIVERGING_CHANGE_STOPS: Array<{ offset: number; color: string }> = [
  { offset: 0.0, color: '#be123c' },
  { offset: 0.28, color: '#e16f45' },
  { offset: 0.5, color: '#2a3441' },
  { offset: 0.72, color: '#2aa88c' },
  { offset: 1.0, color: '#10b981' },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

export function interpolateRamp(
  tRaw: number,
  stops: Array<{ offset: number; color: string }>
): string {
  const t = Math.max(0, Math.min(1, tRaw));
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (t >= a.offset && t <= b.offset) {
      const local = (t - a.offset) / Math.max(0.0001, b.offset - a.offset);
      const [r1, g1, b1] = hexToRgb(a.color);
      const [r2, g2, b2] = hexToRgb(b.color);
      return rgbToHex(r1 + (r2 - r1) * local, g1 + (g2 - g1) * local, b1 + (b2 - b1) * local);
    }
  }
  return stops[stops.length - 1].color;
}

export function getLayerColor(layer: LayerKey, value: number): string {
  const spec = LAYER_SPECS[layer];
  const t = (value - spec.min) / (spec.max - spec.min);
  return interpolateRamp(t, spec.stops);
}

export function getChangeColor(delta: number, maxAbs: number): string {
  const t = 0.5 + (delta / Math.max(0.001, maxAbs)) * 0.5;
  return interpolateRamp(t, DIVERGING_CHANGE_STOPS);
}

export function buildGradientCss(stops: Array<{ offset: number; color: string }>, dir = 'to right'): string {
  const parts = stops.map((s) => `${s.color} ${(s.offset * 100).toFixed(0)}%`);
  return `linear-gradient(${dir}, ${parts.join(', ')})`;
}
