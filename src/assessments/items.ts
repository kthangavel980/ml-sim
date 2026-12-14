// Per-lesson pretest / posttest item banks (parallel forms).
//
// Each lesson has five PAIRS of items. pre[i] and post[i] test the same
// concept at the same difficulty, but with a different scenario, numbers, or
// direction, so learners can't just remember the pretest answer. Because the
// pairs are matched, a lesson's pre and post scores (0–5) are directly
// comparable, and so is each concept.
//
// The items are also different from the in-lesson quizzes, so the posttest
// measures transfer rather than recall of a quiz answer.

export interface TestItem {
  /** Concept tag shared by the matched pre/post pair. */
  concept: string;
  prompt: string;
  options: string[];
  correct: number;
  explain: string;
}

export interface LessonTest {
  pre: TestItem[];
  post: TestItem[];
}

const item = (concept: string, prompt: string, options: string[], correct: number, explain: string): TestItem => ({
  concept,
  prompt,
  options,
  correct,
  explain,
});

const CORE: Record<number, LessonTest> = {
  // ───────────── Module 1 · Machine Learning ─────────────
  1: {
    pre: [
      item('Features vs. labels', 'A model predicts a student\'s exam score from the number of hours they studied. What is the label?',
        ['Hours studied', 'Exam score', 'The slope of the line', 'The number of students'], 1,
        'The label is the quantity being predicted (exam score). Hours studied is the feature.'),
      item('Interpreting the slope', 'A fitted model is ŷ = 3x + 2. If x increases by 1, the prediction ŷ…',
        ['Increases by 2', 'Increases by 3', 'Increases by 5', 'Triples'], 1,
        'The slope w₁ = 3 is the change in ŷ for a one-unit increase in x.'),
      item('Least-squares objective', 'Least-squares regression chooses the line that minimizes…',
        ['The number of points above the line', 'The sum of squared vertical distances from the points to the line', 'The slope', 'The largest single error'], 1,
        'Least squares minimizes Σ(yᵢ − ŷᵢ)², the total squared vertical error.'),
    ],
    post: [
      item('Features vs. labels', 'A model predicts a car\'s fuel efficiency (mpg) from its weight. What is the feature?',
        ['Fuel efficiency', 'The intercept', 'Car weight', 'The number of cars'], 2,
        'The feature is the input the model sees (weight). Fuel efficiency is the label.'),
      item('Interpreting the slope', 'A fitted model is ŷ = −2x + 5. If x increases by 1, the prediction ŷ…',
        ['Decreases by 2', 'Increases by 5', 'Increases by 3', 'Halves'], 0,
        'The slope w₁ = −2 means ŷ goes down by 2 for each one-unit increase in x.'),
      item('Least-squares objective', 'Two candidate lines are drawn through the same data. Which one does least squares prefer?',
        ['The one passing through more points exactly', 'The steeper one', 'The one with the smaller sum of squared residuals', 'The one with the smaller intercept'], 2,
        'Least squares compares lines only by their total squared residual; the smaller one wins.'),
    ],
  },
  2: {
    pre: [
      item('Counting parameters', 'How many coefficients (weights) does a degree-3 polynomial have?',
        ['2', '3', '4', '6'], 2,
        'w₀ + w₁x + w₂x² + w₃x³ has 4 coefficients: degree + 1.'),
      item('Degree vs. training error', 'You raise the polynomial degree from 2 to 6, fitting the same training data. Training error will…',
        ['Never increase', 'Always increase', 'Stay exactly the same', 'Become negative'], 0,
        'A degree-6 polynomial can imitate any degree-2 one (by setting extra weights to 0), so its best training error can only match it or improve.'),
      item('Interpolation', 'What is the lowest polynomial degree that can pass exactly through 6 points with distinct x values?',
        ['3', '5', '6', '12'], 1,
        'n points can always be interpolated by a polynomial of degree n − 1 (n coefficients).'),
    ],
    post: [
      item('Counting parameters', 'How many coefficients (weights) does a degree-5 polynomial have?',
        ['5', '10', '25', '6'], 3,
        'Degree 5 → w₀ through w₅ → 6 coefficients.'),
      item('Degree vs. training error', 'You lower the polynomial degree from 8 to 3, fitting the same training data. Training error will…',
        ['Always drop to zero', 'Stay the same or go up', 'Always go down', 'Become undefined'], 1,
        'The simpler model has less flexibility, so its best training error can be no better than the degree-8 fit.'),
      item('Interpolation', 'What is the lowest polynomial degree that can pass exactly through 4 points with distinct x values?',
        ['3', '2', '4', '8'], 0,
        'Degree n − 1 = 3 has exactly 4 coefficients, one per point.'),
    ],
  },
  3: {
    pre: [
      item('Computing MSE', 'A model\'s residuals on four points are +2, −2, 0 and +4. What is the MSE?',
        ['1', '4', '6', '24'], 2,
        '(4 + 4 + 0 + 16) / 4 = 24 / 4 = 6.'),
      item('Squared loss and large errors', 'Which loss is affected MORE by a single very large error?',
        ['Mean absolute error (average of |residual|)', 'Mean squared error', 'Both equally', 'Neither'], 1,
        'Squaring turns an error of 10 into 100, so one big miss dominates MSE far more than MAE.'),
      item('Why errors are squared', 'Why don\'t we measure fit by simply adding up the raw residuals?',
        ['It is too slow to compute', 'Positive and negative residuals cancel, hiding real errors', 'It always gives zero', 'Residuals cannot be negative'], 1,
        'A line that is too high on some points and too low on others could sum to zero; squaring makes every error count.'),
    ],
    post: [
      item('Computing MSE', 'A model\'s residuals on three points are +1, −3 and +2. What is the MSE?',
        ['0', '2', '4.67', '14'], 2,
        '(1 + 9 + 4) / 3 = 14 / 3 ≈ 4.67.'),
      item('Squared loss and large errors', 'One residual doubles from 2 to 4. How much does its contribution to the squared-error sum change?',
        ['It doubles', 'It quadruples', 'It stays the same', 'It halves'], 1,
        '2² = 4 becomes 4² = 16: four times larger. Squared loss punishes big errors disproportionately.'),
      item('Why errors are squared', 'A model has residuals +5 and −5. Their plain sum is 0. What does that show?',
        ['The model is perfect', 'Summing raw residuals can hide large errors, which is why we square them', 'MSE is also 0', 'The data has no noise'], 1,
        'The errors are large but cancel. MSE = (25 + 25)/2 = 25 reveals them.'),
    ],
  },
  4: {
    pre: [
      item('Diagnosing overfitting', 'Training MSE is 0.01 but validation MSE is 0.90. The model is most likely…',
        ['Underfitting', 'Overfitting', 'Well balanced', 'Untrained'], 1,
        'Excellent training error with poor held-out error means it memorized noise.'),
      item('Diagnosing underfitting', 'A straight line is fit to clearly curved data. Training MSE is 0.80 and validation MSE is 0.85. The model is most likely…',
        ['Overfitting', 'Underfitting', 'Perfect', 'Using too much data'], 1,
        'Both errors high and close together means the model is too rigid (high bias).'),
      item('Fixing overfitting', 'A degree-15 polynomial overfits a dataset of 20 points. Which change is most likely to help?',
        ['Raise the degree to 20', 'Lower the degree', 'Evaluate on the training set instead', 'Remove half the training points'], 1,
        'A simpler model has less freedom to chase noise.'),
    ],
    post: [
      item('Diagnosing overfitting', 'A model scores training MSE 0.002 and test MSE 1.4. The model is most likely…',
        ['Overfitting', 'Underfitting', 'Well balanced', 'Ignoring the features'], 0,
        'The huge gap between training and test error is the signature of overfitting.'),
      item('Diagnosing underfitting', 'A constant (degree 0) model is fit to sine-shaped data. Both training and validation errors are high and similar. This is…',
        ['Overfitting', 'Perfect generalization', 'Underfitting', 'Data leakage'], 2,
        'The model cannot represent the trend at all, which is underfitting.'),
      item('Fixing overfitting', 'A flexible model memorizes its small training set. Without changing the model, what helps most?',
        ['Collect more training data', 'Shrink the validation set', 'Add noise to the labels', 'Report training error only'], 0,
        'More data makes it harder for the model to fit noise, reducing variance.'),
    ],
  },
  5: {
    pre: [
      item('Judging generalization', 'Model A: train MSE 0.02, validation MSE 0.50. Model B: train MSE 0.10, validation MSE 0.15. Which will likely do better on new data?',
        ['Model A', 'Model B', 'They will tie', 'Cannot tell without more training'], 1,
        'Validation error estimates performance on unseen data; B is lower there.'),
      item('Choosing complexity', 'Validation MSE for degrees 1–6 is 0.90, 0.40, 0.20, 0.25, 0.50, 1.10. Which degree should you choose?',
        ['1', '3', '6', '2'], 1,
        'Pick the minimum of the validation curve: degree 3 (0.20).'),
      item('Role of a test set', 'You used the validation set to choose the degree. What gives an unbiased estimate of final performance?',
        ['The validation error', 'The training error', 'One evaluation on a separate, untouched test set', 'The average of training and validation error'], 2,
        'Data used for any decision becomes optimistic; a test set touched once stays unbiased.'),
    ],
    post: [
      item('Judging generalization', 'Model X: train MSE 0.30, validation MSE 0.32. Model Y: train MSE 0.01, validation MSE 0.60. Which will likely do better on new data?',
        ['Model Y', 'They will tie', 'Model X', 'Cannot tell without a bigger model'], 2,
        'X has the lower validation error; Y\'s tiny training error is a warning sign of overfitting.'),
      item('Choosing complexity', 'Validation MSE for degrees 1–6 is 0.70, 0.30, 0.28, 0.15, 0.30, 0.90. Which degree should you choose?',
        ['3', '6', '1', '4'], 3,
        'The validation minimum is degree 4 (0.15).'),
      item('Role of a test set', 'Why should the test set be used only once, at the very end?',
        ['Because it is smaller than the training set', 'Repeatedly tuning on it turns it into another validation set, making its score optimistic', 'Because test data expires', 'Because it contains no noise'], 1,
        'Every decision based on the test set leaks information into the model choice.'),
    ],
  },
  6: {
    pre: [
      item('Complexity → bias and variance', 'As model complexity INCREASES, what typically happens?',
        ['Bias ↓, variance ↑', 'Bias ↑, variance ↓', 'Both ↑', 'Both ↓'], 0,
        'Flexible models can match the trend (low bias) but change a lot between samples (high variance).'),
      item('Noise and best complexity', 'The noise in the data increases. The best model complexity usually…',
        ['Increases', 'Decreases', 'Stays the same', 'Becomes infinite'], 1,
        'More noise makes variance more costly, so a simpler model wins.'),
      item('Data size and variance', 'You collect 10× more training data. What happens to the variance of a flexible model?',
        ['It increases', 'It decreases', 'It is unchanged', 'It becomes the bias'], 1,
        'More data pins the fit down, so it changes less from sample to sample.'),
    ],
    post: [
      item('Complexity → bias and variance', 'As model complexity DECREASES, what typically happens?',
        ['Both ↓', 'Bias ↓, variance ↑', 'Bias ↑, variance ↓', 'Both ↑'], 2,
        'Simpler models are stable (low variance) but may miss the true shape (high bias).'),
      item('Noise and best complexity', 'The noise in the data drops to almost zero. The best model complexity usually…',
        ['Decreases', 'Stays the same', 'Increases', 'Drops to degree 0'], 2,
        'With little noise there is little to overfit, so extra flexibility pays off.'),
      item('Data size and variance', 'You train on only 10 points instead of 100. What happens to the variance of a flexible model?',
        ['It decreases', 'It increases', 'It is unchanged', 'It becomes zero'], 1,
        'Fewer points means each sample can pull the fit around more.'),
    ],
  },

  // ───────────── Module 2 · Signal Processing ─────────────
  7: {
    pre: [
      item('Period and frequency', 'A sinusoid repeats every 0.5 seconds. What is its frequency?',
        ['0.5 Hz', '2 Hz', '5 Hz', '50 Hz'], 1,
        'f = 1/T = 1/0.5 = 2 Hz.'),
      item('Phase', 'Which parameter of A·cos(2πft + φ) shifts the wave in time without changing its height or speed?',
        ['A', 'f', 'φ', 't'], 2,
        'φ, the phase, is a time offset.'),
      item('Adding sinusoids', 'A 2 Hz wave and a 7 Hz wave are added. Which frequencies does the sum contain?',
        ['4.5 Hz only', '2 Hz and 7 Hz', '9 Hz only', '2, 5, 7 and 9 Hz'], 1,
        'Addition is linear: each component keeps its own frequency.'),
    ],
    post: [
      item('Period and frequency', 'A sinusoid repeats every 0.1 seconds. What is its frequency?',
        ['10 Hz', '0.1 Hz', '1 Hz', '100 Hz'], 0,
        'f = 1/T = 1/0.1 = 10 Hz.'),
      item('Phase', 'Two sinusoids have the same amplitude and frequency, but one reaches its peak 0.05 s later. They differ in…',
        ['Amplitude', 'Frequency', 'Period', 'Phase'], 3,
        'A pure time shift with no change in shape is a phase difference.'),
      item('Adding sinusoids', 'A 50 Hz tone and a 120 Hz tone are added. Which frequencies does the sum contain?',
        ['85 Hz only', '170 Hz only', '50 Hz and 120 Hz', '50, 70, 120 and 170 Hz'], 2,
        'No new frequencies are created by adding; both originals remain.'),
    ],
  },
  8: {
    pre: [
      item('Nyquist frequency', 'A system samples at 1,000 samples/s. What is the highest frequency it can capture without aliasing?',
        ['Just under 500 Hz', '1,000 Hz', '2,000 Hz', 'Any frequency'], 0,
        'The Nyquist frequency is fs/2 = 500 Hz.'),
      item('Computing an alias', 'A 900 Hz tone is sampled at 1,000 Hz. At what frequency does it appear?',
        ['900 Hz', '500 Hz', '100 Hz', '1,900 Hz'], 2,
        '900 Hz is above Nyquist and folds to |900 − 1000| = 100 Hz.'),
      item('Choosing a sampling rate', 'A signal has content up to 20 kHz. What is the minimum sampling rate?',
        ['10 kHz', '20 kHz', 'Just above 40 kHz', '200 kHz'], 2,
        'fs must exceed twice the highest frequency: > 40 kHz.'),
    ],
    post: [
      item('Nyquist frequency', 'A system samples at 8,000 samples/s. What is the highest frequency it can capture without aliasing?',
        ['8,000 Hz', 'Just under 4,000 Hz', '16,000 Hz', '800 Hz'], 1,
        'fs/2 = 4,000 Hz.'),
      item('Computing an alias', 'A 700 Hz tone is sampled at 1,000 Hz. At what frequency does it appear?',
        ['300 Hz', '700 Hz', '500 Hz', '1,700 Hz'], 0,
        '700 Hz folds around the 500 Hz Nyquist frequency to |700 − 1000| = 300 Hz.'),
      item('Choosing a sampling rate', 'A sensor signal has content up to 3 kHz. What is the minimum sampling rate?',
        ['1.5 kHz', '3 kHz', '30 kHz', 'Just above 6 kHz'], 3,
        'fs > 2 × 3 kHz = 6 kHz.'),
    ],
  },
  9: {
    pre: [
      item('Quantization levels', 'How many distinct levels does a 10-bit converter have?',
        ['10', '100', '1,024', '10,000'], 2,
        '2¹⁰ = 1,024.'),
      item('Bits and SQNR', 'Upgrading from 12-bit to 16-bit improves SQNR by roughly…',
        ['4 dB', '24 dB', '48 dB', '96 dB'], 1,
        '4 extra bits × ~6 dB per bit ≈ 24 dB.'),
      item('Signal level and SQNR', 'A signal only uses one tenth of the converter\'s range. Compared with full range, its SQNR is about…',
        ['The same', '6 dB worse', '20 dB worse', '20 dB better'], 2,
        'The step size is fixed, so a 10× smaller signal has 10× less amplitude relative to the error: 20 dB.'),
    ],
    post: [
      item('Quantization levels', 'How many distinct levels does an 8-bit converter have?',
        ['8', '64', '256', '1,000'], 2,
        '2⁸ = 256.'),
      item('Bits and SQNR', 'Upgrading from 8-bit to 10-bit improves SQNR by roughly…',
        ['2 dB', '12 dB', '20 dB', '60 dB'], 1,
        '2 extra bits × ~6 dB ≈ 12 dB.'),
      item('Signal level and SQNR', 'A signal only uses half of the converter\'s range. Compared with full range, its SQNR is about…',
        ['6 dB worse', 'The same', '20 dB worse', '6 dB better'], 0,
        'Halving the amplitude costs 20·log₁₀(2) ≈ 6 dB.'),
    ],
  },
  10: {
    pre: [
      item('DFT bin spacing', 'You take a DFT of N = 500 samples recorded at fs = 1,000 Hz. How far apart are the bins?',
        ['0.5 Hz', '2 Hz', '500 Hz', '1,000 Hz'], 1,
        'fs/N = 1000/500 = 2 Hz.'),
      item('Reading a spectrum', 'x(t) = 3·cos(2π·10t) + 1·cos(2π·25t). What does its amplitude spectrum show?',
        ['One peak at 17.5 Hz', 'Peaks at 10 Hz (height 3) and 25 Hz (height 1)', 'Peaks at 3 Hz and 1 Hz', 'A flat line'], 1,
        'Each cosine becomes a spike at its frequency with height equal to its amplitude.'),
      item('Spectral leakage', 'A pure tone appears as a smeared peak with skirts spreading into many bins. What reduces the skirts?',
        ['A tapered window (e.g., Hann) before the DFT', 'Sampling more slowly', 'Using fewer bits', 'Adding noise'], 0,
        'Leakage comes from the abrupt record edges; a tapered window smooths them.'),
    ],
    post: [
      item('DFT bin spacing', 'You take a DFT of N = 1,600 samples recorded at fs = 8,000 Hz. How far apart are the bins?',
        ['0.2 Hz', '1,600 Hz', '5 Hz', '4,000 Hz'], 2,
        'fs/N = 8000/1600 = 5 Hz.'),
      item('Reading a spectrum', 'x(t) = 0.5·cos(2π·40t) + 2·cos(2π·15t). What does its amplitude spectrum show?',
        ['Peaks at 15 Hz (height 2) and 40 Hz (height 0.5)', 'One peak at 27.5 Hz', 'Peaks at 0.5 Hz and 2 Hz', 'A single peak at 55 Hz'], 0,
        'Two cosines give two spikes, at 15 and 40 Hz, with heights 2 and 0.5.'),
      item('Spectral leakage', 'With 1 Hz bins, a 10.5 Hz tone produces energy in many bins around 10–11 Hz. This effect is called…',
        ['Aliasing', 'Quantization', 'Spectral leakage', 'Clipping'], 2,
        'A tone between bins leaks into its neighbors because it doesn\'t complete a whole number of cycles in the record.'),
    ],
  },
  11: {
    pre: [
      item('Moving-average nulls', 'A signal sampled at 600 Hz has 60 Hz hum. Which moving-average length puts a zero exactly on the hum?',
        ['L = 6', 'L = 10', 'L = 60', 'L = 600'], 1,
        'Zeros fall at multiples of fs/L: 600/10 = 60 Hz.'),
      item('Low-pass filtering', 'A low-pass filter with a 20 Hz cutoff is applied to a 5 Hz signal plus 80 Hz interference. The output mostly contains…',
        ['The 80 Hz interference', 'The 5 Hz signal', 'Both equally', 'Neither'], 1,
        'Low-pass keeps frequencies below the cutoff and removes those above.'),
      item('Filter length', 'Increasing the number of taps in a windowed-sinc low-pass filter makes the transition from pass to stop…',
        ['Sharper', 'More gradual', 'Move to a higher frequency', 'Disappear'], 0,
        'A longer impulse response gives finer frequency control and a steeper roll-off.'),
    ],
    post: [
      item('Moving-average nulls', 'A signal sampled at 1,000 Hz has 50 Hz hum. Which moving-average length puts a zero exactly on the hum?',
        ['L = 5', 'L = 50', 'L = 20', 'L = 1,000'], 2,
        '1000/20 = 50 Hz.'),
      item('Low-pass filtering', 'A low-pass filter with a 100 Hz cutoff is applied to a 30 Hz signal plus 400 Hz interference. The output mostly contains…',
        ['The 400 Hz interference', 'Neither', 'Both equally', 'The 30 Hz signal'], 3,
        '30 Hz is in the pass band; 400 Hz is in the stop band.'),
      item('Filter length', 'Decreasing the number of taps in a windowed-sinc low-pass filter makes the transition from pass to stop…',
        ['Sharper', 'More gradual', 'Exactly vertical', 'Unchanged'], 1,
        'A shorter filter has coarser frequency control, so the roll-off is wider.'),
    ],
  },
  12: {
    pre: [
      item('Over-smoothing', 'You smooth a noisy heartbeat recording with a very long averaging window. What is the main risk?',
        ['The noise gets louder', 'Sharp, real features like the beat peaks get blurred away', 'The signal becomes aliased', 'Nothing; longer is always better'], 1,
        'Long windows reduce variance but add bias by distorting real detail.'),
      item('Noise and best window', 'The noise level doubles. The best smoothing window length usually…',
        ['Gets shorter', 'Gets longer', 'Stays the same', 'Becomes 1'], 1,
        'More noise makes variance more costly, so averaging more samples pays off.'),
      item('Reading the residual', 'After smoothing, the residual (noisy − smoothed) clearly contains shapes from the signal. This means the window is…',
        ['Too long', 'Too short', 'Exactly right', 'Not related'], 0,
        'Real signal leaking into the residual means the smoother removed it: over-smoothing.'),
    ],
    post: [
      item('Over-smoothing', 'You smooth a noisy audio recording of drum hits with a very long window. What happens to the hits?',
        ['They get sharper', 'They are smeared out and lose their attack', 'They get louder', 'They become aliased'], 1,
        'Sharp transients are exactly what long averaging blurs: high bias.'),
      item('Noise and best window', 'The noise level drops to almost nothing. The best smoothing window length usually…',
        ['Gets longer', 'Stays the same', 'Gets shorter', 'Becomes infinite'], 2,
        'With little noise to remove, any smoothing mostly adds bias, so shorter is better.'),
      item('Reading the residual', 'After smoothing, the residual (noisy − smoothed) looks like structureless random noise. This suggests the window…',
        ['Is far too long', 'Is not over-smoothing: mostly noise was removed', 'Has removed the signal', 'Has aliased the signal'], 1,
        'A patternless residual means the smoother took out noise, not signal.'),
    ],
  },
};

// Pairs 4 and 5 for every lesson.
const MORE: Record<number, LessonTest> = {
  1: {
    pre: [
      item('Residuals', 'A data point has y = 7 and the model predicts ŷ = 5. What is the residual (y − ŷ)?',
        ['+2', '−2', '12', '35'], 0,
        'Residual = true − predicted = 7 − 5 = +2.'),
      item('Making predictions', 'A trained model is ŷ = 2x + 1. What does it predict for x = 4?',
        ['6', '7', '9', '12'], 2,
        '2·4 + 1 = 9.'),
    ],
    post: [
      item('Residuals', 'A data point has y = 4 and the model predicts ŷ = 6. What is the residual (y − ŷ)?',
        ['+2', '10', '−2', '24'], 2,
        'Residual = 4 − 6 = −2: the model over-predicted.'),
      item('Making predictions', 'A trained model is ŷ = 0.5x − 1. What does it predict for x = 6?',
        ['2', '3', '−0.5', '5.5'], 0,
        '0.5·6 − 1 = 2.'),
    ],
  },
  2: {
    pre: [
      item('Matching degree to shape', 'The data follows a U shape (one bend). What is the lowest polynomial degree that can capture it?',
        ['0', '1', '2', '10'], 2,
        'A degree-2 (quadratic) curve has exactly one bend.'),
      item('Behavior between points', 'A degree-12 polynomial is fit through 13 noisy points. Between the points, the curve tends to…',
        ['Stay smooth and close to the trend', 'Swing wildly', 'Become a straight line', 'Be undefined'], 1,
        'Forcing a high-degree curve through every noisy point causes large oscillations between them.'),
    ],
    post: [
      item('Matching degree to shape', 'The data rises, falls, then rises again (two bends). What is the lowest polynomial degree that can capture it?',
        ['1', '3', '2', '8'], 1,
        'A degree-3 (cubic) curve can have two bends.'),
      item('Behavior between points', 'A degree-1 and a degree-14 polynomial are fit to the same 15 noisy points. Which is more likely to make extreme predictions between points?',
        ['Degree 1', 'Both equally', 'Neither ever does', 'Degree 14'], 3,
        'The degree-14 fit passes through every noisy point and oscillates in between.'),
    ],
  },
  3: {
    pre: [
      item('Units of MSE', 'A model predicts house prices in dollars. What are the units of its MSE?',
        ['Dollars', 'Dollars²', 'No units', 'Percent'], 1,
        'MSE averages squared errors, so its units are squared: dollars². RMSE (its square root) is back in dollars.'),
      item('Squared loss prefers spreading errors', 'Model A has residuals 1, 1, 1, 1. Model B has residuals 0, 0, 0, 3. Which has the lower MSE?',
        ['Model B, since it is perfect on three points', 'Model A', 'They are equal', 'Cannot be computed'], 1,
        'A: (1+1+1+1)/4 = 1. B: 9/4 = 2.25. One large miss costs more than several small ones.'),
    ],
    post: [
      item('Units of MSE', 'A model predicts temperature in °C. What are the units of its MSE?',
        ['°C²', '°C', 'No units', '°F'], 0,
        'Squaring the errors squares the units.'),
      item('Squared loss prefers spreading errors', 'Model A has residuals 2, 2, 2. Model B has residuals 0, 0, 4. Which has the lower MSE?',
        ['Model B', 'They are equal', 'Model A', 'Cannot be computed'], 2,
        'A: 12/3 = 4. B: 16/3 ≈ 5.33. The single large error makes B worse.'),
    ],
  },
  4: {
    pre: [
      item('Recognizing a good fit', 'Which (training MSE, validation MSE) pair suggests the best-balanced model?',
        ['0.01, 0.90', '0.80, 0.85', '0.12, 0.15', '0.40, 0.95'], 2,
        'Both errors are low and close together: no sign of over- or underfitting.'),
      item('Noise and overfitting risk', 'You keep the same flexible model, but the data becomes noisier. The risk of overfitting…',
        ['Increases', 'Decreases', 'Stays the same', 'Disappears'], 0,
        'More noise gives a flexible model more random patterns to memorize.'),
    ],
    post: [
      item('Recognizing a good fit', 'Which (training MSE, validation MSE) pair suggests the best-balanced model?',
        ['0.70, 0.75', '0.30, 1.20', '0.002, 0.60', '0.08, 0.10'], 3,
        'Low training error and almost the same validation error is a well-balanced fit.'),
      item('Noise and overfitting risk', 'You keep the same flexible model, but the data becomes much less noisy. The risk of overfitting…',
        ['Increases', 'Decreases', 'Stays the same', 'Becomes certain'], 1,
        'With little noise there is little to memorize, so a flexible model is less likely to overfit.'),
    ],
  },
  5: {
    pre: [
      item('Validation set size', 'Your validation set has only 3 points. The "best" degree it picks is…',
        ['Very reliable', 'Unreliable, because the estimate is noisy', 'Always degree 1', 'Always the highest degree'], 1,
        'An error averaged over 3 points varies a lot from split to split.'),
      item('Training-error curve', 'As polynomial degree increases, training error typically…',
        ['Rises, then falls', 'Keeps decreasing (or stays flat)', 'Falls, then rises', 'Is random'], 1,
        'More flexibility can only fit the training data as well or better.'),
    ],
    post: [
      item('Validation set size', 'Each time you re-split the data, a tiny validation set picks a different best degree. Why?',
        ['The model is broken', 'A small validation set gives a noisy estimate of generalization', 'Training error is too low', 'The true function changes'], 1,
        'With few validation points, chance decides a lot of the error.'),
      item('Training-error curve', 'Plotted against model complexity, which error curve typically has a U shape?',
        ['Training error', 'Neither', 'Validation error', 'Both'], 2,
        'Training error keeps falling; validation error falls then rises.'),
    ],
  },
  6: {
    pre: [
      item('Irreducible error', 'Labels are the true function plus noise with σ = 0.3. Even a perfect model has expected MSE of at least…',
        ['0', '0.09', '0.3', '0.6'], 1,
        'The noise variance σ² = 0.09 cannot be predicted by any model.'),
      item('Diagnosing bias vs. variance', 'Refitting the same model on different samples gives wildly different curves. This model has high…',
        ['Bias', 'Variance', 'Irreducible error', 'Training error'], 1,
        'Sensitivity to the particular sample is variance.'),
    ],
    post: [
      item('Irreducible error', 'Labels are the true function plus noise with σ = 0.5. Even a perfect model has expected MSE of at least…',
        ['0.5', '0', '1', '0.25'], 3,
        'σ² = 0.25 is the floor no model can beat.'),
      item('Diagnosing bias vs. variance', 'Refitting the same model on different samples gives nearly identical curves that all miss the true trend. This model has high…',
        ['Bias', 'Variance', 'Noise', 'Validation size'], 0,
        'Consistently wrong in the same way is bias.'),
    ],
  },
  7: {
    pre: [
      item('Amplitude', 'What is the peak value of x(t) = 3·cos(2π·5t)?',
        ['3', '5', '15', '2π'], 0,
        'The amplitude A = 3 sets the peak value.'),
      item('Counting cycles', 'How many complete cycles does a 4 Hz sinusoid make in 2.5 seconds?',
        ['1.6', '6.5', '10', '4'], 2,
        'cycles = f × duration = 4 × 2.5 = 10.'),
    ],
    post: [
      item('Amplitude', 'What is the peak value of x(t) = 0.5·cos(2π·20t + 1)?',
        ['20', '1', '0.5', '10'], 2,
        'Amplitude 0.5; the phase (+1) and frequency don\'t change the peak.'),
      item('Counting cycles', 'How many complete cycles does a 60 Hz sinusoid make in 0.5 seconds?',
        ['30', '120', '60', '0.5'], 0,
        '60 × 0.5 = 30 cycles.'),
    ],
  },
  8: {
    pre: [
      item('Sampling interval', 'A sensor samples at fs = 50 Hz. How much time passes between samples?',
        ['50 ms', '20 ms', '2 ms', '0.5 s'], 1,
        'T = 1/fs = 1/50 s = 20 ms.'),
      item('Sampling at the signal frequency', 'A 100 Hz tone is sampled at exactly 100 Hz. What do the samples look like?',
        ['A 100 Hz wave', 'A 50 Hz wave', 'A constant (0 Hz)', 'Random values'], 2,
        'Every sample lands at the same point in the cycle, so they are all equal.'),
    ],
    post: [
      item('Sampling interval', 'A sensor samples at fs = 250 Hz. How much time passes between samples?',
        ['4 ms', '250 ms', '25 ms', '0.4 ms'], 0,
        'T = 1/250 s = 4 ms.'),
      item('Sampling at the signal frequency', 'A 60 Hz tone is sampled at 30 Hz (exactly half its frequency). What do the samples look like?',
        ['A 60 Hz wave', 'A constant (0 Hz)', 'A 30 Hz wave', 'A 90 Hz wave'], 1,
        '60 Hz is a multiple of fs = 30 Hz, so it aliases to 0 Hz: every sample is the same.'),
    ],
  },
  9: {
    pre: [
      item('Step size', 'A 3-bit converter covers the range −1 to +1. What is the step size between levels?',
        ['0.125', '0.25', '0.33', '0.5'], 1,
        'Δ = range / 2^b = 2 / 8 = 0.25.'),
      item('Clipping', 'A signal is larger than the converter\'s input range. What happens, and do more bits fix it?',
        ['Peaks are flattened (clipped); more bits do not fix it', 'Peaks are flattened; more bits fix it', 'It is aliased', 'Nothing happens'], 0,
        'Bits make the steps finer but don\'t extend the range; the level has to be reduced.'),
    ],
    post: [
      item('Step size', 'A 4-bit converter covers the range 0 to 8 V. What is the step size between levels?',
        ['2 V', '1 V', '0.25 V', '0.5 V'], 3,
        'Δ = 8 V / 16 = 0.5 V.'),
      item('Clipping', 'Which problem does adding more bits NOT fix?',
        ['Coarse quantization steps', 'Low SQNR for a full-range signal', 'Clipping from a signal above the input range', 'Visible staircase in a quiet passage'], 2,
        'Clipping is about range, not resolution.'),
    ],
  },
  10: {
    pre: [
      item('Spectrum range', 'A DFT is computed from samples taken at fs = 2,000 Hz. Up to what frequency does the spectrum go?',
        ['500 Hz', '1,000 Hz', '2,000 Hz', '4,000 Hz'], 1,
        'The single-sided spectrum runs from 0 to the Nyquist frequency, fs/2 = 1,000 Hz.'),
      item('Noise in the spectrum', 'How does white noise appear in an amplitude spectrum?',
        ['As one sharp spike', 'As a roughly flat floor across all frequencies', 'Only at 0 Hz', 'It doesn\'t appear'], 1,
        'White noise has equal power at every frequency.'),
    ],
    post: [
      item('Spectrum range', 'A DFT is computed from samples taken at fs = 500 Hz. Up to what frequency does the spectrum go?',
        ['1,000 Hz', '500 Hz', '250 Hz', '125 Hz'], 2,
        'fs/2 = 250 Hz.'),
      item('Noise in the spectrum', 'You add more white noise to a recording of a pure tone. How does the spectrum change?',
        ['The tone spike moves', 'The floor rises across all frequencies', 'A new spike appears at 0 Hz', 'Nothing changes'], 1,
        'Noise lifts the floor everywhere; the tone\'s spike stays where it was.'),
    ],
  },
  11: {
    pre: [
      item('Moving average as a low-pass filter', 'A moving-average filter passes which frequencies best?',
        ['Low frequencies', 'High frequencies', 'Only its zero frequencies', 'All equally'], 0,
        'Averaging smooths fast wiggles but keeps slow trends: it is a low-pass filter.'),
      item('Computing a convolution', 'A filter outputs the average of each sample and the one before it. The input is …, 2, 3, …. What is the output at the sample with value 3?',
        ['2', '2.5', '3', '5'], 1,
        '(3 + 2) / 2 = 2.5.'),
    ],
    post: [
      item('Moving average as a low-pass filter', 'A moving-average filter weakens which frequencies most?',
        ['Low frequencies', 'Only 0 Hz', 'High frequencies', 'None'], 2,
        'Fast oscillations cancel inside the averaging window; slow ones don\'t.'),
      item('Computing a convolution', 'A 3-point moving average is applied. The three samples in the window are 3, 6 and 9. What is the output?',
        ['6', '9', '18', '3'], 0,
        '(3 + 6 + 9) / 3 = 6.'),
    ],
  },
  12: {
    pre: [
      item('Noise variance after averaging', 'White noise has variance 0.04. After a moving average of length L = 4, what is the remaining noise variance?',
        ['0.16', '0.04', '0.01', '0.002'], 2,
        'Averaging L independent values divides the variance by L: 0.04 / 4 = 0.01.'),
      item('Link to the ML module', 'Smoothing with L = 1 (no averaging) is most like which model from the ML module?',
        ['A very high-degree polynomial that overfits', 'A constant (degree 0) model', 'The true function', 'A validation set'], 0,
        'It reproduces every noisy sample: zero bias, maximum variance.'),
    ],
    post: [
      item('Noise variance after averaging', 'White noise has variance 0.18. After a moving average of length L = 9, what is the remaining noise variance?',
        ['0.02', '1.62', '0.18', '0.06'], 0,
        '0.18 / 9 = 0.02.'),
      item('Link to the ML module', 'Smoothing with a very long window is most like which model from the ML module?',
        ['A very high-degree polynomial', 'A very low-degree model that underfits', 'A perfect model', 'A test set'], 1,
        'It is stable but too rigid to follow real detail: high bias.'),
    ],
  },
};

export const LESSON_TESTS: Record<number, LessonTest> = Object.fromEntries(
  Object.keys(CORE).map((k) => {
    const l = Number(k);
    return [l, { pre: [...CORE[l].pre, ...MORE[l].pre], post: [...CORE[l].post, ...MORE[l].post] }] as [number, LessonTest];
  }),
);

export const LESSON_TITLES: Record<number, string> = {
  1: 'Introduction to Regression',
  2: 'Polynomial Regression',
  3: 'Loss Functions',
  4: 'Overfitting & Underfitting',
  5: 'Training & Validation',
  6: 'Bias–Variance & Selection',
  7: 'Signals & Sinusoids',
  8: 'Sampling & Aliasing',
  9: 'Quantization',
  10: 'Frequency Domain (DFT)',
  11: 'Filtering & Convolution',
  12: 'Denoising & Bias–Variance',
};
