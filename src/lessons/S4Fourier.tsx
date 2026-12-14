import { useMemo, useState } from 'react';
import Plot from '../components/Plot';
import { Explore, Lesson, Metric, Predict, Quiz, Slider } from '../components/UI';
import { WindowName, add, fmtHz, noise, spectrum, stems, times, tones } from '../lib/dsp';
import { S, freqLayout, line, pts, timeLayout } from './common';

const FS = 128;
const N = 128; // 1 second → 1 Hz bin spacing

export default function S4Fourier() {
  const [f1, setF1] = useState(8);
  const [a1, setA1] = useState(1);
  const [f2, setF2] = useState(20);
  const [a2, setA2] = useState(0.5);
  const [sigma, setSigma] = useState(0);
  const [win, setWin] = useState<WindowName>('rect');
  const [dB, setDB] = useState(false);
  const [seed, setSeed] = useState(1);

  const t = useMemo(() => times(N, FS), []);
  const x = useMemo(
    () => add(tones(t, [{ a: a1, f: f1 }, { a: a2, f: f2 }]), noise(N, sigma, seed)),
    [t, a1, f1, a2, f2, sigma, seed],
  );
  const sp = useMemo(() => spectrum(x, FS, win), [x, win]);
  const mag = dB ? sp.mag.map((m) => 20 * Math.log10(Math.max(m, 1e-4))) : sp.mag;
  const st = stems(sp.f, mag);
  const peak = sp.mag.indexOf(Math.max(...sp.mag.slice(1)));
  const offBin = !Number.isInteger(f1) || !Number.isInteger(f2);

  return (
    <Lesson
      number={10}
      title="The Frequency Domain (DFT)"
      goal="Use the Discrete Fourier Transform to see which frequencies a signal contains, and understand resolution and spectral leakage."
      concept={
        <>
          <p>
            Lesson 7 built signals by <i>adding</i> sinusoids. The <b>Discrete Fourier Transform</b> (DFT) runs that in reverse: given{' '}
            <i>N</i> samples, it measures how much of each frequency is present. The result is the <b>spectrum</b>.
          </p>
          <p className="eq">X[k] = Σₙ x[n] · e^(−j2πkn/N)</p>
          <p>
            Each output <b>bin</b> <i>k</i> corresponds to frequency <i>k · f<sub>s</sub>/N</i>. Here f<sub>s</sub> = 128 Hz and N = 128,
            so bins are 1 Hz apart and the spectrum covers 0 to 64 Hz (Nyquist). A tone that falls <i>between</i> bins spreads into its
            neighbors (<b>leakage</b>). A <b>window</b> tapers the ends of the record to reduce it.
          </p>
        </>
      }
    >
      <Predict
        prompt="The time-domain signal below is a messy-looking wiggle made from two tones plus a little noise. What will its spectrum look like?"
        options={['A messy, random-looking curve', 'Two sharp peaks at the tone frequencies, over a low noise floor', 'One peak at the average frequency', 'A flat line']}
        answer={1}
        reveal="What looks complicated in time is simple in frequency: each tone becomes one spike whose height is its amplitude. White noise spreads evenly as a low floor. Raise the noise slider to see it."
      />

      <Explore
        controls={
          <>
            <Slider label="Tone 1 frequency" value={f1} min={1} max={60} step={0.5} onChange={setF1} display={fmtHz} />
            <Slider label="Tone 1 amplitude" value={a1} min={0} max={1.5} step={0.05} onChange={setA1} display={(v) => v.toFixed(2)} />
            <Slider label="Tone 2 frequency" value={f2} min={1} max={60} step={0.5} onChange={setF2} display={fmtHz} />
            <Slider label="Tone 2 amplitude" value={a2} min={0} max={1.5} step={0.05} onChange={setA2} display={(v) => v.toFixed(2)} />
            <Slider label="Noise σ" value={sigma} min={0} max={1} step={0.05} onChange={setSigma} display={(v) => v.toFixed(2)} />
            <label className="select">
              Window
              <select value={win} onChange={(e) => setWin(e.target.value as WindowName)}>
                <option value="rect">Rectangular (none)</option>
                <option value="hann">Hann</option>
                <option value="hamming">Hamming</option>
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={dB} onChange={(e) => setDB(e.target.checked)} /> Show spectrum in dB
            </label>
            <button className="ghost" onClick={() => setSeed((s) => s + 1)}>
              New noise
            </button>
          </>
        }
        plot={
          <>
            <Plot height={240} data={[line(t, x, 'x[n]', S.signal, { line: { color: S.signal, width: 2 } })]} layout={timeLayout([0, 1], [-3.2, 3.2])} />
            <Plot
              height={300}
              data={[
                { ...line(st.x as number[], st.y, 'bins', S.filtered, { line: { color: S.filtered, width: 2 } }), showlegend: false },
                pts(sp.f, mag, 'DFT magnitude |X[k]|', S.filtered, { marker: { color: S.filtered, size: 5 } }),
              ]}
              layout={freqLayout(64, dB ? 'Magnitude (dB)' : 'Amplitude', dB ? { yaxis: { title: { text: 'Magnitude (dB)' }, range: [-60, 5], gridcolor: '#e2e8f0' } } : {})}
            />
          </>
        }
        side={
          <>
            <Metric label="Bin spacing fs/N" value="1 Hz" tone="neutral" />
            <Metric label="Strongest peak" value={fmtHz(sp.f[peak])} tone="train" />
            <Metric label="Leakage" value={offBin ? 'Yes: a tone sits between bins' : 'None: tones on exact bins'} tone="val" />
          </>
        }
        note={
          <>
            <b>Observe:</b> Set tone 1 to 8.5 Hz: the single spike smears across many bins and its peak drops. Switch to the Hann window
            and turn on dB: the skirts fall away much faster. Now put the tones at 20 and 21 Hz with the Hann window: the wider main lobe
            makes them harder to tell apart. Windowing trades sharpness for less leakage. Finally, set a tone above 64 Hz… you can't,
            and Lesson 8 explains why.
          </>
        }
      />

      <Quiz
        title="Check your understanding"
        questions={[
          {
            prompt: 'You record 2 seconds of audio at 8,000 Hz and take the DFT of all of it. What is the frequency spacing between bins?',
            options: ['0.5 Hz', '2 Hz', '4,000 Hz', '8,000 Hz'],
            correct: 0,
            hints: [undefined, 'Spacing is fs/N; compute N first.', 'That is the Nyquist frequency, the top of the spectrum.', 'That is the sampling rate.'],
            explain: 'N = 16,000 samples, so fs/N = 8000/16000 = 0.5 Hz. Longer recordings give finer frequency resolution.',
          },
          {
            prompt: 'A pure 10.5 Hz tone shows a smeared peak in a 1 Hz-spaced DFT. What reduces the smearing far from the peak?',
            options: ['Adding more noise', 'Applying a Hann window before the DFT', 'Lowering the amplitude', 'Sampling more slowly'],
            correct: 1,
            hints: ['Noise only raises the floor.', undefined, 'Leakage is proportional to amplitude; the shape stays the same.', 'That risks aliasing and does not address leakage.'],
            explain: 'The window removes the abrupt jump at the record edges, which is what causes leakage. The cost is a slightly wider main peak.',
          },
          {
            prompt: 'How does this connect to machine learning?',
            options: [
              'It doesn\'t; they are unrelated',
              'Spectral magnitudes are common features for models (e.g., speech and vibration classifiers)',
              'The DFT replaces training',
              'The DFT is a type of neural network loss',
            ],
            correct: 1,
            hints: ['Look at what a classifier would need to tell a hum from a whistle.', undefined, 'The DFT is a fixed transform; nothing is learned.', 'Loss functions compare predictions to labels (Lesson 3).'],
            explain: 'Frequency content often separates classes much better than raw samples, so DFT-based features (spectrograms, MFCCs) are standard inputs to ML models.',
          },
        ]}
      />
    </Lesson>
  );
}
