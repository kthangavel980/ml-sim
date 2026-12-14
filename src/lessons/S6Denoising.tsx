import { useMemo, useState } from 'react';
import Plot from '../components/Plot';
import { Explore, Lesson, Metric, Predict, Quiz, Slider } from '../components/UI';
import { fmt } from '../lib/regression';
import { TAU, add, filterSame, mseOf, movingAverage, noise, sub, times } from '../lib/dsp';
import { S, line, timeLayout } from './common';

const FS = 200;
const N = 400;
const LS = Array.from({ length: 31 }, (_, i) => 2 * i + 1); // 1, 3, …, 61

type SigName = 'smooth' | 'pulse' | 'step' | 'fast';

const SIGNALS: Record<SigName, { label: string; f: (t: number) => number }> = {
  smooth: { label: 'Slow waves', f: (t) => Math.sin(TAU * 1 * t) + 0.5 * Math.sin(TAU * 3 * t) },
  pulse: { label: 'Wave + sharp pulse', f: (t) => 0.6 * Math.sin(TAU * t) + 1.4 * Math.exp(-(((t - 1.2) / 0.025) ** 2)) },
  step: { label: 'Step change', f: (t) => (t < 1 ? -0.6 : 0.8) + 0.25 * Math.sin(TAU * 2 * t) },
  fast: { label: 'Fast oscillation', f: (t) => Math.sin(TAU * 7 * t) },
};

function tradeoff(clean: number[], noisy: number[], sigma: number) {
  const bias2: number[] = [];
  const variance: number[] = [];
  const measured: number[] = [];
  LS.forEach((L) => {
    const h = movingAverage(L);
    bias2.push(mseOf(filterSame(clean, h), clean));
    variance.push((sigma * sigma) / L); // σ² · Σh² for equal weights 1/L
    measured.push(mseOf(filterSame(noisy, h), clean));
  });
  const total = bias2.map((b, i) => b + variance[i]);
  const best = LS[total.indexOf(Math.min(...total))];
  return { bias2, variance, total, measured, best };
}

export default function S6Denoising() {
  const [sig, setSig] = useState<SigName>('pulse');
  const [sigma, setSigma] = useState(0.3);
  const [L, setL] = useState(9);
  const [seed, setSeed] = useState(3);

  const t = useMemo(() => times(N, FS), []);
  const clean = useMemo(() => t.map(SIGNALS[sig].f), [t, sig]);
  const noisy = useMemo(() => add(clean, noise(N, sigma, seed)), [clean, sigma, seed]);
  const y = useMemo(() => filterSame(noisy, movingAverage(L)), [noisy, L]);
  const tr = useMemo(() => tradeoff(clean, noisy, sigma), [clean, noisy, sigma]);
  const i = LS.indexOf(L);

  return (
    <Lesson
      number={12}
      title="Denoising and the Bias–Variance Tradeoff"
      goal="Choose how much to smooth a noisy signal, and recognize that this is the same bias–variance tradeoff from the machine-learning module."
      concept={
        <>
          <p>
            Smoothing is a form of <b>estimation</b>: from noisy samples, we estimate the clean signal. A moving average of length <i>L</i>{' '}
            makes two kinds of error, the same two you met in Lesson 6:
          </p>
          <ul>
            <li>
              <b>Variance</b>: noise that survives the filter. Averaging <i>L</i> independent noise values divides its variance by{' '}
              <i>L</i>, so it shrinks as <i>L</i> grows.
            </li>
            <li>
              <b>Bias</b>: distortion of the true signal. A long window blurs sharp features and flattens fast oscillations, so it grows
              with <i>L</i>.
            </li>
          </ul>
          <p className="eq">expected error = bias² + σ²/L</p>
          <p>
            A short window is like a high-degree polynomial: flexible, so it follows the noise. A long window is like a low-degree one:
            stable, but too rigid to follow real detail. The best <i>L</i> depends on the signal and the noise level.
          </p>
        </>
      }
    >
      <Predict
        prompt="The signal contains a sharp, narrow pulse. As you increase the smoothing window from 1 to 61 samples, what happens to the total error?"
        options={['It falls steadily: more smoothing is always better', 'It rises steadily', 'It falls, reaches a minimum, then rises (U-shape)', 'It stays the same']}
        answer={2}
        reveal="Just like validation error vs. polynomial degree: at first averaging removes noise faster than it blurs the signal, then blurring the pulse takes over. The minimum is marked on the right-hand chart."
      />

      <Explore
        controls={
          <>
            <label className="select">
              True signal
              <select value={sig} onChange={(e) => setSig(e.target.value as SigName)}>
                {(Object.keys(SIGNALS) as SigName[]).map((k) => (
                  <option key={k} value={k}>
                    {SIGNALS[k].label}
                  </option>
                ))}
              </select>
            </label>
            <Slider label="Window length L" value={L} min={1} max={61} step={2} onChange={setL} display={(v) => `${v} samples (${((v / FS) * 1000).toFixed(0)} ms)`} />
            <Slider label="Noise σ" value={sigma} min={0.02} max={0.8} step={0.02} onChange={setSigma} display={(v) => v.toFixed(2)} />
            <button className="ghost" onClick={() => setSeed((s) => s + 1)}>
              New noise
            </button>
            <Metric label="Bias²" value={fmt(tr.bias2[i])} tone="val" />
            <Metric label="Variance σ²/L" value={fmt(tr.variance[i])} tone="train" />
            <Metric label="Measured error vs. truth" value={`${fmt(tr.measured[i])}${L === tr.best ? '  ✓ best' : ''}`} tone="neutral" />
          </>
        }
        plot={
          <div className="two-up">
            <Plot
              height={340}
              data={[
                line(t, noisy, 'Noisy', S.noisy, { line: { color: S.noisy, width: 1 } }),
                line(t, clean, 'True signal', S.clean, { line: { color: S.clean, width: 2, dash: 'dot' } }),
                line(t, y, `Smoothed (L = ${L})`, S.filtered, { line: { color: S.filtered, width: 2.5 } }),
              ]}
              layout={timeLayout([0, 2], [-2.4, 2.4])}
            />
            <Plot
              height={340}
              data={[
                { x: LS, y: tr.bias2, name: 'Bias²', mode: 'lines', type: 'scatter', line: { color: '#ea580c', width: 3 } },
                { x: LS, y: tr.variance, name: 'Variance', mode: 'lines', type: 'scatter', line: { color: '#2563eb', width: 3 } },
                { x: LS, y: tr.total, name: 'Bias² + variance', mode: 'lines', type: 'scatter', line: { color: S.filtered, width: 3 } },
                { x: LS, y: tr.measured, name: 'Measured (this noise)', mode: 'markers', type: 'scatter', marker: { color: '#0f172a', size: 5 } },
                { x: [L], y: [tr.total[i]], name: 'Current L', mode: 'markers', type: 'scatter', showlegend: false, marker: { color: S.filtered, size: 16, symbol: 'circle-open', line: { width: 3 } } },
              ]}
              layout={{
                xaxis: { title: { text: 'Window length L (more smoothing →)' }, gridcolor: '#e2e8f0' },
                yaxis: { title: { text: 'Error (log scale)' }, type: 'log', gridcolor: '#e2e8f0' },
                shapes: [{ type: 'line', x0: tr.best, x1: tr.best, yref: 'paper', y0: 0, y1: 1, line: { color: '#16a34a', dash: 'dash', width: 2 } }],
                annotations: [{ x: tr.best, yref: 'paper', y: 1.05, text: `best L = ${tr.best}`, showarrow: false, font: { color: '#16a34a' } }],
              }}
            />
          </div>
        }
        note={
          <>
            <b>Observe:</b> With the pulse signal, L = 61 squashes the pulse (high bias) while L = 1 leaves all the noise (high variance).
            Now switch to "Slow waves": the best L jumps much higher, because there's little detail to blur. Raise σ and the best L
            grows; lower it and the best L shrinks. That mirrors Lesson 6, where more noise favored simpler models.
          </>
        }
      />

      <DenoiseChallenge />

      <Quiz
        title="Check your understanding"
        questions={[
          {
            prompt: 'The noise level doubles (σ → 2σ). How should the best smoothing window change?',
            options: ['Shorter window', 'Longer window', 'No change', 'Turn smoothing off'],
            correct: 1,
            hints: ['Shorter windows leave more noise, and there is now 4× more noise variance.', undefined, 'The variance term σ²/L grows 4×, which shifts the balance.', 'That leaves all the noise in.'],
            explain: 'With more noise, variance dominates, so it pays to accept more bias in exchange for averaging more samples.',
          },
          {
            prompt: 'In this analogy, which polynomial from the ML module behaves like a moving average with L = 1 (no smoothing)?',
            options: ['Degree 0 (a constant)', 'Degree 1 (a line)', 'A very high degree that passes through every point', 'The true function'],
            correct: 2,
            hints: ['A constant ignores almost all detail, which is like a very long window.', 'A line is still quite rigid.', undefined, 'L = 1 just copies the noisy data.'],
            explain: 'L = 1 reproduces every noisy sample exactly: zero bias, maximum variance. That is overfitting.',
          },
          {
            prompt: 'In the challenge you can\'t see the true signal. What in the residual (noisy − smoothed) warns you that L is too large?',
            options: ['The residual looks like random, structureless noise', 'The residual contains recognizable shapes from the signal', 'The residual is exactly zero', 'The residual has a larger amplitude than the signal'],
            correct: 1,
            hints: ['That is what you want: only noise was removed.', undefined, 'That only happens with L = 1, which removes nothing.', 'Look at whether it has structure, not just its size.'],
            explain: 'If the smoother removed real signal, that signal shows up in the residual as a pattern. This is the signal-processing version of checking residual plots in regression.',
          },
        ]}
      />
    </Lesson>
  );
}

/** Applied task: choose a window length without seeing the true signal, judged against it afterwards. */
const ROUNDS: { sig: SigName; sigma: number }[] = [
  { sig: 'smooth', sigma: 0.4 },
  { sig: 'pulse', sigma: 0.15 },
  { sig: 'fast', sigma: 0.3 },
  { sig: 'step', sigma: 0.5 },
];

function DenoiseChallenge() {
  const [round, setRound] = useState(0);
  const [L, setL] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const r = ROUNDS[round % ROUNDS.length];

  const t = useMemo(() => times(N, FS), []);
  const clean = useMemo(() => t.map(SIGNALS[r.sig].f), [t, r]);
  const noisy = useMemo(() => add(clean, noise(N, r.sigma, 700 + round)), [clean, r, round]);
  const y = useMemo(() => filterSame(noisy, movingAverage(L)), [noisy, L]);
  const resid = sub(noisy, y);
  const scores = useMemo(() => LS.map((l) => mseOf(filterSame(noisy, movingAverage(l)), clean)), [noisy, clean]);
  const bestIdx = scores.indexOf(Math.min(...scores));
  const yours = scores[LS.indexOf(L)];
  const close = yours <= scores[bestIdx] * 1.2;

  return (
    <section className="card challenge">
      <div className="card-head">
        <h3>Challenge: denoise a hidden signal</h3>
        <span className="pill">Round {round + 1}</span>
      </div>
      <p>
        A new recording arrives and the true signal is hidden. Pick a window length using only what you can see: the smoothed output and
        the residual. Then submit to compare against the truth.
      </p>
      <div className="explore-grid">
        <div className="controls">
          <Slider label="Your window L" value={L} min={1} max={61} step={2} onChange={(v) => !submitted && setL(v)} />
          <Metric label="Residual std" value={Math.sqrt(resid.reduce((s, v) => s + v * v, 0) / N).toFixed(3)} tone="neutral" />
          {!submitted ? (
            <button className="primary" onClick={() => setSubmitted(true)}>
              Submit choice
            </button>
          ) : (
            <button
              className="ghost"
              onClick={() => {
                setRound((x) => x + 1);
                setL(1);
                setSubmitted(false);
              }}
            >
              Next recording →
            </button>
          )}
        </div>
        <div className="plot-col">
          <Plot
            height={260}
            data={[
              line(t, noisy, 'Noisy recording', S.noisy, { line: { color: S.noisy, width: 1 } }),
              line(t, y, `Your smoothing (L = ${L})`, S.filtered, { line: { color: S.filtered, width: 2.5 } }),
              ...(submitted ? [line(t, clean, 'True signal', S.clean, { line: { color: S.clean, width: 2, dash: 'dot' } })] : []),
            ]}
            layout={timeLayout([0, 2], [-2.4, 2.4])}
          />
          <Plot height={170} data={[line(t, resid, 'Residual = noisy − smoothed', S.alias, { line: { color: S.alias, width: 1 } })]} layout={timeLayout([0, 2], [-2, 2])} />
          {submitted && (
            <div className={`feedback ${close ? 'right' : 'wrong'}`}>
              {close ? <b>Strong choice. </b> : <b>Room to improve. </b>}
              Your L = {L} scored an error of {fmt(yours)} against the true signal; the best was L = {LS[bestIdx]} ({fmt(scores[bestIdx])}). The
              hidden signal was "{SIGNALS[r.sig].label.toLowerCase()}" with σ = {r.sigma}.
              {!close && L > LS[bestIdx] && ' You over-smoothed: look for signal shapes leaking into the residual.'}
              {!close && L < LS[bestIdx] && ' You under-smoothed: the output still wiggles with noise that a longer window would average out.'}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
