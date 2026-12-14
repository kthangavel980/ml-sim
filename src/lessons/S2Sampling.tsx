import { useMemo, useState } from 'react';
import Plot from '../components/Plot';
import { Explore, Lesson, Metric, Predict, Quiz, Slider } from '../components/UI';
import { TAU, aliasSigned, dense, fmtHz, stems, times } from '../lib/dsp';
import { S, line, pts, timeLayout } from './common';

const DUR = 1;

export default function S2Sampling() {
  const [f, setF] = useState(3);
  const [fs, setFs] = useState(20);
  const [showAlias, setShowAlias] = useState(true);

  const t = useMemo(() => dense(DUR, 1500), []);
  const x = t.map((ti) => Math.cos(TAU * f * ti));
  const n = Math.floor(DUR * fs) + 1;
  const ts = times(n, fs);
  const xs = ts.map((ti) => Math.cos(TAU * f * ti));
  const fa = aliasSigned(f, fs);
  const aliased = Math.abs(Math.abs(fa) - f) > 1e-9;
  const recon = t.map((ti) => Math.cos(TAU * fa * ti));
  const st = stems(ts, xs);

  return (
    <Lesson
      number={8}
      title="Sampling and Aliasing"
      goal="Explain how a computer stores a continuous signal as samples, and why sampling too slowly creates false frequencies (aliasing)."
      concept={
        <>
          <p>
            A computer can't store a continuous wave. It <b>samples</b> it: it measures the value every <i>1/f<sub>s</sub></i> seconds,
            where <i>f<sub>s</sub></i> is the <b>sampling rate</b>. The question is whether the samples still uniquely describe the
            original.
          </p>
          <p className="eq">Nyquist: f &lt; f_s / 2</p>
          <p>
            The <b>Nyquist–Shannon theorem</b> says a sinusoid is captured faithfully only if its frequency is below half the sampling rate
            (the <b>Nyquist frequency</b>). Above that, the samples are identical to those of a <i>lower</i> frequency, an <b>alias</b>.
            That is why audio is sampled at 44.1 kHz: human hearing tops out near 20 kHz.
          </p>
        </>
      }
    >
      <Predict
        prompt="A 19 Hz sinusoid is sampled at 20 samples per second. What will the samples look like?"
        options={['A 19 Hz wave, just with fewer dots', 'A slow 1 Hz wave', 'Random scattered dots', 'A flat line']}
        answer={1}
        reveal="Each sample lands slightly earlier in the 19 Hz cycle than the one before, so the dots trace out a slow wave: 19 Hz aliases to |19 − 20| = 1 Hz. Set f = 19 and fs = 20 to see it."
      />

      <Explore
        controls={
          <>
            <Slider label="Signal frequency f" value={f} min={1} max={30} step={1} onChange={setF} display={fmtHz} />
            <Slider label="Sampling rate fs" value={fs} min={4} max={80} step={1} onChange={setFs} display={(v) => `${v} samples/s`} />
            <label className="check">
              <input type="checkbox" checked={showAlias} onChange={(e) => setShowAlias(e.target.checked)} /> Show what the samples imply
            </label>
            <Metric label="Nyquist frequency fs/2" value={fmtHz(fs / 2)} tone="neutral" />
            <Metric label="Apparent frequency" value={fmtHz(Math.abs(fa))} tone={aliased ? 'val' : 'train'} />
            <Metric label="Status" value={aliased ? 'ALIASED: f > fs/2' : f === fs / 2 ? 'At the limit (ambiguous)' : 'Captured faithfully'} tone="neutral" />
          </>
        }
        plot={
          <Plot
            height={380}
            data={[
              line(t, x, `True signal (${f} Hz)`, S.signal, { line: { color: S.signal, width: 2 } }),
              { ...line(st.x as number[], st.y, 'Samples', S.samples, { line: { color: S.samples, width: 1.5 } }), showlegend: false },
              pts(ts, xs, `Samples (${fs}/s)`, S.samples),
              ...(showAlias
                ? [line(t, recon, `Lowest frequency through samples (${Math.abs(fa)} Hz)`, S.alias, { line: { color: S.alias, width: 3, dash: 'dash' } })]
                : []),
            ]}
            layout={timeLayout([0, DUR], [-1.3, 1.3])}
          />
        }
        note={
          <>
            <b>Observe:</b> Fix fs = 20 and sweep f from 1 to 30. Below 10 Hz the red curve sits on the blue one. Past 10 Hz they come
            apart, and the apparent frequency <i>falls</i> as f rises, reaching 0 at f = 20 (every sample hits the same point in the cycle).
            Wagon wheels that seem to spin backwards on film are the same effect.
          </>
        }
      />

      <Quiz
        title="Check your understanding"
        questions={[
          {
            prompt: 'You need to record frequencies up to 4 kHz. What is the minimum sampling rate?',
            options: ['2 kHz', '4 kHz', 'Just above 8 kHz', '40 kHz'],
            correct: 2,
            hints: ['That is below the signal frequency itself.', 'At fs = f each sample lands at the same phase, so the wave looks flat.', undefined, 'That works but is far more than the minimum.'],
            explain: 'The Nyquist rate is twice the highest frequency. Telephone audio uses 8 kHz sampling for speech band-limited to about 3.4 kHz.',
          },
          {
            prompt: 'A 70 Hz tone is sampled at 100 Hz. At what frequency does it appear?',
            options: ['70 Hz', '30 Hz', '50 Hz', '170 Hz'],
            correct: 1,
            hints: ['70 Hz is above Nyquist (50 Hz), so it cannot appear at its true frequency.', undefined, '50 Hz is the Nyquist frequency, not the alias.', 'Aliases fold down into 0–50 Hz, not up.'],
            explain: '70 Hz folds around the 50 Hz Nyquist frequency: |70 − 100| = 30 Hz. The same folding happens in the simulator: f = 14 Hz at fs = 20 shows up as 6 Hz.',
          },
          {
            prompt: 'Why do real recording devices place an analog low-pass ("anti-aliasing") filter before the sampler?',
            options: [
              'To make the recording louder',
              'To remove content above fs/2 before it can alias into the band you care about',
              'To reduce the number of bits needed',
              'To fix the phase of the signal',
            ],
            correct: 1,
            hints: ['Filters remove content; they don\'t add gain here.', undefined, 'Bits relate to quantization (next lesson), not aliasing.', 'Phase is not the issue; false frequencies are.'],
            explain: 'Once a high frequency has been sampled, its alias is indistinguishable from a real low-frequency signal. It must be removed before sampling.',
          },
        ]}
      />
    </Lesson>
  );
}
