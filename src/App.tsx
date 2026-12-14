import { ComponentType, useEffect, useState } from 'react';
import Survey, { loadSubmission } from './components/Survey';
import { SURVEYS, SurveyDef } from './assessments/surveys';
import { ALL_LESSONS, ResultsPage, TestPage, loadAttempt, lessonStatus, resetEverything, resetLessons, useResultsVersion } from './components/Assessment';
import L1Regression from './lessons/L1Regression';
import L2Polynomial from './lessons/L2Polynomial';
import L3Loss from './lessons/L3Loss';
import L4Overfit from './lessons/L4Overfit';
import L5Validation from './lessons/L5Validation';
import L6BiasVariance from './lessons/L6BiasVariance';
import S1Signals from './lessons/S1Signals';
import S2Sampling from './lessons/S2Sampling';
import S3Quantization from './lessons/S3Quantization';
import S4Fourier from './lessons/S4Fourier';
import S5Filtering from './lessons/S5Filtering';
import S6Denoising from './lessons/S6Denoising';

interface LessonDef {
  lesson: number;
  title: string;
  short: string;
  C: ComponentType;
}

const MODULES: { id: string; name: string; label: string; lessons: LessonDef[] }[] = [
  {
    id: 'ml',
    name: 'Machine Learning',
    label: 'Module 1 · Machine Learning',
    lessons: [
      { lesson: 1, title: 'Introduction to Regression', short: 'Fit a line by hand', C: L1Regression },
      { lesson: 2, title: 'Polynomial Regression', short: 'Degree and complexity', C: L2Polynomial },
      { lesson: 3, title: 'Loss Functions', short: 'Residuals and MSE', C: L3Loss },
      { lesson: 4, title: 'Overfitting & Underfitting', short: 'Three models compared', C: L4Overfit },
      { lesson: 5, title: 'Training & Validation', short: 'Generalization curves', C: L5Validation },
      { lesson: 6, title: 'Bias–Variance & Selection', short: 'Tradeoff and challenge', C: L6BiasVariance },
    ],
  },
  {
    id: 'dsp',
    name: 'Signal Processing',
    label: 'Module 2 · Signal Processing',
    lessons: [
      { lesson: 7, title: 'Signals & Sinusoids', short: 'Amplitude, frequency, phase', C: S1Signals },
      { lesson: 8, title: 'Sampling & Aliasing', short: 'Nyquist and false frequencies', C: S2Sampling },
      { lesson: 9, title: 'Quantization', short: 'Bits and SQNR', C: S3Quantization },
      { lesson: 10, title: 'Frequency Domain (DFT)', short: 'Spectra and leakage', C: S4Fourier },
      { lesson: 11, title: 'Filtering & Convolution', short: 'Remove the 50 Hz hum', C: S5Filtering },
      { lesson: 12, title: 'Denoising & Bias–Variance', short: 'Tradeoff and challenge', C: S6Denoising },
    ],
  },
];

type Step = 'pre' | 'lesson' | 'post';

/** Every lesson is three pages, Pretest → Lesson → Posttest, then a final results page. */
type Page = { kind: 'step'; def: LessonDef; step: Step } | { kind: 'results' } | { kind: 'survey'; def: SurveyDef };

const PAGES: Page[] = [
  ...MODULES.flatMap((m) => m.lessons.flatMap((def) => (['pre', 'lesson', 'post'] as Step[]).map((step): Page => ({ kind: 'step', def, step })))),
  { kind: 'results' },
  ...SURVEYS.map((def): Page => ({ kind: 'survey', def })),
];

const indexOf = (lesson: number, step: Step) => PAGES.findIndex((p) => p.kind === 'step' && p.def.lesson === lesson && p.step === step);
const RESULTS = PAGES.findIndex((p) => p.kind === 'results');
const surveyIndex = (id: string) => PAGES.findIndex((p) => p.kind === 'survey' && p.def.id === id);
const STEP_LABEL: Record<Step, string> = { pre: 'Pretest', lesson: 'Lesson', post: 'Posttest' };

export default function App() {
  useResultsVersion();
  const [active, setActive] = useState(0);
  // Bumped on reset so every lesson simulation remounts with its default settings.
  const [epoch, setEpoch] = useState(0);
  const page = PAGES[active];

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [active]);

  const completed = ALL_LESSONS.filter((l) => lessonStatus(l) === 'both').length;
  const go = (i: number) => setActive(Math.max(0, Math.min(PAGES.length - 1, i)));
  /** Sidebar entry: resume where the learner is in that lesson. */
  const openLesson = (l: number) => {
    const s = lessonStatus(l);
    go(indexOf(l, s === 'none' ? 'pre' : s === 'pre' ? 'lesson' : 'post'));
  };

  const resetModule = (id: string) => {
    const m = MODULES.find((x) => x.id === id);
    if (!m) return;
    const nums = m.lessons.map((d) => d.lesson);
    const ok = window.confirm(
      `Reset ${m.label}?\n\nThis clears all pretest and posttest results and progress for Lessons ${nums[0]}–${nums[nums.length - 1]} on this device. It cannot be undone.`,
    );
    if (!ok) return;
    resetLessons(nums);
    setEpoch((e) => e + 1);
    if (page.kind === 'step' && nums.includes(page.def.lesson)) go(indexOf(nums[0], 'pre'));
  };

  const resetAll = () => {
    const ok = window.confirm(
      'Reset everything?\n\nThis clears every pretest and posttest result, all progress in both modules, both surveys and the participant code on this device, and returns to the start. It cannot be undone.',
    );
    if (!ok) return;
    resetEverything();
    setEpoch((e) => e + 1);
    go(0);
  };

  const stepDone = (l: number, step: Step) => (step === 'lesson' ? !!loadAttempt(l, 'post') : !!loadAttempt(l, step));

  let body;
  if (page.kind === 'results') {
    body = <ResultsPage onResetModule={resetModule} onResetAll={resetAll} />;
  } else if (page.kind === 'survey') {
    const i = SURVEYS.indexOf(page.def);
    const next = SURVEYS[i + 1];
    body = (
      <Survey
        def={page.def}
        onContinue={next ? () => go(surveyIndex(next.id)) : () => go(RESULTS)}
        continueLabel={next ? `Next: ${next.title} →` : 'Back to learning gains →'}
      />
    );
  } else {
    const { def, step } = page;
    const preDone = !!loadAttempt(def.lesson, 'pre');
    const isLast = def.lesson === ALL_LESSONS[ALL_LESSONS.length - 1];
    body = (
      <>
        <div className="stepper">
          {(['pre', 'lesson', 'post'] as Step[]).map((s, i) => {
            const locked = s !== 'pre' && !preDone;
            return (
              <button
                key={s}
                className={`step ${s === step ? 'current' : ''} ${stepDone(def.lesson, s) ? 'done' : ''}`}
                disabled={locked}
                title={locked ? 'Submit the pretest first' : undefined}
                onClick={() => go(indexOf(def.lesson, s))}
              >
                <span className="step-num">{stepDone(def.lesson, s) ? '✓' : i + 1}</span>
                {STEP_LABEL[s]}
              </button>
            );
          })}
        </div>
        {step !== 'pre' && !preDone ? (
          <div className="locked">
            <p>
              The {step === 'lesson' ? 'lesson' : 'posttest'} for Lesson {def.lesson} unlocks after you submit its pretest.
            </p>
            <button className="primary" onClick={() => go(indexOf(def.lesson, 'pre'))}>
              Go to the pretest
            </button>
          </div>
        ) : step === 'lesson' ? (
          <>
            <def.C />
            <div className="locked next-up">
              <p>Finished exploring? Take the posttest to see how much you learned.</p>
              <button className="primary" onClick={() => go(indexOf(def.lesson, 'post'))}>
                Go to the posttest →
              </button>
            </div>
          </>
        ) : (
          <TestPage
            lesson={def.lesson}
            title={def.title}
            kind={step}
            onContinue={() => go(step === 'pre' ? indexOf(def.lesson, 'lesson') : isLast ? RESULTS : indexOf(def.lesson + 1, 'pre'))}
            continueLabel={step === 'pre' ? 'Start the lesson →' : isLast ? 'See all learning gains →' : `Next: Lesson ${def.lesson + 1} pretest →`}
          />
        )}
      </>
    );
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">∿</div>
          <div>
            <div className="brand-name">ML &amp; DSP Fundamentals</div>
            <div className="brand-sub">Interactive simulator</div>
          </div>
        </div>
        {MODULES.map((m) => (
          <div key={m.label}>
            <div className="module-row">
              <div className="module-label">{m.label}</div>
              <button className="module-reset" title={`Reset progress and test results for ${m.name}`} onClick={() => resetModule(m.id)}>
                ↺ Reset
              </button>
            </div>
            <nav>
              {m.lessons.map((def) => {
                const status = lessonStatus(def.lesson);
                const here = page.kind === 'step' && page.def.lesson === def.lesson;
                return (
                  <div key={def.lesson}>
                    <button className={`nav-item ${here ? 'active' : ''}`} onClick={() => openLesson(def.lesson)}>
                      <span className={`nav-num ${status !== 'none' ? 'seen' : ''} ${status === 'both' ? 'complete' : ''}`}>
                        {status === 'both' ? '✓' : def.lesson}
                      </span>
                      <span>
                        <span className="nav-title">{def.title}</span>
                        <span className="nav-short">
                          {status === 'both' ? 'Pre & post done' : status === 'pre' ? 'Pretest done · posttest pending' : def.short}
                        </span>
                      </span>
                    </button>
                    {here && page.kind === 'step' && (
                      <div className="sub-nav">
                        {(['pre', 'lesson', 'post'] as Step[]).map((s) => (
                          <button
                            key={s}
                            className={`sub-item ${page.step === s ? 'current' : ''}`}
                            disabled={s !== 'pre' && status === 'none'}
                            onClick={() => go(indexOf(def.lesson, s))}
                          >
                            {stepDone(def.lesson, s) ? '✓ ' : ''}
                            {STEP_LABEL[s]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>
        ))}
        <div className="module-label">Assessment</div>
        <nav>
          <button className={`nav-item ${page.kind === 'results' ? 'active' : ''}`} onClick={() => go(RESULTS)}>
            <span className="nav-num">★</span>
            <span>
              <span className="nav-title">Learning Gains</span>
              <span className="nav-short">Pre vs. post, all lessons</span>
            </span>
          </button>
        </nav>
        <div className="module-label">Surveys</div>
        <nav>
          {SURVEYS.map((def, k) => {
            const done = !!loadSubmission(def.id);
            const here = page.kind === 'survey' && page.def.id === def.id;
            return (
              <button key={def.id} className={`nav-item ${here ? 'active' : ''}`} onClick={() => go(surveyIndex(def.id))}>
                <span className={`nav-num ${done ? 'seen complete' : ''}`}>{done ? '✓' : String.fromCharCode(65 + k)}</span>
                <span>
                  <span className="nav-title">{def.title}</span>
                  <span className="nav-short">{done ? 'Submitted' : def.short}</span>
                </span>
              </button>
            );
          })}
        </nav>
        <div className="progress">
          <div className="progress-bar" style={{ width: `${(completed / ALL_LESSONS.length) * 100}%` }} />
        </div>
        <div className="progress-label">
          {completed} of {ALL_LESSONS.length} lessons completed (pre + post)
        </div>
        <button className="reset-all" onClick={resetAll}>
          ↺ Reset everything
        </button>
      </aside>

      <main className="main">
        <div key={`${epoch}-${active}`}>{body}</div>
        <div className="pager">
          <button className="ghost" disabled={active === 0} onClick={() => go(active - 1)}>
            ← Previous
          </button>
          <button className="primary" disabled={active === PAGES.length - 1} onClick={() => go(active + 1)}>
            Next →
          </button>
        </div>
      </main>
    </div>
  );
}
