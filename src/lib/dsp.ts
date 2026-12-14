// Core math for the Signal Processing module. Pure TypeScript, runs in the browser.
import { gauss, rng } from './regression';

export const TAU = 2 * Math.PI;

/** n evenly spaced sample times starting at 0 with spacing 1/fs. */
export function times(n: number, fs: number): number[] {
  return Array.from({ length: n }, (_, i) => i / fs);
}

/** Dense grid on [0, dur] used to draw the "continuous-time" signal. */
export function dense(dur: number, n = 1000): number[] {
  return Array.from({ length: n }, (_, i) => (dur * i) / (n - 1));
}

export interface Tone {
  f: number; // Hz
  a: number; // amplitude
  phi?: number; // radians
}

export function tones(t: number[], parts: Tone[]): number[] {
  return t.map((ti) => parts.reduce((s, p) => s + p.a * Math.cos(TAU * p.f * ti + (p.phi ?? 0)), 0));
}

/** Seeded white Gaussian noise of standard deviation sigma. */
export function noise(n: number, sigma: number, seed: number): number[] {
  const r = rng(seed);
  return Array.from({ length: n }, () => sigma * gauss(r));
}

export const add = (a: number[], b: number[]) => a.map((v, i) => v + b[i]);
export const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]);
export const power = (x: number[]) => x.reduce((s, v) => s + v * v, 0) / Math.max(x.length, 1);
export const db = (ratio: number) => 10 * Math.log10(Math.max(ratio, 1e-12));
/** SNR in dB of an estimate against the clean reference. */
export const snr = (clean: number[], est: number[]) => db(power(clean) / Math.max(power(sub(est, clean)), 1e-15));
export const mseOf = (a: number[], b: number[]) => power(sub(a, b));

/**
 * Apparent (aliased) frequency of a tone at f Hz sampled at fs Hz. Signed: a
 * negative value means the alias also appears phase-reversed.
 */
export function aliasSigned(f: number, fs: number): number {
  return f - fs * Math.round(f / fs);
}

/** Mid-rise uniform quantizer over [-1, 1] with 2^bits levels (values outside are clipped). */
export function quantize(x: number[], bits: number): number[] {
  const L = 2 ** bits;
  const step = 2 / L;
  return x.map((v) => {
    const k = Math.min(L - 1, Math.max(0, Math.floor((v + 1) / step)));
    return -1 + (k + 0.5) * step;
  });
}

export type WindowName = 'rect' | 'hann' | 'hamming';

export function windowFn(n: number, kind: WindowName): number[] {
  return Array.from({ length: n }, (_, i) => {
    if (kind === 'rect' || n === 1) return 1;
    const c = Math.cos((TAU * i) / (n - 1));
    return kind === 'hann' ? 0.5 - 0.5 * c : 0.54 - 0.46 * c;
  });
}

/**
 * Single-sided amplitude spectrum via a direct DFT (N ≤ ~1024 is instant).
 * Scaled so a cosine of amplitude A shows a peak of height ≈ A.
 */
export function spectrum(x: number[], fs: number, win: WindowName = 'rect'): { f: number[]; mag: number[] } {
  const n = x.length;
  const w = windowFn(n, win);
  const gain = w.reduce((s, v) => s + v, 0);
  const xs = x.map((v, i) => v * w[i]);
  const half = Math.floor(n / 2);
  const f: number[] = [];
  const mag: number[] = [];
  for (let k = 0; k <= half; k++) {
    let re = 0;
    let im = 0;
    const step = (TAU * k) / n;
    for (let i = 0; i < n; i++) {
      re += xs[i] * Math.cos(step * i);
      im -= xs[i] * Math.sin(step * i);
    }
    const scale = k === 0 || (n % 2 === 0 && k === half) ? 1 : 2;
    f.push((k * fs) / n);
    mag.push((scale * Math.hypot(re, im)) / gain);
  }
  return { f, mag };
}

/** Moving-average (boxcar) FIR with L taps. */
export function movingAverage(L: number): number[] {
  return Array(L).fill(1 / L);
}

/** Windowed-sinc low-pass FIR (Hamming window), cutoff fc Hz, odd tap count, unity DC gain. */
export function lowpass(taps: number, fc: number, fs: number): number[] {
  const m = taps - 1;
  const w = windowFn(taps, 'hamming');
  const fn = fc / fs;
  const h = Array.from({ length: taps }, (_, i) => {
    const k = i - m / 2;
    const s = k === 0 ? 2 * fn : Math.sin(TAU * fn * k) / (Math.PI * k);
    return s * w[i];
  });
  const sum = h.reduce((a, b) => a + b, 0);
  return h.map((v) => v / sum);
}

/**
 * Convolve and return an output aligned with the input (centered, same length).
 * Edges use mirror padding so the ends aren't dragged toward zero.
 */
export function filterSame(x: number[], h: number[]): number[] {
  const n = x.length;
  const half = Math.floor((h.length - 1) / 2);
  const at = (i: number) => {
    let j = i;
    while (j < 0 || j >= n) j = j < 0 ? -j : 2 * (n - 1) - j;
    return x[j];
  };
  return x.map((_, i) => {
    let s = 0;
    for (let k = 0; k < h.length; k++) s += h[k] * at(i + half - k);
    return s;
  });
}

/** Magnitude response |H(f)| on [0, fs/2]. */
export function freqResponse(h: number[], fs: number, points = 400): { f: number[]; mag: number[] } {
  const f: number[] = [];
  const mag: number[] = [];
  for (let p = 0; p < points; p++) {
    const fr = ((fs / 2) * p) / (points - 1);
    let re = 0;
    let im = 0;
    for (let k = 0; k < h.length; k++) {
      re += h[k] * Math.cos((TAU * fr * k) / fs);
      im -= h[k] * Math.sin((TAU * fr * k) / fs);
    }
    f.push(fr);
    mag.push(Math.hypot(re, im));
  }
  return { f, mag };
}

/** Magnitude response at a single frequency. */
export function gainAt(h: number[], f: number, fs: number): number {
  let re = 0;
  let im = 0;
  for (let k = 0; k < h.length; k++) {
    re += h[k] * Math.cos((TAU * f * k) / fs);
    im -= h[k] * Math.sin((TAU * f * k) / fs);
  }
  return Math.hypot(re, im);
}

/** Stem-plot helper: vertical segments from 0 to each value, separated by nulls. */
export function stems(x: number[], y: number[]): { x: (number | null)[]; y: (number | null)[] } {
  const sx: (number | null)[] = [];
  const sy: (number | null)[] = [];
  x.forEach((xi, i) => {
    sx.push(xi, xi, null);
    sy.push(0, y[i], null);
  });
  return { x: sx, y: sy };
}

export const fmtDb = (v: number) => `${v.toFixed(1)} dB`;
export const fmtHz = (v: number) => `${Number.isInteger(v) ? v : v.toFixed(1)} Hz`;
