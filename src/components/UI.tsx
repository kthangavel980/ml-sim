import { ReactNode, useState } from 'react';

export function Slider(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  display?: (v: number) => string;
}) {
  const { label, value, min, max, step = 1, onChange, display } = props;
  return (
    <label className="slider">
      <span className="slider-label">
        {label} <b>{display ? display(value) : value}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function Metric({ label, value, tone }: { label: string; value: string; tone?: 'train' | 'val' | 'neutral' }) {
  return (
    <div className={`metric ${tone ?? 'neutral'}`}>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
    </div>
  );
}

export interface Question {
  prompt: string;
  options: string[];
  correct: number;
  /** Feedback shown per wrong option; falls back to `explain`. */
  hints?: (string | undefined)[];
  explain: string;
}

/**
 * Multiple-choice check with immediate feedback. Wrong answers show a hint
 * and stay retryable (formative); the explanation appears once correct.
 */
export function Quiz({ title, questions }: { title: string; questions: Question[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(questions.map(() => null));
  const [solved, setSolved] = useState<boolean[]>(questions.map(() => false));
  const score = solved.filter(Boolean).length;

  return (
    <section className="card quiz">
      <div className="card-head">
        <h3>{title}</h3>
        <span className="pill">
          {score}/{questions.length} correct
        </span>
      </div>
      {questions.map((q, qi) => {
        const p = picked[qi];
        const isRight = p === q.correct;
        return (
          <div key={qi} className="question">
            <p className="q-prompt">
              {qi + 1}. {q.prompt}
            </p>
            <div className="options">
              {q.options.map((o, oi) => (
                <button
                  key={oi}
                  className={`option ${p === oi ? (oi === q.correct ? 'right' : 'wrong') : ''}`}
                  disabled={solved[qi]}
                  onClick={() => {
                    setPicked((a) => a.map((v, i) => (i === qi ? oi : v)));
                    if (oi === q.correct) setSolved((a) => a.map((v, i) => (i === qi ? true : v)));
                  }}
                >
                  {o}
                </button>
              ))}
            </div>
            {p !== null && (
              <div className={`feedback ${isRight ? 'right' : 'wrong'}`}>
                {isRight ? (
                  <>
                    <b>Correct.</b> {q.explain}
                  </>
                ) : (
                  <>
                    <b>Not quite.</b> {q.hints?.[p] ?? 'Go back to the simulation and test this directly, then try again.'}
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}

/**
 * Predict-then-observe prompt. The simulation stays visible, but the learner
 * commits to a prediction first; the reveal compares it with what they'll see.
 */
export function Predict({ prompt, options, answer, reveal }: { prompt: string; options: string[]; answer: number; reveal: string }) {
  const [choice, setChoice] = useState<number | null>(null);
  return (
    <section className="card predict">
      <div className="card-head">
        <h3>Predict first</h3>
        <span className="pill muted">Diagnostic</span>
      </div>
      <p className="q-prompt">{prompt}</p>
      <div className="options">
        {options.map((o, i) => (
          <button key={i} className={`option ${choice === i ? 'chosen' : ''}`} disabled={choice !== null} onClick={() => setChoice(i)}>
            {o}
          </button>
        ))}
      </div>
      {choice !== null && (
        <div className={`feedback ${choice === answer ? 'right' : 'info'}`}>
          {choice === answer ? <b>Your prediction matches. </b> : <b>Interesting prediction. Test it below. </b>}
          {reveal}
        </div>
      )}
    </section>
  );
}

/** Lesson body. Its pretest and posttest live on their own pages (see App.tsx). */
export function Lesson(props: { number: number; title: string; goal: string; concept: ReactNode; children: ReactNode }) {
  return (
    <article className="lesson">
      <header className="lesson-head">
        <span className="eyebrow">Lesson {props.number}</span>
        <h2>{props.title}</h2>
        <p className="goal">{props.goal}</p>
      </header>
      <section className="card concept">{props.concept}</section>
      {props.children}
    </article>
  );
}

export function Explore({ controls, plot, side, note }: { controls: ReactNode; plot: ReactNode; side?: ReactNode; note?: ReactNode }) {
  return (
    <section className="card explore">
      <div className="card-head">
        <h3>Explore</h3>
        <span className="pill muted">Simulation</span>
      </div>
      <div className="explore-grid">
        <div className="controls">{controls}</div>
        <div className="plot-col">
          {plot}
          {side && <div className="metrics">{side}</div>}
        </div>
      </div>
      {note && <div className="observe">{note}</div>}
    </section>
  );
}
