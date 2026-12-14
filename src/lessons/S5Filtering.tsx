import { useMemo, useState } from 'react';
import Plot from '../components/Plot';
import { Explore, Lesson, Metric, Predict, Quiz, Slider } from '../components/UI';
import { add, db, filterSame, fmtDb, fmtHz, freqResponse, gainAt, lowpass, movingAverage, noise, snr, spectrum, times, tones } from '../lib/dsp';
import { S, freqLayout, line, timeLayout } from './common';

const FS = 200;
const N = 400;
const HUM = 50;

type Kind = 'ma' | 'lp';

export default function S5Filtering() {
  const [kind, setKind] = useState<Kind>('ma');
  const [L, setL] = useState(3);
  const [taps, setTaps] = useState(31);
  const [fc, setFc] = useState(15);
  const [hum, setHum] = useState(0.6);
  const [sigma, setSigma] = useState(0.15);

  const t = useMemo(() => times(N, FS), []);
  const clean = useMemo(() => tones(t, [{ a: 1, f: 2 }, { a: 0.4, f: 5, phi: 1 }]), [t]);
  const noisy = useMemo(() => add(add(clean, tones(t, [{ a: hum, f: HUM }])), noise(N, sigma, 5)), [clean, t, hum, sigma]);
  const h = useMemo(() => (kind === 'ma' ? movingAverage(L) : lowpass(taps, fc, FS)), [kind, L, taps, fc]);
  const y = useMemo(() => filterSame(noisy, h), [noisy, h]);
  const H = useMemo(() => freqResponse(h, FS), [h]);
  const spIn = useMemo(() => spectrum(noisy, FS, 'hann'), [noisy]);
  const spOut = useMemo(() => spectrum(y, FS, 'hann'), [y]);

  const snrIn = snr(clean, noisy);
  const snrOut = snr(clean, y);
  const humGain = db(gainAt(h, HUM, FS) ** 2);

  return (
    <Lesson
      number={11}
      title="Filtering and Convolution"
      goal="Remove unwanted frequencies with a digital filter, and connect the filter's time-domain weights to its frequency response."
      concept={
        <>
          <p>
            A sensor reading arrives contaminated with <b>50 Hz power-line hum</b> and random noise. A <b>finite impulse response (FIR)
            filter</b> cleans it by replacing every sample with a weighted sum of its neighbors, an operation called <b>convolution</b>:
          </p>
          <p className="eq">y[n] = Σₖ h[k] · x[n − k]</p>
          <p>
            The weights <i>h</i> fully determine which frequencies pass. The <b>moving average</b> (all weights equal to 1/L) is the
            simplest low-pass filter. A <b>windowed-sinc</b> filter is designed for a chosen <b>cutoff frequency</b>, and more taps give a
            sharper transition. The green curve below, |H(f)|, is the filter's <b>frequency response</b>: the factor by which each frequency
            is scaled.
          </p>
        </>
      }
    >
      <Predict
        prompt="The signal is sampled at 200 Hz and the hum is at 50 Hz. A 4-point moving average spans exactly one cycle of the hum. What happens to the hum?"
        options={['It is cut roughly in half', 'It is removed almost completely', 'It is unchanged, since 4 points is too short', 'It gets louder']}
        answer={1}
        reveal="Averaging over exactly one full cycle of a sinusoid gives zero: the positive and negative halves cancel. So |H(50 Hz)| = 0, a notch. Try L = 3, 4 and 5 and watch the hum gain metric."
      />

      <Explore
        controls={
          <>
            <label className="select">
              Filter type
              <select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
                <option value="ma">Moving average</option>
                <option value="lp">Windowed-sinc low-pass</option>
              </select>
            </label>
            {kind === 'ma' ? (
              <Slider label="Length L (taps)" value={L} min={1} max={25} onChange={setL} />
            ) : (
              <>
                <Slider label="Cutoff fc" value={fc} min={2} max={90} onChange={setFc} display={fmtHz} />
                <Slider label="Taps" value={taps} min={5} max={101} step={2} onChange={setTaps} />
              </>
            )}
            <Slider label="Hum amplitude" value={hum} min={0} max={1} step={0.05} onChange={setHum} display={(v) => v.toFixed(2)} />
            <Slider label="Noise σ" value={sigma} min={0} max={0.6} step={0.05} onChange={setSigma} display={(v) => v.toFixed(2)} />
            <Metric label="SNR before" value={fmtDb(snrIn)} tone="neutral" />
            <Metric label="SNR after" value={fmtDb(snrOut)} tone={snrOut > snrIn ? 'train' : 'val'} />
            <Metric label="Hum gain |H(50 Hz)|" value={humGain < -60 ? '< −60 dB (notch)' : fmtDb(humGain)} tone="val" />
          </>
        }
        plot={
          <>
            <Plot
              height={260}
              data={[
                line(t, noisy, 'Noisy input', S.noisy, { line: { color: S.noisy, width: 1 } }),
                line(t, clean, 'Clean (hidden truth)', S.clean, { line: { color: S.clean, width: 2, dash: 'dot' } }),
                line(t, y, 'Filtered output', S.filtered, { line: { color: S.filtered, width: 2.5 } }),
              ]}
              layout={timeLayout([0, 2], [-2.6, 2.6])}
            />
            <Plot
              height={280}
              data={[
                line(spIn.f, spIn.mag, 'Input spectrum', S.noisy, { line: { color: S.noisy, width: 1.5 } }),
                line(spOut.f, spOut.mag, 'Output spectrum', S.filtered, { line: { color: S.filtered, width: 2 } }),
                line(H.f, H.mag, 'Filter response |H(f)|', S.response, { line: { color: S.response, width: 3 } }),
              ]}
              layout={freqLayout(100, 'Amplitude / gain', {
                shapes: [{ type: 'line', x0: HUM, x1: HUM, yref: 'paper', y0: 0, y1: 1, line: { color: S.alias, dash: 'dot', width: 1.5 } }],
                annotations: [{ x: HUM, yref: 'paper', y: 1.06, text: '50 Hz hum', showarrow: false, font: { color: S.alias } }],
              })}
            />
          </>
        }
        note={
          <>
            <b>Observe:</b> The moving average's response has <i>zeros</i> at multiples of 200/L Hz, so L = 4 and L = 8 sit exactly on the
            hum. Large L also starts to flatten the 5 Hz part of the true signal. Switch to the windowed-sinc filter with a 15 Hz cutoff:
            the response is flat where the signal lives and near zero above. Drop the taps to 7 and the transition becomes gradual.
          </>
        }
      />

      <Quiz
        title="Check your understanding"
        questions={[
          {
            prompt: 'A moving-average filter of length L sampled at fs has its first zero at fs/L. With fs = 1000 Hz, which L removes a 100 Hz tone?',
            options: ['L = 5', 'L = 10', 'L = 100', 'L = 1000'],
            correct: 1,
            hints: ['1000/5 = 200 Hz, not 100 Hz.', undefined, '1000/100 = 10 Hz. Its zeros are at multiples of 10 Hz, so it would remove 100 Hz too, but it also smooths away most of the signal.', 'That averages the whole second and erases almost everything.'],
            explain: 'fs/L = 1000/10 = 100 Hz. Averaging exactly one period of the tone cancels it.',
          },
          {
            prompt: 'You increase the number of taps in a windowed-sinc low-pass filter. What changes?',
            options: ['The cutoff frequency moves higher', 'The transition from pass to stop becomes sharper', 'The filter amplifies the signal', 'Nothing in the frequency domain'],
            correct: 1,
            hints: ['The cutoff is set separately.', undefined, 'Gain at DC is normalized to 1.', 'Watch the green curve as you move the taps slider.'],
            explain: 'More taps means a longer impulse response, which buys finer frequency control and a steeper roll-off, at the cost of more computation and delay.',
          },
          {
            prompt: 'Why does the filtered output still differ slightly from the clean signal even with a good filter?',
            options: [
              'Noise inside the pass band can\'t be separated from the signal by frequency alone',
              'The filter is implemented incorrectly',
              'Convolution always loses half the energy',
              'The DFT is inaccurate',
            ],
            correct: 0,
            hints: [undefined, 'The math is exact; look at the spectrum between 0 and the cutoff.', 'The DC gain is 1, so in-band energy is preserved.', 'The filter is applied in the time domain; the DFT is only for display.'],
            explain: 'White noise covers every frequency, including the band the signal lives in. A filter can only remove what sits in a different band. The next lesson explores that limit.',
          },
        ]}
      />
    </Lesson>
  );
}
