import { useMemo, useState } from 'react';
import Plot from '../components/Plot';
import { Explore, Lesson, Metric, Predict, Quiz, Slider } from '../components/UI';
import { clipY, curve, fmt, makeData, mse, polyfit, polyval } from '../lib/regression';
import { C, XY_LAYOUT, line, pts } from './common';

export default function L3Loss() {
  const [degree, setDegree] = useState(1);
  const [outlier, setOutlier] = useState(0);

  const base = useMemo(() => makeData(15, 0.15, 'quadratic', 33), []);
  // Optionally push one point far away to show how squaring punishes big errors.
  const data = useMemo(() => {
    const y = base.y.slice();
    y[0] = base.y[0] + outlier;
    return { x: base.x, y };
  }, [base, outlier]);

  const c = useMemo(() => polyfit(data.x, data.y, degree), [data, degree]);
  const fit = curve(c);
  const resid = data.x.map((x, i) => data.y[i] - polyval(c, x));
  const sq = resid.map((r) => r * r);
  const mae = resid.reduce((s, r) => s + Math.abs(r), 0) / resid.length;
  const order = data.x.map((_, i) => i).sort((a, b) => data.x[a] - data.x[b]);

  // Residual segments drawn as one trace separated by nulls.
  const rx: (number | null)[] = [];
  const ry: (number | null)[] = [];
  data.x.forEach((x, i) => {
    rx.push(x, x, null);
    ry.push(data.y[i], polyval(c, x), null);
  });

  const traces = [
    { x: rx, y: ry, mode: 'lines', type: 'scatter', name: 'Residuals (y − ŷ)', line: { color: C.resid, width: 2 } },
    line(fit.x, clipY(fit.y), `Degree-${degree} fit`, C.fit),
    pts(data.x, data.y, 'Data', C.train),
  ];

  const bars = [
    {
      x: order.map((i) => `x=${data.x[i].toFixed(2)}`),
      y: order.map((i) => sq[i]),
      type: 'bar',
      name: 'Squared residual',
      marker: { color: order.map((i) => (i === 0 && outlier !== 0 ? C.val : C.resid)) },
    },
  ];

  return (
    <Lesson
      number={3}
      title="Loss Functions and Model Performance"
      goal="Measure how wrong a model is using residuals and mean squared error (MSE), the quantity least squares minimizes."
      concept={
        <>
          <p>
            A <b>residual</b> is the vertical gap between a label and the model's prediction: <i>rᵢ = yᵢ − ŷᵢ</i>. A <b>loss function</b>{' '}
            turns all residuals into one number. The most common is <b>mean squared error</b>:
          </p>
          <p className="eq">MSE = (1/n) Σ (yᵢ − ŷᵢ)²</p>
          <p>
            Squaring makes every error positive and makes large errors count much more than small ones. "Training" a regression model
            means finding the weights that make this number as small as possible on the training data.
          </p>
        </>
      }
    >
      <Predict
        prompt="One point's residual doubles (say from 0.3 to 0.6). By how much does that point's contribution to MSE grow?"
        options={['It doubles (2×)', 'It quadruples (4×)', 'It stays the same', 'It halves']}
        answer={1}
        reveal="Because the error is squared, 2× the residual means 4× the loss. Use the outlier slider below to see one bad point dominate the bar chart."
      />

      <Explore
        controls={
          <>
            <Slider label="Polynomial degree d" value={degree} min={0} max={8} onChange={setDegree} />
            <Slider label="Push one point away (outlier)" value={outlier} min={-1.5} max={1.5} step={0.1} onChange={setOutlier} display={(v) => (v === 0 ? 'off' : v.toFixed(1))} />
            <Metric label="MSE (squared)" value={fmt(mse(c, data))} tone="train" />
            <Metric label="MAE (absolute)" value={fmt(mae)} tone="neutral" />
            <Metric label="Largest single residual²" value={fmt(Math.max(...sq))} tone="val" />
          </>
        }
        plot={
          <>
            <Plot data={traces} layout={XY_LAYOUT} height={320} />
            <Plot
              data={bars}
              height={200}
              layout={{
                showlegend: false,
                title: { text: 'Each point\'s squared residual (MSE is their average)', font: { size: 12 } },
                xaxis: { showticklabels: false, gridcolor: '#e2e8f0' },
                yaxis: { title: { text: 'residual²' }, gridcolor: '#e2e8f0' },
              }}
            />
          </>
        }
        note={
          <>
            <b>Observe:</b> Red segments are residuals. At degree 0 or 1 the residuals are large and form a pattern (the model is
            missing the curve). At degree 2 they shrink and look random. Then push the outlier: watch how much its single bar
            dominates, and how the fit tilts toward it.
          </>
        }
      />

      <Quiz
        title="Check your understanding"
        questions={[
          {
            prompt: 'Residuals at degree 1 are mostly positive at the edges and negative in the middle. What does that pattern tell you?',
            options: ['The data has too much noise', 'The model is missing structure in the data (it is too simple)', 'MSE is the wrong loss', 'The model is overfitting'],
            correct: 1,
            hints: ['Noise would make residuals look random, not patterned.', undefined, 'The loss measures error; the pattern is about the model shape.', 'Overfit residuals are tiny on training data, not systematically patterned.'],
            explain: 'A systematic pattern in residuals means there is signal the model failed to capture. Random-looking residuals mean the model got the trend.',
          },
          {
            prompt: 'Compared with MAE, MSE is…',
            options: ['Less sensitive to outliers', 'More sensitive to outliers', 'Identical in every case', 'Always smaller'],
            correct: 1,
            hints: ['Push the outlier slider and compare how much each metric jumps.', undefined, 'Compare the two metrics in the panel; they differ.', 'With residuals above 1, squaring makes them bigger, not smaller.'],
            explain: 'Squaring magnifies large residuals, so a single outlier pulls MSE (and the least-squares fit) much harder than MAE.',
          },
        ]}
      />
    </Lesson>
  );
}
