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
  /** Which sitting, for exams held more than once a year: 'I' or 'II' for CDS and NDA. */
  sitting?: string;
  /** Question number in the printed paper (booklet series A). */
  number?: number;
  /** A figure, as a path under public/, e.g. q/2026-068.svg. */
  image?: string;
  /** 'unofficial': UPSC has not published its key yet; the answer is worked out by us. */
  key?: 'unofficial';
  /** The worked-out answer is open to doubt; check it when the official key is out. */
  disputed?: boolean;
  /** For NCERT practice: the book (an id from ncertBooks), the chapter number and its title. */
  ncert?: { book: string; chapter: number; title: string };
};

export type NcertBook = { id: string; cls: 9 | 10 | 11 | 12; area: string; title: string };

export type Marking = { correct: number; wrong: number };

/**
 * pyq        a year's paper, built from the bank (never listed in papers.json)
 * mock       a full-length mock, the same paper for everyone, numbered 1, 2, 3...
 * sectional  a fixed test on one subject, numbered within it; with a `chapter` it is a topic test
 */
export type PaperKind = 'pyq' | 'mock' | 'sectional';

export type Paper = {
  id: string;
  exam: string;
  kind: PaperKind;
  title: string;
  /** Mock 1, 2, 3... For a sectional, numbered within its subject. */
  number?: number;
  subject?: string;
  chapter?: string;
  /** Link to the discussion video, once there is one. */
  video?: string;
  /** Made of placeholder questions. */
  sample?: boolean;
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
  /** The full name, as UPSC writes it. */
  long: string;
  /**
   * The exam this platform prepares for. Only it gets full papers, a By year archive and
   * cut-offs. PYQs of every other exam are shown topic by topic, tagged "asked in".
   */
  main?: boolean;
  /** First year in the PYQ archive. Years from here to the latest are listed even before they're loaded. */
  archiveFrom?: number;
  archiveTo?: number;
  paper?: { id: string; label: string; questions: number; durationMin: number; marking: Marking };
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
