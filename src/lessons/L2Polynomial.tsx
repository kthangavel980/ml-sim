import { useMemo, useState } from 'react';
import Plot from '../components/Plot';
import { Explore, Lesson, Metric, Predict, Quiz, Slider } from '../components/UI';
import { GRID, TARGETS, TargetName, clipY, curve, fmt, makeData, mse, polyfit } from '../lib/regression';
import { C, XY_LAYOUT, line, pts } from './common';

function equation(c: number[]) {
  const sup = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const pow = (j: number) => String(j).split('').map((d) => sup[+d]).join('');
  return c
    .map((v, j) => `${j === 0 ? '' : v < 0 ? ' − ' : ' + '}${j === 0 ? v.toFixed(2) : Math.abs(v).toFixed(2)}${j === 0 ? '' : j === 1 ? 'x' : `x${pow(j)}`}`)
    .join('');
}

export default function L2Polynomial() {
  const [degree, setDegree] = useState(1);
  const [target, setTarget] = useState<TargetName>('sine');
  const [showTruth, setShowTruth] = useState(false);

  const data = useMemo(() => makeData(20, 0.15, target, 21), [target]);
  const c = useMemo(() => polyfit(data.x, data.y, degree), [data, degree]);
  const fit = curve(c);

  const traces = [
    pts(data.x, data.y, 'Data', C.train),
    line(fit.x, clipY(fit.y), `Degree-${degree} fit`, C.fit),
    ...(showTruth ? [line(GRID, GRID.map(TARGETS[target].f), 'True function', C.truth, { line: { color: C.truth, width: 2, dash: 'dot' } })] : []),
  ];

  return (
    <Lesson
      number={2}
      title="Polynomial Regression and Model Complexity"
      goal="See how adding polynomial terms lets a model bend, and how the polynomial degree controls model complexity."
      concept={
        <>
          <p>A line can only describe straight trends. <b>Polynomial regression</b> adds powers of x as extra features:</p>
          <p className="eq">ŷ = w₀ + w₁x + w₂x² + … + w_d x^d</p>
          <p>
            The <b>degree d</b> sets how many "bends" the curve can make. More degree means more weights, which means a more{' '}
            <b>complex</b> (more flexible) model. It is still <i>linear regression</i> in the weights, so the same least-squares math
            applies.
          </p>
        </>
      }
    >
      <Predict
        prompt="The data below follows a sine-shaped trend. What is the lowest polynomial degree that can capture one up-and-down hump plus one down-and-up dip?"
        options={['Degree 1', 'Degree 2', 'Degree 3', 'Degree 10']}
        answer={2}
        reveal="A degree-d polynomial can change direction at most d − 1 times. A sine over [−1, 1] turns twice, so degree 3 is the minimum. Step the slider from 1 to 3 to confirm."
      />

      <Explore
        controls={
          <>
            <Slider label="Polynomial degree d" value={degree} min={0} max={15} onChange={setDegree} />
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
            <label className="check">
              <input type="checkbox" checked={showTruth} onChange={(e) => setShowTruth(e.target.checked)} /> Show true function
            </label>
          </>
        }
        plot={<Plot data={traces} layout={XY_LAYOUT} />}
        side={
          <>
            <Metric label="Weights learned" value={String(c.length)} tone="neutral" />
            <Metric label="Training MSE" value={fmt(mse(c, data))} tone="train" />
            <Metric label="Model" value={degree <= 6 ? `ŷ = ${equation(c)}` : `${c.length} terms`} tone="val" />
          </>
        }
        note={
          <>
            <b>Observe:</b> Slide from degree 0 up to 15. Low degrees are too stiff to follow the data. Very high degrees start to wiggle
            between points. Hold that thought: Lesson 4 is about exactly this.
          </>
        }
      />

      <Quiz
        title="Check your understanding"
        questions={[
          {
            prompt: 'How many weights does a degree-4 polynomial model have?',
            options: ['4', '5', '8', '16'],
            correct: 1,
            hints: ['Don\'t forget the constant term w₀.', undefined, 'Count w₀ through w₄.', 'Count w₀ through w₄.'],
            explain: 'w₀, w₁, w₂, w₃, w₄: one weight per power from 0 to d, so d + 1 weights.',
          },
          {
            prompt: 'Set the true pattern to "Linear". What happens to the fitted curve as you raise the degree from 1 to 12?',
            options: [
              'It stays a perfect straight line',
              'It starts bending to chase noise, even though the true trend is straight',
              'Training error goes up',
              'The fit stops changing after degree 2',
            ],
            correct: 1,
            hints: ['Try it in the simulation: does the curve stay straight at degree 12?', undefined, 'Watch the Training MSE metric as you raise the degree.', 'Step through degrees 3 to 12 and watch the curve.'],
            explain: 'Extra flexibility gets used to fit the random noise, not the trend. Training error drops, but the curve no longer resembles a line.',
          },
        ]}
      />
    </Lesson>
  );
}
