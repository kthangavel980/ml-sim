import { useEffect, useRef, useState } from 'react';
import { LIKERT, Question, SurveyDef, susGrade, susScore } from '../assessments/surveys';
import { downloadCsv, getParticipantId, readJSON, setParticipantId, useStoreVersion, writeJSON } from '../lib/store';

type Answer = number | string | string[];
type Responses = Record<string, Answer>;

export interface Submission {
  participantId: string;
  consent: boolean;
  responses: Responses;
  startedAt: string;
  submittedAt: string;
}

const draftKey = (id: string) => `survey:${id}:draft`;
const doneKey = (id: string) => `survey:${id}`;

export const loadSubmission = (id: string) => readJSON<Submission>(doneKey(id));

const isAnswered = (a: Answer | undefined) => (Array.isArray(a) ? a.length > 0 : typeof a === 'string' ? a.trim().length > 0 : a !== undefined);

/** Shared anonymous participant code, used to link surveys and test results in the exports. */
export function ParticipantField() {
  useStoreVersion();
  const [value, setValue] = useState(getParticipantId);
  return (
    <label className="participant">
      <span>
        <b>Participant code</b> <span className="muted">(optional; anonymous; use the code your instructor or researcher gave you)</span>
      </span>
      <input
        type="text"
        value={value}
        maxLength={40}
        placeholder="e.g. P07"
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => setParticipantId(value)}
      />
    </label>
  );
}

function responseText(q: Question, a: Answer | undefined): string {
  if (a === undefined) return '';
  if (q.type === 'likert' && typeof a === 'number') return `${a} (${LIKERT[a - 1]})`;
  if (Array.isArray(a)) return a.join('; ');
  return String(a);
}

export function surveyRows(def: SurveyDef, sub: Submission): string[][] {
  const rows: string[][] = [];
  def.sections.forEach((sec) =>
    sec.questions.forEach((q) => {
      rows.push([sub.participantId, def.id, sub.submittedAt, sec.title, q.id, q.type, q.text, responseText(q, sub.responses[q.id])]);
    }),
  );
  if (def.id === 'feedback') {
    const sus = susScore(sub.responses);
    rows.push([sub.participantId, def.id, sub.submittedAt, 'Derived', 'sus_score', 'score', 'System Usability Scale score (0–100)', sus === null ? '' : String(sus)]);
  }
  return rows;
}

export const SURVEY_CSV_HEADER = ['participant_id', 'survey', 'submitted_at', 'section', 'question_id', 'type', 'question', 'response'];

/** A full-page survey. Answers are saved as a draft while typing and can be edited after submitting. */
export default function Survey({ def, onContinue, continueLabel }: { def: SurveyDef; onContinue?: () => void; continueLabel?: string }) {
  useStoreVersion();
  const submitted = loadSubmission(def.id);
  const [editing, setEditing] = useState(!submitted);
  const [responses, setResponses] = useState<Responses>(() => submitted?.responses ?? readJSON<Responses>(draftKey(def.id)) ?? {});
  const [consent, setConsent] = useState(submitted?.consent ?? false);
  const [startedAt] = useState(() => new Date().toISOString());
  const [missing, setMissing] = useState<string[]>([]);
  const firstMissing = useRef<HTMLDivElement | null>(null);

  // Keep an unsent draft so a refresh doesn't lose long written answers.
  useEffect(() => {
    if (editing) writeJSON(draftKey(def.id), responses, false);
  }, [responses, editing, def.id]);

  const all = def.sections.flatMap((s) => s.questions);
  const required = all.filter((q) => q.required);
  const answeredRequired = required.filter((q) => isAnswered(responses[q.id])).length;
  const set = (id: string, a: Answer) => setResponses((r) => ({ ...r, [id]: a }));

  const submit = () => {
    const miss = required.filter((q) => !isAnswered(responses[q.id])).map((q) => q.id);
    if (!consent) miss.push('__consent');
    setMissing(miss);
    if (miss.length) {
      setTimeout(() => firstMissing.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 0);
      return;
    }
    writeJSON(doneKey(def.id), {
      participantId: getParticipantId(),
      consent,
      responses,
      startedAt: submitted?.startedAt ?? startedAt,
      submittedAt: new Date().toISOString(),
    } satisfies Submission);
    writeJSON(draftKey(def.id), null);
    setEditing(false);
    window.scrollTo({ top: 0 });
  };

  let refAssigned = false;
  const refFor = (id: string) => {
    if (!refAssigned && missing.includes(id)) {
      refAssigned = true;
      return firstMissing;
    }
    return undefined;
  };

  return (
    <article className="lesson">
      <header className="lesson-head">
        <span className="eyebrow">Survey</span>
        <h2>{def.title}</h2>
        <p className="goal">{def.intro}</p>
      </header>

      {!editing && submitted ? (
        <SurveyDone def={def} sub={submitted} onEdit={() => setEditing(true)} onContinue={onContinue} continueLabel={continueLabel} />
      ) : (
        <>
          <section className="card">
            <ParticipantField />
          </section>
          {def.sections.map((sec) => (
            <section key={sec.title} className="card survey-section">
              <div className="card-head">
                <h3>{sec.title}</h3>
              </div>
              {sec.intro && <p className="muted" style={{ marginTop: 0 }}>{sec.intro}</p>}
              {sec.questions.map((q) => (
                <div key={q.id} ref={refFor(q.id)} className={`survey-q ${missing.includes(q.id) && !isAnswered(responses[q.id]) ? 'missing' : ''}`}>
                  <p className="q-prompt">
                    {q.text}
                    {q.required && <span className="req"> *</span>}
                  </p>
                  <QuestionInput q={q} value={responses[q.id]} onChange={(a) => set(q.id, a)} />
                </div>
              ))}
            </section>
          ))}
          <section className="card">
            <div ref={refFor('__consent')} className={`survey-q ${missing.includes('__consent') && !consent ? 'missing' : ''}`}>
              <label className="check consent">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> {def.consent} <span className="req">*</span>
              </label>
            </div>
            <div className="submit-row">
              <span className="muted">
                {answeredRequired}/{required.length} required answered{missing.length > 0 && ' · please complete the highlighted items'}
              </span>
              <div className="reset-group">
                {submitted && (
                  <button className="ghost" onClick={() => setEditing(false)}>
                    Cancel editing
                  </button>
                )}
                <button className="primary" onClick={submit}>
                  {submitted ? 'Save changes' : 'Submit survey'}
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </article>
  );
}

function QuestionInput({ q, value, onChange }: { q: Question; value: Answer | undefined; onChange: (a: Answer) => void }) {
  switch (q.type) {
    case 'likert':
      return (
        <div className="likert" role="radiogroup">
          {LIKERT.map((label, i) => (
            <button key={label} role="radio" aria-checked={value === i + 1} className={`likert-opt ${value === i + 1 ? 'chosen' : ''}`} onClick={() => onChange(i + 1)}>
              <span className="likert-num">{i + 1}</span>
              <span>{label}</span>
            </button>
          ))}
        </div>
      );
    case 'scale': {
      const min = q.min ?? 1;
      const max = q.max ?? 5;
      const pts = Array.from({ length: max - min + 1 }, (_, i) => min + i);
      return (
        <div className="scale">
          <span className="muted">{q.low}</span>
          <div className="scale-pts">
            {pts.map((p) => (
              <button key={p} className={`scale-pt ${value === p ? 'chosen' : ''}`} onClick={() => onChange(p)}>
                {p}
              </button>
            ))}
          </div>
          <span className="muted">{q.high}</span>
        </div>
      );
    }
    case 'choice':
      return (
        <div className="options">
          {q.options.map((o) => (
            <button key={o} className={`option ${value === o ? 'chosen' : ''}`} onClick={() => onChange(o)}>
              {o}
            </button>
          ))}
        </div>
      );
    case 'multi': {
      const sel = Array.isArray(value) ? value : [];
      return (
        <div className="multi">
          {q.options.map((o) => (
            <label key={o} className="check">
              <input type="checkbox" checked={sel.includes(o)} onChange={(e) => onChange(e.target.checked ? [...sel, o] : sel.filter((s) => s !== o))} /> {o}
            </label>
          ))}
        </div>
      );
    }
    case 'text':
      return (
        <>
          {q.hint && <p className="muted" style={{ margin: '0 0 6px' }}>{q.hint}</p>}
          <textarea rows={4} value={typeof value === 'string' ? value : ''} onChange={(e) => onChange(e.target.value)} placeholder="Type your answer…" />
        </>
      );
  }
}

function SurveyDone(props: { def: SurveyDef; sub: Submission; onEdit: () => void; onContinue?: () => void; continueLabel?: string }) {
  const { def, sub } = props;
  const sus = def.id === 'feedback' ? susScore(sub.responses) : null;
  const words = def.sections
    .flatMap((s) => s.questions)
    .filter((q) => q.type === 'text')
    .reduce((n, q) => n + String(sub.responses[q.id] ?? '').split(/\s+/).filter(Boolean).length, 0);

  return (
    <section className="card challenge">
      <div className="card-head">
        <h3>Thank you, your responses are saved</h3>
        <span className="pill good">Submitted {new Date(sub.submittedAt).toLocaleString()}</span>
      </div>
      <div className="metrics">
        <div className="metric neutral">
          <div className="metric-label">Participant code</div>
          <div className="metric-value">{sub.participantId || '(none)'}</div>
        </div>
        {sus !== null ? (
          <div className="metric train">
            <div className="metric-label">Your usability (SUS) score</div>
            <div className="metric-value">
              {sus.toFixed(1)} / 100 ({susGrade(sus)})
            </div>
          </div>
        ) : (
          <div className="metric train">
            <div className="metric-label">Words written</div>
            <div className="metric-value">{words}</div>
          </div>
        )}
        <div className="metric val">
          <div className="metric-label">Consent to use in analysis</div>
          <div className="metric-value">{sub.consent ? 'Yes' : 'No'}</div>
        </div>
      </div>
      {sus !== null && (
        <p className="muted">
          The System Usability Scale turns the first 10 statements into a 0–100 score. 68 is roughly average across published studies.
        </p>
      )}
      <div className="submit-row">
        <div className="reset-group">
          <button className="ghost" onClick={props.onEdit}>
            Edit responses
          </button>
          <button className="ghost" onClick={() => downloadCsv(`${def.id}-survey${sub.participantId ? '-' + sub.participantId : ''}.csv`, [SURVEY_CSV_HEADER, ...surveyRows(def, sub)])}>
            Download responses (CSV)
          </button>
        </div>
        {props.onContinue && (
          <button className="primary" onClick={props.onContinue}>
            {props.continueLabel ?? 'Continue →'}
          </button>
        )}
      </div>
    </section>
  );
}
