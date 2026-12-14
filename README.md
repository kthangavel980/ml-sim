# ML & DSP Fundamentals Simulator (CS 6460)

Browser-based interactive simulator with two modules:

- **Module 1 · Machine Learning** (lessons 1–6): regression, model complexity,
  loss, overfitting/underfitting, train/validation generalization, and the
  bias–variance tradeoff.
- **Module 2 · Signal Processing** (lessons 7–12): sinusoids, sampling and
  aliasing, quantization, the DFT and spectral leakage, FIR filtering and
  convolution, and denoising as a bias–variance tradeoff (bridging back to
  Module 1).

Every lesson is three pages: **Pretest → Lesson → Posttest** (5 questions per
test). The two tests are *parallel forms*: post question i covers the same
concept as pre question i at the same difficulty, but with different numbers,
a different scenario, or the opposite direction (e.g. "degree 3 → how many
coefficients?" vs. "degree 5 → …"), so learners can't just remember the
pretest answer and the scores still compare directly. The lesson and posttest
pages stay locked until the pretest is submitted. Pretest answers stay hidden until the
posttest, which then shows the result for each concept (Learned / Kept /
Slipped / Still to learn) and reviews both sets of questions. The
**Learning Gains** page summarizes all 12 lessons: a pre vs. post chart,
per-module and overall normalized gain g = (post − pre)/(max − pre), and a CSV
export (one row per matched pair) for analysis. Results are kept in the
browser's localStorage (no server).

**Surveys** (sidebar → Surveys), for the project evaluation:

- **A · Feedback Survey:** the experience of using the tool. It includes the
  10-item System Usability Scale (scored 0–100 automatically), 8 Likert items
  on each learning feature (simulations, predict-first, Observe prompts, quiz
  feedback, challenges, pre/post tests, gains report, ML↔DSP connections),
  pacing, most/least helpful lessons, open comments, and a 0–10
  likelihood-to-recommend rating.
- **B · Evaluation Survey (qualitative):** background (role, prior ML/DSP,
  time spent), a then-and-now self-rating of understanding for each module,
  and open-ended prompts on understanding (explain bias–variance, a moment a
  simulation changed your thinking, what is still unclear), the learning
  experience (predict-first, pretests, comparison with lectures/textbooks,
  ML↔DSP link), and application, for thematic coding alongside test gains.

Both require a consent checkbox, save an unsent draft as you type, can be
edited after submitting, and export in long CSV format (one row per question:
`participant_id, survey, submitted_at, section, question_id, type, question,
response`). An optional anonymous **participant code** (set on either survey or
on Learning Gains) is written into every export, so survey answers and
pre/post results from the same learner can be joined. The questions are in
`src/assessments/surveys.ts`.

**Resetting:** each module has a **↺ Reset** button in the sidebar (also on the
Learning Gains page) that clears that module's test results and progress and
restarts its lessons. **↺ Reset everything**, at the bottom of the sidebar,
clears all stored data for both modules and returns to the first page. Both ask
for confirmation first.

Everything (data generation, fitting, DFT, filtering, metrics) runs client-side in
TypeScript. No backend, no accounts, no API keys.

## Run locally

Requires Node.js 18+ (https://nodejs.org).

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Build for hosting

```bash
npm run build      # outputs static site to dist/
npm run preview    # serve dist/ locally to check it
```

`dist/` can be deployed as-is to GitHub Pages or Vercel (`vite.config.ts`
uses `base: './'` so it works under any repo path).

## Structure

```
src/
  lib/regression.ts      ML math: seeded data, QR least-squares fit, MSE, bias–variance
  lib/dsp.ts             DSP math: sinusoids, aliasing, quantizer, DFT, windows, FIR design, convolution
  components/Plot.tsx    Plotly wrapper
  components/Assessment.tsx  per-lesson pre/post test cards, Learning Gains page, CSV export
  assessments/items.ts   matched pre/post question pairs for every lesson
  assessments/surveys.ts feedback (incl. SUS) and qualitative evaluation surveys
  components/Survey.tsx  survey form, drafts, SUS scoring, CSV export
  lib/store.ts           local storage, participant code, CSV download helpers
  components/UI.tsx      Slider, Metric, Predict (diagnostic), Quiz (formative), layout
  lessons/L1…L6*.tsx     Module 1 lessons (one file each)
  lessons/S1…S6*.tsx     Module 2 lessons (one file each)
  App.tsx                navigation shell
```

Each lesson follows the same scaffold: concept → predict-first question →
live simulation with an "Observe" prompt → feedback quiz. Lesson 6 ends with a
model-selection challenge scored on 1,000 unseen points; Lesson 12 ends with a
denoising challenge where learners choose a smoothing window from the residual
alone, then are scored against the hidden clean signal.
