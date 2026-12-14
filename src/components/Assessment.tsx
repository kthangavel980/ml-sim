import { useEffect, useState } from 'react';
import Plot from './Plot';
import { LESSON_TESTS, LESSON_TITLES, TestItem } from '../assessments/items';
import { SURVEYS } from '../assessments/surveys';
import { clearMemory, downloadCsv as saveCsv, getParticipantId } from '../lib/store';
import { ParticipantField, SURVEY_CSV_HEADER, loadSubmission, surveyRows } from './Survey';

export type TestKind = 'pre' | 'post';

/** One completed attempt. `answers` holds the chosen option index, or -1 for "I'm not sure yet". */
export interface Attempt {
  answers: number[];
  correct: boolean[];
  score: number;
  total: number;
  startedAt: string;
  completedAt: string;
  seconds: number;
}

const NOT_SURE = -1;
const EVENT = 'mldsp-results-changed';
const key = (lesson: number, kind: TestKind) => `mldsp-sim:test:L${lesson}:${kind}`;
export const ALL_LESSONS = Object.keys(LESSON_TESTS).map(Number).sort((a, b) => a - b);

// Results live in this browser's localStorage. If storage is blocked (private
// mode), they fall back to memory for the current session.
const memory = new Map<string, Attempt>();

export function loadAttempt(lesson: number, kind: TestKind): Attempt | null {
  try {
    const raw = localStorage.getItem(key(lesson, kind));
    if (raw) return JSON.parse(raw) as Attempt;
  } catch {
    /* fall through to memory */
  }
  return memory.get(key(lesson, kind)) ?? null;
}

function saveAttempt(lesson: number, kind: TestKind, a: Attempt | null) {
  const k = key(lesson, kind);
  if (a) memory.set(k, a);
  else memory.delete(k);
  try {
    if (a) localStorage.setItem(k, JSON.stringify(a));
    else localStorage.removeItem(k);
  } catch {
    /* memory copy is enough for this session */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Clear the pretest and posttest results for the given lessons. */
export function resetLessons(lessons: number[]) {
  lessons.forEach((l) =>
    (['pre', 'post'] as TestKind[]).forEach((k) => {
      memory.delete(key(l, k));
      try {
        localStorage.removeItem(key(l, k));
      } catch {
        /* storage unavailable */
      }
    }),
  );
  window.dispatchEvent(new Event(EVENT));
}

/** Clear everything this app has stored on this device. */
export function resetEverything() {
  memory.clear();
  clearMemory();
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('mldsp-sim:'))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Re-render the caller whenever any test result is saved or cleared. */
export function useResultsVersion() {
  const [v, setV] = useState(0);
  useEffect(() => {
    const on = () => setV((x) => x + 1);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return v;
}

const answerText = (it: TestItem, a: number | undefined) => (a === undefined ? '—' : a === NOT_SURE ? 'not sure' : it.options[a]);

/**
 * A lesson's pretest or posttest. The pretest hides correct answers; the
 * posttest (a matched parallel form) reveals both and compares the scores.
 */
export function LessonTestCard(props: { lesson: number; kind: TestKind; onContinue?: () => void; continueLabel?: string }) {
  const { lesson, kind, onContinue, continueLabel } = props;
  useResultsVersion();
  const test = LESSON_TESTS[lesson];
  const items = test[kind];
  const attempt = loadAttempt(lesson, kind);
  const [answers, setAnswers] = useState<(number | null)[]>(() => items.map(() => null));
  const [startedAt] = useState(() => new Date());
  const answered = answers.filter((a) => a !== null).length;
  const label = kind === 'pre' ? 'Pretest' : 'Posttest';

  const submit = () => {
    const now = new Date();
    const final = answers.map((a) => (a === null ? NOT_SURE : a));
    const correct = final.map((a, i) => a === items[i].correct);
    saveAttempt(lesson, kind, {
      answers: final,
      correct,
      score: correct.filter(Boolean).length,
      total: items.length,
      startedAt: startedAt.toISOString(),
      completedAt: now.toISOString(),
      seconds: Math.round((now.getTime() - startedAt.getTime()) / 1000),
    });
  };

  if (attempt && kind === 'pre') {
    return (
      <section className="card test-card done">
        <div className="card-head">
          <h3>Pretest recorded</h3>
          <span className="pill muted">
            Baseline {attempt.score}/{attempt.total}
          </span>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          The answers stay hidden for now. The posttest page after this lesson asks matching questions, and both sets of answers are
          revealed there.
        </p>
        {onContinue && (
          <div className="submit-row">
            <span />
            <button className="primary" onClick={onContinue}>
              {continueLabel ?? 'Continue →'}
            </button>
          </div>
        )}
      </section>
    );
  }

  if (attempt && kind === 'post') {
    const pre = loadAttempt(lesson, 'pre');
    const delta = pre ? attempt.score - pre.score : null;
    return (
      <section className="card test-card done">
        <div className="card-head">
          <h3>Lesson {lesson} results</h3>
          <span className={`pill ${delta !== null && delta > 0 ? 'good' : ''}`}>
            {pre ? `${pre.score}/${pre.total} → ${attempt.score}/${attempt.total}` : `${attempt.score}/${attempt.total}`}
            {delta !== null && ` (${delta >= 0 ? '+' : ''}${delta})`}
          </span>
        </div>
        <table className="pair-table">
          <thead>
            <tr>
              <th>Concept</th>
              <th>Pretest</th>
              <th>Posttest</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => {
              const p = pre?.correct[i];
              const q = attempt.correct[i];
              const tag = p === undefined ? '' : p && q ? 'Kept' : !p && q ? 'Learned' : p ? 'Slipped' : 'Still to learn';
              return (
                <tr key={i}>
                  <td>{it.concept}</td>
                  <td className={p === undefined ? '' : p ? 'ok' : 'no'}>{p === undefined ? '—' : p ? '✓' : '✗'}</td>
                  <td className={q ? 'ok' : 'no'}>{q ? '✓' : '✗'}</td>
                  <td>{tag && <span className={`tag ${tag.replace(/ /g, '-').toLowerCase()}`}>{tag}</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <details className="review">
          <summary>Review both sets of questions and answers</summary>
          {items.map((it, i) => {
            const preIt = test.pre[i];
            return (
              <div key={i} className="question">
                <p className="q-prompt">{it.concept}</p>
                <div className="review-grid">
                  <span>Pretest Q:</span>
                  <span className="ink">{preIt.prompt}</span>
                  <span>Your answer:</span>
                  <b className={pre ? (pre.correct[i] ? 'ok' : 'no') : ''}>{answerText(preIt, pre?.answers[i])}</b>
                  <span>Correct:</span>
                  <b>{preIt.options[preIt.correct]}</b>
                  <span>Posttest Q:</span>
                  <span className="ink">{it.prompt}</span>
                  <span>Your answer:</span>
                  <b className={attempt.correct[i] ? 'ok' : 'no'}>{answerText(it, attempt.answers[i])}</b>
                  <span>Correct:</span>
                  <b>{it.options[it.correct]}</b>
                </div>
                <div className={`feedback ${attempt.correct[i] ? 'right' : 'info'}`}>{it.explain}</div>
              </div>
            );
          })}
        </details>
        {onContinue && (
          <div className="submit-row">
            <span />
            <button className="primary" onClick={onContinue}>
              {continueLabel ?? 'Continue →'}
            </button>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className={`card test-card ${kind}`}>
      <div className="card-head">
        <h3>
          Lesson {lesson} {label.toLowerCase()}
        </h3>
        <span className="pill muted">
          {answered}/{items.length} answered
        </span>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>
        {kind === 'pre'
          ? `Answer these ${items.length} questions before the lesson. It is fine not to know yet: pick "I'm not sure yet" instead of guessing. The lesson unlocks once you submit.`
          : `These ${items.length} questions match the pretest concept by concept, with new numbers and scenarios. Submit to compare your two scores.`}
      </p>
      {items.map((it, qi) => (
        <div key={qi} className="question">
          <p className="q-prompt">
            {qi + 1}. {it.prompt}
          </p>
          <div className="options">
            {it.options.map((o, oi) => (
              <button key={oi} className={`option ${answers[qi] === oi ? 'chosen' : ''}`} onClick={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}>
                {o}
              </button>
            ))}
            <button
              className={`option unsure ${answers[qi] === NOT_SURE ? 'chosen' : ''}`}
              onClick={() => setAnswers((a) => a.map((v, i) => (i === qi ? NOT_SURE : v)))}
            >
              I'm not sure yet
            </button>
          </div>
        </div>
      ))}
      <div className="submit-row">
        <span className="muted">{answered < items.length ? `${items.length - answered} left` : 'All answered.'}</span>
        <button className="primary" disabled={answered < items.length} onClick={submit}>
          Submit {label.toLowerCase()}
        </button>
      </div>
    </section>
  );
}

/** Lesson status used by the sidebar. */
export function lessonStatus(lesson: number): 'none' | 'pre' | 'both' {
  if (!loadAttempt(lesson, 'pre')) return 'none';
  return loadAttempt(lesson, 'post') ? 'both' : 'pre';
}

export const MODULE_GROUPS = [
  { id: 'ml', name: 'Machine Learning', lessons: [1, 2, 3, 4, 5, 6] },
  { id: 'dsp', name: 'Signal Processing', lessons: [7, 8, 9, 10, 11, 12] },
];
const MODULES = MODULE_GROUPS;

/** Hake's normalized gain: share of the possible improvement achieved. */
const hake = (pre: number, post: number, total: number) => (pre >= total ? null : (post - pre) / (total - pre));

/** Overview of every lesson's pre/post results, with CSV export for analysis. */
export function ResultsPage({ onResetModule, onResetAll }: { onResetModule: (id: string) => void; onResetAll: () => void }) {
  useResultsVersion();
  const rows = ALL_LESSONS.map((l) => ({ l, pre: loadAttempt(l, 'pre'), post: loadAttempt(l, 'post') }));
  const paired = rows.filter((r) => r.pre && r.post);

  const summary = (lessons: number[]) => {
    const ps = rows.filter((r) => lessons.includes(r.l) && r.pre && r.post);
    const pre = ps.reduce((s, r) => s + r.pre!.score, 0);
    const post = ps.reduce((s, r) => s + r.post!.score, 0);
    const total = ps.reduce((s, r) => s + r.post!.total, 0);
    return { n: ps.length, pre, post, total, g: total ? hake(pre, post, total) : null };
  };

  const pid = getParticipantId();
  const downloadCsv = () => {
    const out = [['participant_id', 'lesson', 'lesson_title', 'pair', 'concept', 'pre_answer', 'pre_correct', 'post_answer', 'post_correct', 'pre_seconds', 'post_seconds', 'pre_completed', 'post_completed']];
    rows.forEach(({ l, pre, post }) => {
      const t = LESSON_TESTS[l];
      t.pre.forEach((it, i) => {
        out.push([
          pid,
          String(l),
          LESSON_TITLES[l],
          String(i + 1),
          it.concept,
          pre ? answerText(it, pre.answers[i]) : '',
          pre ? String(pre.correct[i]) : '',
          post ? answerText(t.post[i], post.answers[i]) : '',
          post ? String(post.correct[i]) : '',
          pre ? String(pre.seconds) : '',
          post ? String(post.seconds) : '',
          pre?.completedAt ?? '',
          post?.completedAt ?? '',
        ]);
      });
    });
    saveCsv(`pre-post-results${pid ? '-' + pid : ''}.csv`, out);
  };

  const surveysDone = SURVEYS.map((d) => ({ d, sub: loadSubmission(d.id) })).filter((x) => x.sub);
  const downloadSurveys = () => {
    saveCsv(`surveys${pid ? '-' + pid : ''}.csv`, [SURVEY_CSV_HEADER, ...surveysDone.flatMap(({ d, sub }) => surveyRows(d, sub!))]);
  };

  const fmtG = (g: number | null) => (g === null ? '—' : `${g.toFixed(2)} (${g >= 0.7 ? 'high' : g >= 0.3 ? 'medium' : 'low'})`);

  return (
    <article className="lesson">
      <header className="lesson-head">
        <span className="eyebrow">Assessment</span>
        <h2>Learning gains</h2>
        <p className="goal">
          Every lesson opens with a five-question pretest and closes with a matched posttest: each posttest question covers the same
          concept as its pretest partner, with different numbers or a different scenario. This page compares them.
        </p>
      </header>

      <section className="card">
        <ParticipantField />
      </section>

      <section className="card challenge">
        <div className="card-head">
          <h3>Summary</h3>
          <span className="pill">
            {paired.length}/{ALL_LESSONS.length} lessons with both tests
          </span>
        </div>
        <div className="metrics four">
          {[...MODULES.map((m) => ({ name: m.name, s: summary(m.lessons) })), { name: 'Overall', s: summary(ALL_LESSONS) }].map(({ name, s }) => (
            <div key={name} className="metric neutral">
              <div className="metric-label">{name}</div>
              <div className="metric-value">{s.n ? `${s.pre}/${s.total} → ${s.post}/${s.total}` : 'no paired results yet'}</div>
              <div className="metric-label">normalized gain g: {fmtG(s.g)}</div>
            </div>
          ))}
        </div>
        <Plot
          height={320}
          data={[
            { type: 'bar', name: 'Pretest', x: rows.map((r) => `L${r.l}`), y: rows.map((r) => (r.pre ? (100 * r.pre.score) / r.pre.total : null)), marker: { color: '#94a3b8' } },
            { type: 'bar', name: 'Posttest', x: rows.map((r) => `L${r.l}`), y: rows.map((r) => (r.post ? (100 * r.post.score) / r.post.total : null)), marker: { color: '#4f46e5' } },
          ]}
          layout={{
            barmode: 'group',
            xaxis: { title: { text: 'Lesson' }, gridcolor: '#e2e8f0' },
            yaxis: { title: { text: '% correct' }, range: [0, 105], gridcolor: '#e2e8f0' },
          }}
        />
        <p className="muted">
          Normalized gain g = (post − pre) / (max − pre) is the share of the <i>possible</i> improvement achieved. Above 0.7 is high,
          0.3–0.7 medium. Only lessons with both tests count toward g.
        </p>
      </section>

      <section className="card">
        <div className="card-head">
          <h3>By lesson</h3>
        </div>
        <table className="pair-table">
          <thead>
            <tr>
              <th>Lesson</th>
              <th>Pretest</th>
              <th>Posttest</th>
              <th>Change</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ l, pre, post }) => (
              <tr key={l}>
                <td>
                  {l}. {LESSON_TITLES[l]}
                </td>
                <td>{pre ? `${pre.score}/${pre.total}` : '—'}</td>
                <td>{post ? `${post.score}/${post.total}` : '—'}</td>
                <td className={pre && post ? (post.score > pre.score ? 'ok' : post.score < pre.score ? 'no' : '') : ''}>
                  {pre && post ? `${post.score - pre.score >= 0 ? '+' : ''}${post.score - pre.score}` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="submit-row">
          <div className="reset-group">
            {MODULE_GROUPS.map((m) => (
              <button key={m.id} className="ghost danger" onClick={() => onResetModule(m.id)}>
                Reset {m.name}
              </button>
            ))}
            <button className="danger-solid" onClick={onResetAll}>
              Reset everything
            </button>
          </div>
          <div className="reset-group">
            <button className="ghost" disabled={surveysDone.length === 0} onClick={downloadSurveys} title={surveysDone.length ? undefined : 'No surveys submitted yet'}>
              Download surveys (CSV)
            </button>
            <button className="primary" onClick={downloadCsv}>
              Download test results (CSV)
            </button>
          </div>
        </div>
      </section>
    </article>
  );
}

/** Full page wrapping a lesson's pretest or posttest. */
export function TestPage(props: { lesson: number; title: string; kind: TestKind; onContinue: () => void; continueLabel: string }) {
  const { lesson, title, kind } = props;
  return (
    <article className="lesson">
      <header className="lesson-head">
        <span className="eyebrow">
          Lesson {lesson} · {kind === 'pre' ? 'Pretest' : 'Posttest'}
        </span>
        <h2>{title}</h2>
        <p className="goal">
          {kind === 'pre'
            ? 'Check what you already know before the lesson. Your answers set a baseline and are not graded.'
            : 'Check what you learned. These questions match the pretest one for one, so your two scores can be compared directly.'}
        </p>
      </header>
      <LessonTestCard lesson={lesson} kind={kind} onContinue={props.onContinue} continueLabel={props.continueLabel} />
    </article>
  );
}
