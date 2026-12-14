// Survey instruments.
//
// 1. Feedback survey: the learner's experience using the tool. It includes the
//    standard 10-item System Usability Scale (SUS, Brooke 1996) so usability
//    can be reported as a single 0–100 score, plus items on each design feature
//    of the simulator and open-ended comments.
// 2. Evaluation survey: qualitative. Mostly open-ended prompts, plus learner
//    background and a retrospective (then-and-now) self-rating, for thematic
//    analysis alongside the pre/post test gains.

import { LESSON_TITLES } from './items';

export type Question =
  | { id: string; type: 'likert'; text: string; required?: boolean }
  /** Numeric rating scale, 1–5 unless min/max are given. */
  | { id: string; type: 'scale'; text: string; low: string; high: string; min?: number; max?: number; required?: boolean }
  | { id: string; type: 'choice'; text: string; options: string[]; required?: boolean }
  | { id: string; type: 'multi'; text: string; options: string[]; required?: boolean }
  | { id: string; type: 'text'; text: string; hint?: string; required?: boolean };

export interface Section {
  title: string;
  intro?: string;
  questions: Question[];
}

export type SurveyId = 'feedback' | 'evaluation';

export interface SurveyDef {
  id: SurveyId;
  title: string;
  short: string;
  intro: string;
  consent: string;
  sections: Section[];
}

export const LIKERT = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'];

const LESSONS = Object.entries(LESSON_TITLES).map(([n, t]) => `${n}. ${t}`);

export const FEEDBACK_SURVEY: SurveyDef = {
  id: 'feedback',
  title: 'Feedback Survey',
  short: 'Your experience using the tool',
  intro:
    'Tell us what it was like to use the simulator. There are no right or wrong answers, and honest criticism is the most useful kind. It takes about 5 minutes.',
  consent: 'I agree that my anonymous responses may be used to evaluate and improve this simulator as part of a course project.',
  sections: [
    {
      title: 'Usability',
      intro: 'Rate how much you agree with each statement about the simulator.',
      questions: [
        { id: 'sus1', type: 'likert', text: 'I think that I would like to use this simulator frequently.', required: true },
        { id: 'sus2', type: 'likert', text: 'I found the simulator unnecessarily complex.', required: true },
        { id: 'sus3', type: 'likert', text: 'I thought the simulator was easy to use.', required: true },
        { id: 'sus4', type: 'likert', text: 'I think that I would need the support of a technical person to be able to use this simulator.', required: true },
        { id: 'sus5', type: 'likert', text: 'I found the various functions in this simulator were well integrated.', required: true },
        { id: 'sus6', type: 'likert', text: 'I thought there was too much inconsistency in this simulator.', required: true },
        { id: 'sus7', type: 'likert', text: 'I would imagine that most people would learn to use this simulator very quickly.', required: true },
        { id: 'sus8', type: 'likert', text: 'I found the simulator very cumbersome to use.', required: true },
        { id: 'sus9', type: 'likert', text: 'I felt very confident using the simulator.', required: true },
        { id: 'sus10', type: 'likert', text: 'I needed to learn a lot of things before I could get going with this simulator.', required: true },
      ],
    },
    {
      title: 'Learning features',
      intro: 'Rate how much each part of the lessons helped you.',
      questions: [
        { id: 'f_sim', type: 'likert', text: 'The interactive simulations (sliders and live plots) helped me understand the concepts.', required: true },
        { id: 'f_predict', type: 'likert', text: 'Making a prediction before exploring made me think harder about the concept.', required: true },
        { id: 'f_observe', type: 'likert', text: 'The "Observe" prompts told me what to look for in the simulation.', required: true },
        { id: 'f_quiz', type: 'likert', text: 'The quiz hints and explanations helped me fix misunderstandings.', required: true },
        { id: 'f_challenge', type: 'likert', text: 'The challenges (model selection and denoising) were a good test of what I learned.', required: true },
        { id: 'f_tests', type: 'likert', text: 'The pretest and posttest pages were clear and easy to complete.', required: true },
        { id: 'f_gains', type: 'likert', text: 'Seeing my pretest vs. posttest results was motivating.', required: true },
        { id: 'f_bridge', type: 'likert', text: 'The connections between the Machine Learning and Signal Processing modules were clear.', required: true },
        { id: 'f_pace', type: 'choice', text: 'How was the pace and amount of content per lesson?', options: ['Too little', 'About right', 'Too much'], required: true },
      ],
    },
    {
      title: 'Lessons',
      questions: [
        { id: 'most_helpful', type: 'multi', text: 'Which lessons were MOST helpful? (Select any.)', options: LESSONS },
        { id: 'least_helpful', type: 'multi', text: 'Which lessons were LEAST helpful or most confusing? (Select any.)', options: LESSONS },
      ],
    },
    {
      title: 'Comments',
      questions: [
        { id: 'liked', type: 'text', text: 'What did you like most about the simulator?' },
        { id: 'frustrating', type: 'text', text: 'What was frustrating, confusing, or hard to use?' },
        { id: 'bugs', type: 'text', text: 'Did anything not work as expected (bugs, layout problems, slow plots)?', hint: 'Mention the lesson and what you were doing if you can.' },
        { id: 'suggestions', type: 'text', text: 'What one change would most improve the simulator?' },
        { id: 'recommend', type: 'scale', text: 'How likely are you to recommend this simulator to a classmate?', low: 'Not at all likely', high: 'Extremely likely', min: 0, max: 10, required: true },
      ],
    },
  ],
};

export const EVALUATION_SURVEY: SurveyDef = {
  id: 'evaluation',
  title: 'Evaluation Survey',
  short: 'Reflect on what and how you learned',
  intro:
    'This survey asks you to reflect, in your own words, on what you learned and how. Your written answers will be analyzed (anonymously) together with your test results, so full sentences and concrete examples are especially valuable. It takes about 10–15 minutes.',
  consent:
    'I agree that my anonymous written responses and test results may be analyzed and quoted (without identifying me) in the final report for this course project.',
  sections: [
    {
      title: 'About you',
      questions: [
        { id: 'role', type: 'choice', text: 'Which best describes you?', options: ['Undergraduate student', 'Graduate student', 'Working professional', 'Self-learner', 'Other'], required: true },
        { id: 'prior_ml', type: 'choice', text: 'Before using this tool, how much machine learning had you studied?', options: ['None', 'A little (videos, tutorials)', 'One course', 'More than one course or professional use'], required: true },
        { id: 'prior_dsp', type: 'choice', text: 'Before using this tool, how much signal processing had you studied?', options: ['None', 'A little (videos, tutorials)', 'One course', 'More than one course or professional use'], required: true },
        { id: 'time', type: 'choice', text: 'About how long did you spend with the simulator in total?', options: ['Under 30 minutes', '30–60 minutes', '1–2 hours', 'More than 2 hours'], required: true },
      ],
    },
    {
      title: 'Self-rated understanding: then and now',
      intro: 'Think back to before you used the simulator, then rate yourself now.',
      questions: [
        { id: 'ml_before', type: 'scale', text: 'My understanding of the ML topics (regression, overfitting, bias–variance) BEFORE using the tool', low: 'Very weak', high: 'Very strong', required: true },
        { id: 'ml_after', type: 'scale', text: 'My understanding of the ML topics NOW', low: 'Very weak', high: 'Very strong', required: true },
        { id: 'dsp_before', type: 'scale', text: 'My understanding of the signal processing topics (sampling, DFT, filtering) BEFORE using the tool', low: 'Very weak', high: 'Very strong', required: true },
        { id: 'dsp_after', type: 'scale', text: 'My understanding of the signal processing topics NOW', low: 'Very weak', high: 'Very strong', required: true },
      ],
    },
    {
      title: 'Understanding',
      intro: 'Answer in your own words. There is no need to look anything up; we are interested in how you think about these ideas now.',
      questions: [
        { id: 'q_tradeoff', type: 'text', text: 'Explain the bias–variance tradeoff as you now understand it. Where did it show up in each module?', required: true },
        { id: 'q_moment', type: 'text', text: 'Describe a specific moment when a simulation changed or confirmed how you thought about a concept. Which lesson was it, and what did you see?', required: true },
        { id: 'q_unclear', type: 'text', text: 'Which concept still feels unclear or shaky, and why do you think that is?', required: true },
      ],
    },
    {
      title: 'Learning experience',
      questions: [
        { id: 'q_predict', type: 'text', text: 'How did committing to a prediction before using a simulation affect the way you explored it?' },
        { id: 'q_tests', type: 'text', text: 'Did taking a pretest before each lesson change how you approached the lesson? How?' },
        { id: 'q_compare', type: 'text', text: 'How did learning these topics with the simulator compare with learning from lectures, videos, or textbooks?', required: true },
        { id: 'q_bridge', type: 'text', text: 'Did studying machine learning and signal processing side by side change how you think about either subject? Explain.' },
      ],
    },
    {
      title: 'Looking ahead',
      questions: [
        { id: 'q_apply', type: 'text', text: 'Where could you use what you learned here (coursework, projects, work)?' },
        { id: 'q_other', type: 'text', text: 'Is there anything else about your learning experience you would like to share?' },
      ],
    },
  ],
};

export const SURVEYS: SurveyDef[] = [FEEDBACK_SURVEY, EVALUATION_SURVEY];

/**
 * System Usability Scale score (0–100). Odd items are positively worded
 * (score − 1); even items are negatively worded (5 − score). Sum × 2.5.
 */
export function susScore(responses: Record<string, unknown>): number | null {
  let sum = 0;
  for (let i = 1; i <= 10; i++) {
    const v = responses[`sus${i}`];
    if (typeof v !== 'number') return null;
    sum += i % 2 === 1 ? v - 1 : 5 - v;
  }
  return sum * 2.5;
}

/** Common adjective interpretation of SUS scores (Bangor, Kortum & Miller 2009). */
export function susGrade(score: number): string {
  if (score >= 85) return 'excellent';
  if (score >= 71) return 'good';
  if (score >= 51) return 'OK';
  if (score >= 38) return 'poor';
  return 'very poor';
}
