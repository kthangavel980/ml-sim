import { useMemo, useState } from 'react';
import Plot from '../components/Plot';
import { Lesson, Predict, Quiz, Slider } from '../components/UI';
import { GRID, TARGETS, clipY, curve, fmt, makeData, mse, polyfit } from '../lib/regression';
import { C, XY_LAYOUT, line, pts } from './common';

const MODELS = [
  { label: 'Underfit', defaultDeg: 1, tone: '#0ea5e9', blurb: 'Too simple: misses the pattern. High error everywhere.' },
  { label: 'Good fit', defaultDeg: 3, tone: '#16a34a', blurb: 'Captures the trend, ignores the noise.' },
  { label: 'Overfit', defaultDeg: 14, tone: '#dc2626', blurb: 'Memorizes noise: tiny training error, poor on new data.' },
];

export default function L4Overfit() {
  const [n, setN] = useState(15);
  const [noise, setNoise] = useState(0.2);
  const [seed, setSeed] = useState(4);
  const [degs, setDegs] = useState(MODELS.map((m) => m.defaultDeg));
  const [showTruth, setShowTruth] = useState(true);

  const data = useMemo(() => makeData(n, noise, 'sine', seed), [n, noise, seed]);
  // A large fresh sample from the same process stands in for "unseen data".
  const fresh = useMemo(() => makeData(500, noise, 'sine', seed + 5000), [noise, seed]);

  return (
    <Lesson
      number={4}
      title="Overfitting and Underfitting"
      goal="Compare a too-simple, a well-matched, and a too-complex model on the same data, and see which ones actually generalize."
      concept={
        <>
          <p>
            <b>Underfitting</b>: the model is too simple to represent the real pattern, so it is wrong on training data and new data
            alike. <b>Overfitting</b>: the model is so flexible that it fits the random noise in this particular sample. Its training
            error is excellent, but it fails on new data because that noise won't repeat.
          </p>
          <p>
            The goal is not the lowest training error. The goal is a model that captures the <b>signal</b> and ignores the{' '}
            <b>noise</b>. The "Error on new data" number below shows what really matters.
          </p>
        </>
      }
    >
      <Predict
        prompt="Which of the three models will have the LOWEST training error?"
        options={['Underfit (degree 1)', 'Good fit (degree 3)', 'Overfit (degree 14)']}
        answer={2}
        reveal="The most flexible model always wins on training error, because it can bend through nearly every point. Now check which one wins on new data."
      />

      <section className="card explore">
        <div className="card-head">
          <h3>Explore</h3>
          <span className="pill muted">Simulation</span>
        </div>
        <div className="row-controls">
          <Slider label="Sample size n" value={n} min={8} max={80} onChange={setN} />
          <Slider label="Noise level σ" value={noise} min={0} max={0.6} step={0.02} onChange={setNoise} display={(v) => v.toFixed(2)} />
          <div className="btn-col">
            <button className="ghost" onClick={() => setSeed((s) => s + 1)}>
              Draw a new sample
            </button>
            <label className="check">
              <input type="checkbox" checked={showTruth} onChange={(e) => setShowTruth(e.target.checked)} /> True function
            </label>
          </div>
        </div>
        <div className="three-up">
          {MODELS.map((m, i) => {
            const c = polyfit(data.x, data.y, degs[i]);
            const fit = curve(c);
            const tr = mse(c, data);
            const te = mse(c, fresh);
            return (
              <div key={m.label} className="panel" style={{ borderTopColor: m.tone }}>
                <div className="panel-head">
                  <b style={{ color: m.tone }}>{m.label}</b>
                  <span className="muted">{m.blurb}</span>
                </div>
                <Slider label="Degree" value={degs[i]} min={0} max={18} onChange={(v) => setDegs((d) => d.map((x, j) => (j === i ? v : x)))} />
                <Plot
                  height={260}
                  data={[
                    pts(data.x, data.y, 'Training data', C.train, { marker: { color: C.train, size: 6 } }),
                    ...(showTruth ? [line(GRID, GRID.map(TARGETS.sine.f), 'Truth', C.truth, { line: { color: C.truth, width: 2, dash: 'dot' } })] : []),
                    line(fit.x, clipY(fit.y), 'Fit', m.tone),
                  ]}
                  layout={{ ...XY_LAYOUT, showlegend: false, margin: { l: 35, r: 10, t: 10, b: 30 }, xaxis: { ...XY_LAYOUT.xaxis, title: '' }, yaxis: { ...XY_LAYOUT.yaxis, title: '' } }}
                />
                <div className="mini-metrics">
                  <div>
                    <span>Training error</span>
                    <b style={{ color: C.train }}>{fmt(tr)}</b>
                  </div>
                  <div>
                    <span>Error on new data</span>
                    <b style={{ color: C.val }}>{fmt(te)}</b>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="observe">
          <b>Observe:</b> Click "Draw a new sample" several times. The underfit and good-fit curves barely move. The overfit curve
          changes wildly each time, because it is shaped by noise. Then raise n to 80: the overfit model calms down. More data
          makes it harder to memorize noise.
        </div>
      </section>

      <Quiz
        title="Check your understanding"
        questions={[
          {
            prompt: 'A model has training MSE 0.001 but MSE on new data of 3.2. What is most likely happening?',
            options: ['Underfitting', 'Overfitting', 'A good fit', 'The data has no noise'],
            correct: 1,
            hints: ['An underfit model would have high training error too.', undefined, 'A good fit performs similarly on training and new data.', 'Near-zero training error on noisy data is the warning sign here, not evidence of zero noise.'],
            explain: 'A huge gap between training and new-data error is the signature of overfitting: the model memorized its training sample.',
          },
          {
            prompt: 'Set noise σ to 0 and the overfit degree to 14. What happens to its error on new data, and why?',
            options: [
              'It explodes, because degree 14 always overfits',
              'It becomes small, because with no noise there is nothing to memorize except the true pattern',
              'It is unchanged',
              'It equals the underfit model\'s error',
            ],
            correct: 1,
            hints: ['Test it: set σ to 0 and read the right-hand panel.', undefined, 'Move the noise slider and watch the overfit panel\'s numbers.', 'The underfit model still can\'t represent the curve, even with no noise.'],
            explain: 'Overfitting is fitting noise. With clean data the flexible model mostly recovers the truth (it can still misbehave at the edges where data is sparse).',
          },
          {
            prompt: 'Which change most directly reduces overfitting for a fixed high-degree model?',
            options: ['Collect more training data', 'Add more noise', 'Increase the degree further', 'Report training error instead'],
            correct: 0,
            hints: [undefined, 'More noise gives the model more randomness to memorize.', 'More flexibility makes memorizing easier.', 'Changing what you report does not change the model.'],
            explain: 'More points constrain the curve: it can no longer weave through every point, so it is forced toward the underlying trend.',
          },
        ]}
      />
    </Lesson>
  );
}
