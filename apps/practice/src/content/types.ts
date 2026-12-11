/** Where a question comes from. `pyq` needs a `year`. `sample` marks the placeholder bank. */
export type Source = 'pyq' | 'mcq' | 'sample';

/**
 * single      a plain question
 * statements  "Consider the following statements": `statements` are numbered, `ask` closes it
 * match       "Match List I with List II": `lists` hold the two columns
 * assertion   Assertion (A) and Reason (R): `statements` is [assertion, reason]
 */
export type Format = 'single' | 'statements' | 'match' | 'assertion';
export type Difficulty = 1 | 2 | 3;

export type Question = {
  /** Stable and unique. Progress is keyed by it, so never reuse or renumber an id. */
  id: string;
  exam: string;
  paper?: string;
  subject: string;
  chapter: string;
  topic?: string;
  source: Source;
  year?: number;
  difficulty?: Difficulty;
  format?: Format;
  text: string;
  statements?: string[];
  lists?: { left: { title: string; items: string[] }; right: { title: string; items: string[] } };
  ask?: string;
  options: string[];
  /** Index into `options` of the correct answer, starting at 0. */
  answer: number;
  explanation?: string;
  /** Question number in the printed paper (booklet series A). */
  number?: number;
  /** A figure, as a path under public/, e.g. q/2026-068.svg. */
  image?: string;
  /** 'unofficial': UPSC has not published its key yet; the answer is worked out by us. */
  key?: 'unofficial';
  /** The worked-out answer is open to doubt; check it when the official key is out. */
  disputed?: boolean;
};

export type Marking = { correct: number; wrong: number };

export type Paper = {
  id: string;
  exam: string;
  title: string;
  year?: number;
  durationMin: number;
  marking: Marking;
  questions: string[];
};

export type Chapter = { id: string; name: string };
export type Section = { id: string; name: string };
export type Subject = { id: string; name: string; short: string; code: string; section: string; chapters: Chapter[] };
export type Exam = {
  id: string;
  name: string;
  /** First year in the PYQ archive. Years from here to the latest are listed even before they're loaded. */
  archiveFrom: number;
  archiveTo: number;
  paper: { id: string; label: string; questions: number; durationMin: number; marking: Marking };
};

export type Prompt = {
  id: string;
  kind: 'essay' | 'report' | 'argument' | 'precis' | 'comprehension';
  title: string;
  brief?: string;
  words: number;
  minutes: number;
  year?: number;
  sample?: boolean;
};
