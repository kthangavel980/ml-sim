import { useMemo, useState } from 'react';
import Plot from '../components/Plot';
import { Explore, Lesson, Metric, Predict, Quiz, Slider } from '../components/UI';
import { clipY, curve, fmt, makeData, mse, polyfit, split } from '../lib/regression';
import { C, XY_LAYOUT, line, pts } from './common';

const MAX_DEG = 14;

export default function L5Validation() {
  const [degree, setDegree] = useState(3);
  const [n, setN] = useState(30);
  const [noise, setNoise] = useState(0.25);
  const [valFrac, setValFrac] = useState(0.3);
  const [seed, setSeed] = useState(11);

  const { train, val } = useMemo(() => split(makeData(n, noise, 'sine', seed), valFrac, seed), [n, noise, valFrac, seed]);

  const sweep = useMemo(() => {
    const degs = Array.from({ length: MAX_DEG + 1 }, (_, d) => d);
    const tr: number[] = [];
    const va: number[] = [];
    degs.forEach((d) => {
      const c = polyfit(train.x, train.y, d);
      tr.push(mse(c, train));
      va.push(mse(c, val));
    });
    const best = va.indexOf(Math.min(...va));
    return { degs, tr, va, best };
  }, [train, val]);

  const c = polyfit(train.x, train.y, degree);
  const fit = curve(c);
  const trE = sweep.tr[degree];
  const vaE = sweep.va[degree];
  const ratio = vaE / Math.max(trE, 1e-9);
  const verdict = degree < sweep.best - 1 ? 'Likely underfitting' : ratio > 3 && degree > sweep.best ? 'Overfitting: validation ≫ training' : degree === sweep.best ? 'Best validation error' : 'Reasonable';

  return (
    <Lesson
      number={5}
      title="Training, Validation, and Generalization"
      goal="Hold out a validation set to estimate how a model will perform on unseen data, and use it to choose complexity."
      concept={
        <>
          <p>
            In practice we can't draw unlimited fresh data. Instead, we <b>split</b> the data we have: the model learns from the{' '}
            <b>training set</b>, and the <b>validation set</b> is hidden from it during fitting. Validation error estimates how well the
            model <b>generalizes</b> to examples it has never seen.
          </p>
          <p>
            Plotting both errors against model complexity gives the classic picture: training error keeps falling, while validation error
            falls, bottoms out, then rises. The bottom of the validation curve is the sweet spot.
          </p>
        </>
      }
    >
      <Predict
        prompt="As the degree goes from 0 to 14, what shape will the VALIDATION error curve have?"
        options={['Steadily decreasing, like training error', 'Steadily increasing', 'Decreases, reaches a minimum, then increases (U-shape)', 'Flat']}
        answer={2}
        reveal="Validation error first falls as the model captures the trend, then rises once extra flexibility goes into memorizing noise. Check the right-hand chart."
      />

      <Explore
        controls={
          <>
            <Slider label="Polynomial degree d" value={degree} min={0} max={MAX_DEG} onChange={setDegree} />
            <Slider label="Total sample size n" value={n} min={12} max={120} onChange={setN} />
            <Slider label="Noise level σ" value={noise} min={0} max={0.6} step={0.02} onChange={setNoise} display={(v) => v.toFixed(2)} />
            <Slider label="Validation fraction" value={valFrac} min={0.1} max={0.5} step={0.05} onChange={setValFrac} display={(v) => `${Math.round(v * 100)}%`} />
            <button className="ghost" onClick={() => setSeed((s) => s + 1)}>
              Re-split / new sample
            </button>
            <Metric label="Training MSE" value={fmt(trE)} tone="train" />
            <Metric label="Validation MSE" value={fmt(vaE)} tone="val" />
            <Metric label="Diagnosis" value={verdict} tone="neutral" />
          </>
        }
        plot={
          <div className="two-up">
            <Plot
              height={330}
              data={[pts(train.x, train.y, `Train (${train.x.length})`, C.train), pts(val.x, val.y, `Validation (${val.x.length})`, C.val, { marker: { color: C.val, size: 9, symbol: 'diamond', line: { color: '#fff', width: 1 } } }), line(fit.x, clipY(fit.y), `Degree ${degree}`, C.fit)]}
              layout={XY_LAYOUT}
            />
            <Plot
              height={330}
              data={[
                { x: sweep.degs, y: sweep.tr, name: 'Training error', mode: 'lines+markers', type: 'scatter', line: { color: C.train, width: 3 } },
                { x: sweep.degs, y: sweep.va, name: 'Validation error', mode: 'lines+markers', type: 'scatter', line: { color: C.val, width: 3 } },
                { x: [degree], y: [vaE], name: 'Current degree', mode: 'markers', type: 'scatter', marker: { color: C.fit, size: 16, symbol: 'circle-open', line: { width: 3 } } },
              ]}
              layout={{
                xaxis: { title: { text: 'Polynomial degree (complexity)' }, dtick: 2, gridcolor: '#e2e8f0' },
                yaxis: { title: { text: 'MSE (log scale)' }, type: 'log', gridcolor: '#e2e8f0' },
                shapes: [{ type: 'line', x0: sweep.best, x1: sweep.best, yref: 'paper', y0: 0, y1: 1, line: { color: '#16a34a', dash: 'dash', width: 2 } }],
                annotations: [{ x: sweep.best, yref: 'paper', y: 1.05, text: `best = ${sweep.best}`, showarrow: false, font: { color: '#16a34a' } }],
              }}
            />
          </div>
        }
        note={
          <>
            <b>Observe:</b> Drag the degree past the green line: training error keeps dropping but validation error climbs. Now press
            "Re-split" a few times with n = 20, then with n = 120. With small data the "best" degree jumps around: a small validation set
            is a noisy estimate.
          </>
        }
      />

      <Quiz
        title="Check your understanding"
        questions={[
          {
            prompt: 'Why must the validation points be kept out of the fitting step?',
            options: [
              'To make training faster',
              'So validation error measures performance on data the model has not memorized',
              'Because validation points have more noise',
              'It is not necessary; you can fit on all points and report the error',
            ],
            correct: 1,
            hints: ['Speed is not the reason; the fit here is instant either way.', undefined, 'Both sets come from the same process with the same noise.', 'Look at the training-error curve: it would reward the most complex model every time.'],
            explain: 'If the model has seen a point, its error there is optimistic. Held-out data simulates the unseen examples we actually care about.',
          },
          {
            prompt: 'You pick the degree with the lowest validation error. What is the right way to report final performance?',
            options: ['Report that validation error', 'Report training error', 'Evaluate once on a separate test set never used for any choice', 'Average training and validation error'],
            correct: 2,
            hints: ['You used the validation set to choose the degree, so its error is now slightly optimistic.', 'Training error is the most optimistic of all.', undefined, 'Averaging two optimistic numbers is still optimistic.'],
            explain: 'Choosing a model using validation data "uses up" that data. A test set touched only once gives an unbiased final estimate.',
          },
        ]}
      />
    </Lesson>
  );
}
