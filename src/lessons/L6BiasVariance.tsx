import { useMemo, useState } from 'react';
import Plot from '../components/Plot';
import { Explore, Lesson, Metric, Predict, Quiz, Slider } from '../components/UI';
import { GRID, TARGETS, TargetName, biasVariance, clipY, curve, fmt, makeData, mse, polyfit, split } from '../lib/regression';
import { C, XY_LAYOUT, line, pts } from './common';

const SWEEP = Array.from({ length: 13 }, (_, d) => d);

export default function L6BiasVariance() {
  const [degree, setDegree] = useState(3);
  const [n, setN] = useState(20);
  const [noise, setNoise] = useState(0.25);
  const [target, setTarget] = useState<TargetName>('sine');

  // Fit the same model class to many independent samples from one process.
  const ensemble = useMemo(
    () => Array.from({ length: 20 }, (_, t) => {
      const d = makeData(n, noise, target, 777 + t);
      return curve(polyfit(d.x, d.y, degree)).y;
    }),
    [n, noise, target, degree],
  );
  const meanCurve = GRID.map((_, i) => ensemble.reduce((s, y) => s + y[i], 0) / ensemble.length);

  const decomposition = useMemo(() => SWEEP.map((d) => biasVariance(d, n, noise, target, 40, 3)), [n, noise, target]);
  const bias2 = decomposition.map((r) => r.bias2);
  const variance = decomposition.map((r) => r.variance);
  const total = decomposition.map((r) => r.bias2 + r.variance + noise * noise);
  const bestDeg = total.indexOf(Math.min(...total));

  return (
    <Lesson
      number={6}
      title="Bias–Variance Tradeoff and Model Selection"
      goal="Explain overfitting and underfitting as two sources of error, and use that to choose a model for a new dataset."
      concept={
        <>
          <p>Imagine retraining the same kind of model on many different samples from the same process. Expected error on new data splits into three parts:</p>
          <p className="eq">Expected error = Bias² + Variance + Irreducible noise (σ²)</p>
          <ul>
            <li>
              <b>Bias</b>: how far the <i>average</i> model is from the truth. High when the model is too simple (underfitting).
            </li>
            <li>
              <b>Variance</b>: how much the model changes from sample to sample. High when the model is too flexible (overfitting).
            </li>
            <li>
              <b>Noise</b>: randomness in the labels. No model can remove it.
            </li>
          </ul>
          <p>Raising complexity trades bias for variance. Sample size and noise shift where the best tradeoff lands.</p>
        </>
      }
    >
      <Predict
        prompt="You keep degree fixed at 10 and increase the sample size n from 15 to 100. What happens?"
        options={['Bias drops sharply', 'Variance drops sharply', 'Noise σ² drops', 'Nothing changes']}
        answer={1}
        reveal="More data mainly reduces variance: each fit is pinned down by more points, so fits from different samples agree more. Bias depends on what the model class can represent, and noise is fixed by the process."
      />

      <Explore
        controls={
          <>
            <Slider label="Polynomial degree d" value={degree} min={0} max={12} onChange={setDegree} />
            <Slider label="Sample size n" value={n} min={10} max={100} onChange={setN} />
            <Slider label="Noise level σ" value={noise} min={0.05} max={0.6} step={0.05} onChange={setNoise} display={(v) => v.toFixed(2)} />
            <label className="select">
              True pattern
              <select value={target} onChange={(e) => setTarget(e.target.value as TargetName)}>
                {Object.entries(TARGETS).map(([k, t]) => (
                  <option key={k} value={k}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <Metric label="Bias²" value={fmt(bias2[degree])} tone="train" />
            <Metric label="Variance" value={fmt(variance[degree])} tone="val" />
            <Metric label="Best degree here" value={String(bestDeg)} tone="neutral" />
          </>
        }
        plot={
          <div className="two-up">
            <Plot
              height={330}
              data={[
                ...ensemble.map((y, i) => line(GRID, clipY(y), i === 0 ? '20 fits, 20 samples' : '', C.fit, { line: { color: 'rgba(124,58,237,0.18)', width: 1.5 }, showlegend: i === 0, hoverinfo: 'skip' })),
                line(GRID, clipY(meanCurve), 'Average fit', C.fit),
                line(GRID, GRID.map(TARGETS[target].f), 'Truth', C.truth, { line: { color: '#0f172a', width: 2, dash: 'dot' } }),
              ]}
              layout={XY_LAYOUT}
            />
            <Plot
              height={330}
              data={[
                { x: SWEEP, y: bias2, name: 'Bias²', mode: 'lines+markers', type: 'scatter', line: { color: C.train, width: 3 } },
                { x: SWEEP, y: variance, name: 'Variance', mode: 'lines+markers', type: 'scatter', line: { color: C.val, width: 3 } },
                { x: SWEEP, y: total, name: 'Total expected error', mode: 'lines', type: 'scatter', line: { color: '#0f172a', width: 3, dash: 'dash' } },
              ]}
              layout={{
                xaxis: { title: { text: 'Polynomial degree' }, gridcolor: '#e2e8f0' },
                yaxis: { title: { text: 'Error (log scale)' }, type: 'log', gridcolor: '#e2e8f0' },
                shapes: [{ type: 'line', x0: degree, x1: degree, yref: 'paper', y0: 0, y1: 1, line: { color: C.fit, width: 2 } }],
              }}
            />
          </div>
        }
        note={
          <>
            <b>Observe:</b> Left: the gap between the faint average curve and the dotted truth is <i>bias</i>; the spread of the faint
            curves is <i>variance</i>. At degree 0–1 the curves agree but are wrong. At degree 10+ they are right on average but scatter
            everywhere. Change n and σ and watch the best degree move.
          </>
        }
      />

      <ModelSelectionChallenge />

      <Quiz
        title="Module post-check"
        questions={[
          {
            prompt: 'Your model performs poorly on both training and validation data. Which fix is most likely to help?',
            options: ['Collect more data', 'Increase model complexity', 'Remove features', 'Use a smaller validation set'],
            correct: 1,
            hints: ['More data mainly reduces variance; this model has a bias problem.', undefined, 'Removing features makes the model even simpler.', 'Split size does not change how well the model fits.'],
            explain: 'Poor training error means high bias (underfitting). The model needs more capacity to represent the pattern.',
          },
          {
            prompt: 'Noise σ goes up while n stays the same. Where does the best degree usually move?',
            options: ['Higher, to capture the extra noise', 'Lower, because flexible models now have more noise to chase', 'It never changes', 'To degree 0 always'],
            correct: 1,
            hints: ['Noise is not a pattern worth capturing. Test it with the σ slider.', undefined, 'Move the σ slider and watch "Best degree here".', 'It usually drops, but not all the way to a constant.'],
            explain: 'More noise inflates variance for flexible models, so the best tradeoff shifts toward simpler models.',
          },
          {
            prompt: 'A colleague says "degree 12 got 0.0001 training error, so it\'s the best model." What is the strongest response?',
            options: [
              'Agreed; lowest error wins',
              'Training error rewards memorization; compare models on held-out data',
              'Use degree 13 for even lower error',
              'Training error is only valid for linear models',
            ],
            correct: 1,
            hints: ['Recall Lesson 4: what happened to the overfit model on new data?', undefined, 'More flexibility only lowers training error further; that\'s the problem.', 'Training error is computed the same way for any model; the issue is what it measures.'],
            explain: 'Training error almost always falls with complexity. Generalization must be judged on data the model never fit.',
          },
        ]}
      />
    </Lesson>
  );
}

/** Applied task: choose a degree for an unfamiliar dataset using only train/validation evidence. */
const SCENARIOS: { target: TargetName; n: number; noise: number }[] = [
  { target: 'cubic', n: 40, noise: 0.15 },
  { target: 'quadratic', n: 18, noise: 0.35 },
  { target: 'sine', n: 80, noise: 0.1 },
  { target: 'linear', n: 25, noise: 0.4 },
];

function ModelSelectionChallenge() {
  const [round, setRound] = useState(0);
  const [guess, setGuess] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const s = SCENARIOS[round % SCENARIOS.length];

  const { train, val } = useMemo(() => split(makeData(s.n, s.noise, s.target, 900 + round), 0.3, 900 + round), [round, s]);
  const fresh = useMemo(() => makeData(1000, s.noise, s.target, 4242 + round), [round, s]);
  const c = polyfit(train.x, train.y, guess);
  const fit = curve(c);
  const testErrors = SWEEP.map((d) => mse(polyfit(train.x, train.y, d), fresh));
  const bestTest = testErrors.indexOf(Math.min(...testErrors));
  const yourTest = testErrors[guess];
  const close = yourTest <= testErrors[bestTest] * 1.15;

  return (
    <section className="card challenge">
      <div className="card-head">
        <h3>Challenge: choose a model</h3>
        <span className="pill">Round {round + 1}</span>
      </div>
      <p>
        A new dataset arrives. You don't know the true function. Use the training and validation errors to pick a degree, then submit
        to see how it performs on 1,000 unseen points.
      </p>
      <div className="explore-grid">
        <div className="controls">
          <Slider label="Your degree" value={guess} min={0} max={12} onChange={(v) => !submitted && setGuess(v)} />
          <Metric label="Training MSE" value={fmt(mse(c, train))} tone="train" />
          <Metric label="Validation MSE" value={fmt(mse(c, val))} tone="val" />
          {!submitted ? (
            <button className="primary" onClick={() => setSubmitted(true)}>
              Submit choice
            </button>
          ) : (
            <button
              className="ghost"
              onClick={() => {
                setRound((r) => r + 1);
                setGuess(1);
                setSubmitted(false);
              }}
            >
              Next dataset →
            </button>
          )}
        </div>
        <div className="plot-col">
          <Plot
            height={300}
            data={[
              pts(train.x, train.y, 'Train', C.train),
              pts(val.x, val.y, 'Validation', C.val, { marker: { color: C.val, size: 9, symbol: 'diamond' } }),
              line(fit.x, clipY(fit.y), `Degree ${guess}`, C.fit),
              ...(submitted ? [line(GRID, GRID.map(TARGETS[s.target].f), 'True function', C.truth, { line: { color: '#0f172a', width: 2, dash: 'dot' } })] : []),
            ]}
            layout={XY_LAYOUT}
          />
          {submitted && (
            <div className={`feedback ${close ? 'right' : 'wrong'}`}>
              {close ? <b>Strong choice. </b> : <b>Room to improve. </b>}
              Your degree {guess} scored {fmt(yourTest)} on unseen data; the best degree for this sample was {bestTest} ({fmt(testErrors[bestTest])}). The
              truth was a {TARGETS[s.target].label.split(' ')[0].toLowerCase()} function with n = {s.n} and σ = {s.noise}.
              {!close && guess > bestTest && ' Your model was too flexible: validation error was the signal to back off.'}
              {!close && guess < bestTest && ' Your model was too simple: validation error was still falling at higher degrees.'}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
