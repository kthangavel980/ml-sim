import { useMemo, useState } from 'react';
import Plot from '../components/Plot';
import { Explore, Lesson, Metric, Predict, Quiz, Slider } from '../components/UI';
import { db, fmtDb, power, quantize, sub, times, tones } from '../lib/dsp';
import { S, line } from './common';

const FS = 400;
const N = 400;

export default function S3Quantization() {
  const [bits, setBits] = useState(3);
  const [amp, setAmp] = useState(0.95);

  const t = useMemo(() => times(N, FS), []);
  const x = useMemo(() => tones(t, [{ a: amp, f: 2 }]), [t, amp]);
  const q = quantize(x, bits);
  const err = sub(q, x);
  const sqnr = db(power(x) / Math.max(power(err), 1e-15));
  const theory = 6.02 * bits + 1.76;
  const step = 2 / 2 ** bits;

  // Sweep of measured SQNR vs bits for the current amplitude.
  const sweep = useMemo(() => {
    const b = Array.from({ length: 16 }, (_, i) => i + 1);
    const meas = b.map((bb) => {
      const qq = quantize(x, bb);
      return db(power(x) / Math.max(power(sub(qq, x)), 1e-15));
    });
    return { b, meas, th: b.map((bb) => 6.02 * bb + 1.76) };
  }, [x]);

  return (
    <Lesson
      number={9}
      title="Quantization"
      goal="See how storing each sample with a limited number of bits introduces rounding error, and how each extra bit improves quality."
      concept={
        <>
          <p>
            Sampling discretizes <i>time</i>. <b>Quantization</b> discretizes <i>amplitude</i>: each sample is rounded to the nearest of{' '}
            <i>2<sup>b</sup></i> levels, where <i>b</i> is the number of bits. The difference between the true and stored value is the{' '}
            <b>quantization error</b>, and it behaves like a small added noise.
          </p>
          <p className="eq">SQNR ≈ 6.02·b + 1.76 dB (full-scale sine)</p>
          <p>
            Quality is measured as the <b>signal-to-quantization-noise ratio</b> (SQNR) in decibels. Each extra bit halves the step size and
            buys about 6 dB. CD audio uses 16 bits (≈ 98 dB).
          </p>
        </>
      }
    >
      <Predict
        prompt="You record a quiet sound that only uses one tenth of the converter's input range. Compared with a loud full-range sound, the SQNR will be…"
        options={['The same, since the bit depth is the same', 'About 20 dB worse', 'Better, because quiet sounds have less noise', 'Zero']}
        answer={1}
        reveal="The step size is fixed by the bit depth, so the error stays the same size while the signal shrinks by 10×: that's 20 dB less SQNR. Lower the amplitude slider and watch the measured SQNR."
      />

      <Explore
        controls={
          <>
            <Slider label="Bit depth b" value={bits} min={1} max={10} onChange={setBits} display={(v) => `${v} bits (${2 ** v} levels)`} />
            <Slider label="Signal amplitude" value={amp} min={0.05} max={1.2} step={0.05} onChange={setAmp} display={(v) => `${Math.round(v * 100)}% of range`} />
            <Metric label="Step size Δ" value={step.toFixed(4)} tone="neutral" />
            <Metric label="Measured SQNR" value={fmtDb(sqnr)} tone="train" />
            <Metric label="Theory (full-scale)" value={fmtDb(theory)} tone="val" />
            {amp > 1 && <div className="feedback wrong">Clipping: the signal exceeds the converter's range, so peaks are flattened.</div>}
          </>
        }
        plot={
          <div className="two-up">
            <Plot
              height={330}
              data={[
                line(t, x, 'Original', S.signal, { line: { color: S.signal, width: 2 } }),
                line(t, q, `Quantized (${bits}-bit)`, S.samples, { line: { color: S.samples, width: 2.5, shape: 'hv' } }),
                line(t, err.map((e) => e * 4), 'Error (×4)', S.alias, { line: { color: S.alias, width: 1 } }),
              ]}
              layout={{
                xaxis: { title: { text: 'Time t (s)' }, gridcolor: '#e2e8f0', range: [0, 0.5] },
                yaxis: { title: { text: 'Amplitude' }, gridcolor: '#e2e8f0', range: [-1.3, 1.3] },
              }}
            />
            <Plot
              height={330}
              data={[
                { x: sweep.b, y: sweep.th, name: 'Theory 6.02b + 1.76', mode: 'lines', type: 'scatter', line: { color: '#94a3b8', width: 2, dash: 'dash' } },
                { x: sweep.b, y: sweep.meas, name: 'Measured (this amplitude)', mode: 'lines+markers', type: 'scatter', line: { color: S.signal, width: 3 } },
                { x: [bits], y: [sqnr], name: 'Current', mode: 'markers', type: 'scatter', marker: { color: S.filtered, size: 16, symbol: 'circle-open', line: { width: 3 } } },
              ]}
              layout={{
                xaxis: { title: { text: 'Bits b' }, gridcolor: '#e2e8f0', dtick: 2 },
                yaxis: { title: { text: 'SQNR (dB)' }, gridcolor: '#e2e8f0' },
              }}
            />
          </div>
        }
        note={
          <>
            <b>Observe:</b> At 1–2 bits the error looks like a copy of the signal. By 6+ bits it looks like random noise. On the right, each
            bit adds about 6 dB. Drop the amplitude to 10% and the whole measured line shifts down by about 20 dB. Push it past 100% and
            the curve flattens: once the signal clips, extra bits can't help.
          </>
        }
      />

      <Quiz
        title="Check your understanding"
        questions={[
          {
            prompt: 'Going from 8-bit to 12-bit audio improves SQNR by roughly how much?',
            options: ['4 dB', '12 dB', '24 dB', '50%'],
            correct: 2,
            hints: ['Each bit is worth about 6 dB, not 1 dB.', 'That would be two bits.', undefined, 'SQNR is measured in decibels, which are logarithmic.'],
            explain: '4 extra bits × 6.02 dB ≈ 24 dB, which means 16× less error amplitude.',
          },
          {
            prompt: 'Why do engineers set recording levels so the loudest part comes close to, but not over, full scale?',
            options: [
              'Louder recordings always sound better',
              'It uses the most quantization levels (best SQNR) while avoiding clipping',
              'It reduces the sampling rate needed',
              'It removes aliasing',
            ],
            correct: 1,
            hints: ['Loudness can be changed later; lost resolution cannot.', undefined, 'Sampling rate is independent of level.', 'Aliasing depends on frequency, not level.'],
            explain: 'The step size is fixed, so a bigger signal means a higher SQNR, up to the point where it clips.',
          },
        ]}
      />
    </Lesson>
  );
}
