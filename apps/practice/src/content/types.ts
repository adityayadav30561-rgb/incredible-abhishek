/** Where a question comes from. `pyq` needs a `year`. `sample` marks the placeholder bank. */
export type Source = 'pyq' | 'mcq' | 'sample';

export type Question = {
  /** Stable and unique. Progress is keyed by it, so never reuse or renumber an id. */
  id: string;
  exam: string;
  subject: string;
  chapter: string;
  source: Source;
  year?: number;
  text: string;
  options: string[];
  /** Index into `options` of the correct answer, starting at 0. */
  answer: number;
  explanation?: string;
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
export type Subject = { id: string; name: string; short: string; chapters: Chapter[] };
export type Exam = {
  id: string;
  name: string;
  /** A full paper: questions, minutes and marking, used for PYQ papers built from the bank. */
  paper: { label: string; questions: number; durationMin: number; marking: Marking };
};
