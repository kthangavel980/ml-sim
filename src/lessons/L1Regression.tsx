import { useMemo, useState } from 'react';
import Plot from '../components/Plot';
import { Explore, Lesson, Metric, Predict, Quiz, Slider } from '../components/UI';
import { GRID, fmt, makeData, mse, polyfit } from '../lib/regression';
import { C, XY_LAYOUT, line, pts } from './common';

export default function L1Regression() {
  const [slope, setSlope] = useState(0);
  const [intercept, setIntercept] = useState(0);
  const [showBest, setShowBest] = useState(false);
  const [seed, setSeed] = useState(7);

  const data = useMemo(() => makeData(25, 0.2, 'linear', seed), [seed]);
  const best = useMemo(() => polyfit(data.x, data.y, 1), [data]);
  const yours = [intercept, slope];
  const yourMse = mse(yours, data);
  const bestMse = mse(best, data);
  const gap = yourMse - bestMse;

  const traces = [
    pts(data.x, data.y, 'Data (x, y)', C.train),
    line(GRID, GRID.map((g) => intercept + slope * g), 'Your line', C.you),
    ...(showBest ? [line(GRID, GRID.map((g) => best[0] + best[1] * g), 'Least-squares line', C.fit, { line: { color: C.fit, width: 3, dash: 'dash' } })] : []),
  ];

  return (
    <Lesson
      number={1}
      title="Introduction to Regression"
      goal="Understand supervised learning: a model learns a mapping from features (x) to labels (y) using example pairs."
      concept={
        <>
          <p>
            In <b>supervised learning</b> each example is a pair: a <b>feature</b> <i>x</i> (the input) and a <b>label</b> <i>y</i>{' '}
            (the answer). <b>Regression</b> means the label is a continuous number. The simplest regression model is a line:
          </p>
          <p className="eq">ŷ = w₁·x + w₀</p>
          <p>
            "Learning" means choosing the weights <i>w₁</i> (slope) and <i>w₀</i> (intercept) so predictions ŷ land close to the true
            labels. Below, <b>you</b> are the learning algorithm: fit the line by hand.
          </p>
        </>
      }
    >
      <Predict
        prompt="The least-squares line is the one that minimizes total squared error. If you hand-fit a line that passes exactly through two of the data points, will it beat the least-squares line?"
        options={['Yes, passing through points is the best possible', 'No, it will usually have higher error', 'They will always tie']}
        answer={1}
        reveal="The best line balances error across all points; it may pass through none of them. Try it: line your slope up with two points and compare MSE."
      />

      <Explore
        controls={
          <>
            <Slider label="Slope w₁" value={slope} min={-2} max={2} step={0.05} onChange={setSlope} display={(v) => v.toFixed(2)} />
            <Slider label="Intercept w₀" value={intercept} min={-1} max={1} step={0.05} onChange={setIntercept} display={(v) => v.toFixed(2)} />
            <label className="check">
              <input type="checkbox" checked={showBest} onChange={(e) => setShowBest(e.target.checked)} /> Reveal least-squares line
            </label>
            <button className="ghost" onClick={() => setSeed((s) => s + 1)}>
              New dataset
            </button>
          </>
        }
        plot={<Plot data={traces} layout={XY_LAYOUT} />}
        side={
          <>
            <Metric label="Your MSE" value={fmt(yourMse)} tone="train" />
            <Metric label="Best possible MSE" value={showBest ? fmt(bestMse) : '—'} tone="neutral" />
            <Metric label={showBest ? 'Best weights' : 'Gap to best'} value={showBest ? `w₁=${best[1].toFixed(2)}, w₀=${best[0].toFixed(2)}` : gap < 0.005 ? 'Very close!' : fmt(gap)} tone="val" />
          </>
        }
        note={
          <>
            <b>Observe:</b> Try to drive "Gap to best" near zero without revealing the answer. Notice that the error never reaches zero:
            the points are noisy, so no line can pass through all of them.
          </>
        }
      />

      <Quiz
        title="Check your understanding"
        questions={[
          {
            prompt: 'In a dataset predicting house price from square footage, what is the label?',
            options: ['Square footage', 'House price', 'The slope of the line', 'The number of houses'],
            correct: 1,
            hints: ['Square footage is the input the model sees, which is the feature.', undefined, 'The slope is a model weight, learned from data.', 'That is the dataset size.'],
            explain: 'The label is the quantity we want to predict; square footage is the feature.',
          },
          {
            prompt: 'Why can\'t the best line reach an MSE of exactly zero on this data?',
            options: ['The algorithm is not trained long enough', 'The labels contain random noise a line cannot reproduce', 'MSE is always at least 1', 'There are too many points'],
            correct: 1,
            hints: ['Least squares has a closed-form solution; there is no "longer training".', undefined, 'Look at your metric panel: MSE is well below 1.', 'More points would not make the noise go away.'],
            explain: 'Each label is the true trend plus random noise. A line captures the trend, but not the noise.',
          },
        ]}
      />
    </Lesson>
  );
}
