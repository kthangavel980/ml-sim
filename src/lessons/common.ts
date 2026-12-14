export const C = {
  train: '#2563eb',
  val: '#ea580c',
  fit: '#7c3aed',
  truth: '#64748b',
  you: '#059669',
  resid: '#dc2626',
};

export const pts = (x: number[], y: number[], name: string, color: string, extra: object = {}) => ({
  x,
  y,
  name,
  mode: 'markers',
  type: 'scatter',
  marker: { color, size: 8, line: { color: '#fff', width: 1 } },
  ...extra,
});

export const line = (x: number[], y: (number | null)[], name: string, color: string, extra: object = {}) => ({
  x,
  y,
  name,
  mode: 'lines',
  type: 'scatter',
  line: { color, width: 3 },
  ...extra,
});

export const XY_LAYOUT = {
  xaxis: { title: { text: 'x (feature)' }, range: [-1.05, 1.05], gridcolor: '#e2e8f0', zeroline: false },
  yaxis: { title: { text: 'y (label)' }, range: [-2, 2], gridcolor: '#e2e8f0', zeroline: false },
};

// ---- Signal Processing module helpers ----

export const S = {
  signal: '#2563eb',
  samples: '#ea580c',
  alias: '#dc2626',
  filtered: '#7c3aed',
  clean: '#0f172a',
  noisy: '#94a3b8',
  response: '#059669',
};

const GRIDC = '#e2e8f0';

export const timeLayout = (range?: [number, number], yRange: [number, number] = [-2.2, 2.2]) => ({
  xaxis: { title: { text: 'Time t (s)' }, gridcolor: GRIDC, zeroline: false, ...(range ? { range } : {}) },
  yaxis: { title: { text: 'Amplitude' }, gridcolor: GRIDC, zeroline: true, zerolinecolor: '#cbd5e1', range: yRange },
});

export const freqLayout = (maxF: number, yTitle = 'Amplitude', extra: object = {}) => ({
  xaxis: { title: { text: 'Frequency f (Hz)' }, gridcolor: GRIDC, zeroline: false, range: [0, maxF] },
  yaxis: { title: { text: yTitle }, gridcolor: GRIDC, zeroline: false, rangemode: 'tozero' },
  ...extra,
});
