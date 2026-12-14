import { useMemo, useState } from 'react';
import Plot from '../components/Plot';
import { Explore, Lesson, Metric, Predict, Quiz, Slider } from '../components/UI';
import { dense, tones } from '../lib/dsp';
import { S, line, timeLayout } from './common';

const DUR = 2;

export default function S1Signals() {
  const [a1, setA1] = useState(1);
  const [f1, setF1] = useState(1);
  const [phi, setPhi] = useState(0);
  const [a2, setA2] = useState(0);
  const [f2, setF2] = useState(5);

  const t = useMemo(() => dense(DUR, 1200), []);
  const c1 = tones(t, [{ a: a1, f: f1, phi: (phi * Math.PI) / 180 }]);
  const c2 = tones(t, [{ a: a2, f: f2 }]);
  const sum = c1.map((v, i) => v + c2[i]);

  return (
    <Lesson
      number={7}
      title="Signals and Sinusoids"
      goal="Describe a signal by amplitude, frequency, and phase, and see how complex signals are built by adding sinusoids."
      concept={
        <>
          <p>
            A <b>signal</b> is a quantity that changes over time: a voltage, a sound pressure, a heartbeat. The building block of signal
            processing is the <b>sinusoid</b>:
          </p>
          <p className="eq">x(t) = A · cos(2π f t + φ)</p>
          <p>
            <b>Amplitude</b> <i>A</i> sets the height, <b>frequency</b> <i>f</i> (in hertz, cycles per second) sets how fast it repeats,
            and <b>phase</b> <i>φ</i> shifts it in time. The <b>period</b> is <i>T = 1/f</i>. Almost any signal can be written as a sum of
            sinusoids, which is the idea behind every lesson in this module.
          </p>
        </>
      }
    >
      <Predict
        prompt="You add a slow 1 Hz wave to a fast 5 Hz wave of smaller amplitude. What will the sum look like?"
        options={['A single wave at 3 Hz (the average)', 'The slow wave with fast ripples riding on it', 'A flat line, because they cancel', 'A wave at 6 Hz']}
        answer={1}
        reveal="Adding sinusoids does not average their frequencies. Both stay present: the slow wave sets the overall shape and the fast one adds ripples. Set component 2's amplitude to about 0.3 to see it."
      />

      <Explore
        controls={
          <>
            <div className="muted">Component 1</div>
            <Slider label="Amplitude A₁" value={a1} min={0} max={1.5} step={0.05} onChange={setA1} display={(v) => v.toFixed(2)} />
            <Slider label="Frequency f₁" value={f1} min={0.5} max={10} step={0.5} onChange={setF1} display={(v) => `${v} Hz`} />
            <Slider label="Phase φ₁" value={phi} min={-180} max={180} step={15} onChange={setPhi} display={(v) => `${v}°`} />
            <div className="muted">Component 2</div>
            <Slider label="Amplitude A₂" value={a2} min={0} max={1} step={0.05} onChange={setA2} display={(v) => v.toFixed(2)} />
            <Slider label="Frequency f₂" value={f2} min={0.5} max={20} step={0.5} onChange={setF2} display={(v) => `${v} Hz`} />
          </>
        }
        plot={
          <Plot
            data={[
              line(t, c1, 'Component 1', S.signal, { line: { color: S.signal, width: 1.5, dash: 'dot' } }),
              ...(a2 > 0 ? [line(t, c2, 'Component 2', S.samples, { line: { color: S.samples, width: 1.5, dash: 'dot' } })] : []),
              line(t, sum, 'Sum x(t)', S.clean, { line: { color: S.filtered, width: 3 } }),
            ]}
            layout={timeLayout([0, DUR], [-2.6, 2.6])}
          />
        }
        side={
          <>
            <Metric label="Period T₁ = 1/f₁" value={`${(1 / f1).toFixed(3)} s`} tone="train" />
            <Metric label="Cycles of comp. 1 shown" value={`${(f1 * DUR).toFixed(1)}`} tone="neutral" />
            <Metric label="Time shift from φ₁" value={`${(-phi / 360 / f1).toFixed(3)} s`} tone="val" />
          </>
        }
        note={
          <>
            <b>Observe:</b> Double f₁ and count the cycles: the period halves. Move φ₁ through a full 360° and the wave returns to where it
            started. Then set f₂ = 2·f₁ and change φ₁: the <i>shape</i> of the sum changes even though neither frequency changed.
          </>
        }
      />

      <Quiz
        title="Check your understanding"
        questions={[
          {
            prompt: 'A sinusoid repeats every 0.25 seconds. What is its frequency?',
            options: ['0.25 Hz', '2.5 Hz', '4 Hz', '25 Hz'],
            correct: 2,
            hints: ['That is the period, not the frequency.', 'Check f = 1/T with T = 0.25.', undefined, 'Check f = 1/T with T = 0.25.'],
            explain: 'f = 1/T = 1/0.25 = 4 cycles per second.',
          },
          {
            prompt: 'Which change makes a sinusoid shift left or right without changing its shape or speed?',
            options: ['Amplitude', 'Frequency', 'Phase', 'Adding a second sinusoid'],
            correct: 2,
            hints: ['Amplitude stretches it vertically.', 'Frequency changes how fast it repeats.', undefined, 'That changes the shape.'],
            explain: 'Phase is a time offset: a shift of φ corresponds to a delay of φ/(2πf) seconds.',
          },
          {
            prompt: 'A 1 Hz and a 5 Hz sinusoid are added together. Which frequencies are present in the result?',
            options: ['Only 3 Hz', 'Only 5 Hz', '1 Hz and 5 Hz', '1 Hz, 5 Hz and 6 Hz'],
            correct: 2,
            hints: ['Addition does not average frequencies.', 'The slow wave is still clearly visible in the sum.', undefined, 'New frequencies come from multiplying signals, not adding them.'],
            explain: 'Addition is linear: each component keeps its own frequency. Lesson 10 shows how to read them back out.',
          },
        ]}
      />
    </Lesson>
  );
}
