// Core math for the ML module. Everything runs in the browser, no backend.

/** Seeded PRNG (mulberry32) so a "dataset" is reproducible from its seed. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Standard normal sample via Box–Muller. */
export function gauss(r: () => number) {
  const u = Math.max(r(), 1e-12);
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export type TargetName = 'linear' | 'quadratic' | 'cubic' | 'sine';

export const TARGETS: Record<TargetName, { label: string; f: (x: number) => number }> = {
  linear: { label: 'Linear  y = 0.8x + 0.2', f: (x) => 0.8 * x + 0.2 },
  quadratic: { label: 'Quadratic  y = x² − 0.3', f: (x) => x * x - 0.3 },
  cubic: { label: 'Cubic  y = x³ − 0.6x', f: (x) => x ** 3 - 0.6 * x },
  sine: { label: 'Sine  y = sin(πx)', f: (x) => Math.sin(Math.PI * x) },
};

export interface Dataset {
  x: number[];
  y: number[];
}

/** Sample n points on [-1, 1] from target f with Gaussian noise of std `noise`. */
export function makeData(n: number, noise: number, target: TargetName, seed: number): Dataset {
  const r = rng(seed);
  const f = TARGETS[target].f;
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 0; i < n; i++) {
    const xi = r() * 2 - 1;
    x.push(xi);
    y.push(f(xi) + noise * gauss(r));
  }
  return { x, y };
}

/** Random train/validation split (fraction `valFrac` goes to validation). */
export function split(d: Dataset, valFrac: number, seed: number): { train: Dataset; val: Dataset } {
  const r = rng(seed + 9973);
  const idx = d.x.map((_, i) => i).sort(() => r() - 0.5);
  const nVal = Math.max(1, Math.round(d.x.length * valFrac));
  const pick = (ids: number[]) => ({ x: ids.map((i) => d.x[i]), y: ids.map((i) => d.y[i]) });
  return { val: pick(idx.slice(0, nVal)), train: pick(idx.slice(nVal)) };
}

/**
 * Least-squares polynomial fit using Householder QR on the Vandermonde matrix.
 * QR is used instead of the normal equations because XᵀX becomes badly
 * conditioned at high degree. If there are fewer points than coefficients,
 * the degree is capped (the system would be underdetermined).
 * Returns coefficients c where p(x) = c0 + c1 x + c2 x² + ...
 */
export function polyfit(x: number[], y: number[], degree: number): number[] {
  const m = x.length;
  const p = Math.min(degree, m - 1) + 1;
  if (m === 0) return [0];
  const A: number[][] = x.map((xi) => Array.from({ length: p }, (_, j) => xi ** j));
  const b = y.slice();

  for (let k = 0; k < p; k++) {
    let norm = 0;
    for (let i = k; i < m; i++) norm += A[i][k] ** 2;
    norm = Math.sqrt(norm);
    if (norm < 1e-14) continue;
    const alpha = A[k][k] > 0 ? -norm : norm;
    const v = new Array(m).fill(0);
    v[k] = A[k][k] - alpha;
    for (let i = k + 1; i < m; i++) v[i] = A[i][k];
    let vv = 0;
    for (let i = k; i < m; i++) vv += v[i] ** 2;
    if (vv < 1e-300) continue;
    for (let j = k; j < p; j++) {
      let s = 0;
      for (let i = k; i < m; i++) s += v[i] * A[i][j];
      s = (2 * s) / vv;
      for (let i = k; i < m; i++) A[i][j] -= s * v[i];
    }
    let s = 0;
    for (let i = k; i < m; i++) s += v[i] * b[i];
    s = (2 * s) / vv;
    for (let i = k; i < m; i++) b[i] -= s * v[i];
  }

  const c = new Array(p).fill(0);
  for (let k = p - 1; k >= 0; k--) {
    let s = b[k];
    for (let j = k + 1; j < p; j++) s -= A[k][j] * c[j];
    c[k] = Math.abs(A[k][k]) < 1e-12 ? 0 : s / A[k][k];
  }
  return c;
}

export function polyval(c: number[], x: number): number {
  let s = 0;
  for (let j = c.length - 1; j >= 0; j--) s = s * x + c[j];
  return s;
}

export function mse(c: number[], d: Dataset): number {
  if (d.x.length === 0) return 0;
  let s = 0;
  for (let i = 0; i < d.x.length; i++) s += (d.y[i] - polyval(c, d.x[i])) ** 2;
  return s / d.x.length;
}

/** Evenly spaced grid on [-1, 1] for drawing smooth curves. */
export const GRID = Array.from({ length: 300 }, (_, i) => -1 + (2 * i) / 299);

export function curve(c: number[]) {
  return { x: GRID, y: GRID.map((g) => polyval(c, g)) };
}

/** Clip a curve's y-values so a wild overfit doesn't blow out the axes. */
export function clipY(y: number[], lim = 3) {
  return y.map((v) => (Math.abs(v) > lim ? null : v));
}

/**
 * Monte Carlo bias–variance decomposition for one degree:
 * fit `trials` fresh datasets, compare the average prediction to the truth.
 */
export function biasVariance(
  degree: number,
  n: number,
  noise: number,
  target: TargetName,
  trials = 40,
  baseSeed = 1,
) {
  const f = TARGETS[target].f;
  // Interior grid: polynomial extrapolation at the very edges would swamp the averages.
  const grid = GRID.filter((g, i) => i % 6 === 0 && Math.abs(g) <= 0.9);
  const preds: number[][] = [];
  for (let t = 0; t < trials; t++) {
    const d = makeData(n, noise, target, baseSeed * 1000 + t);
    const c = polyfit(d.x, d.y, degree);
    preds.push(grid.map((g) => polyval(c, g)));
  }
  let bias2 = 0;
  let variance = 0;
  grid.forEach((g, i) => {
    const mean = preds.reduce((s, p) => s + p[i], 0) / trials;
    bias2 += (mean - f(g)) ** 2;
    variance += preds.reduce((s, p) => s + (p[i] - mean) ** 2, 0) / trials;
  });
  return { bias2: bias2 / grid.length, variance: variance / grid.length };
}

export const fmt = (v: number) => (v >= 100 ? v.toExponential(1) : v.toFixed(4));
