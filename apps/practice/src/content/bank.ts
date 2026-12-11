import rawQuestions from './questions.json';
import rawPapers from './papers.json';
import { exams, subjects } from './taxonomy';
import type { Paper, Question } from './types';

export const questions = rawQuestions as Question[];
export const byId = new Map(questions.map((q) => [q.id, q]));

/** True while the bank holds only the placeholder questions. */
export const isSampleBank = questions.length > 0 && questions.every((q) => q.source === 'sample');

export const examById = new Map(exams.map((e) => [e.id, e]));
export const subjectById = new Map(subjects.map((s) => [s.id, s]));
export const chapterName = (subject: string, chapter: string) =>
  subjectById.get(subject)?.chapters.find((c) => c.id === chapter)?.name ?? chapter;

/**
 * Papers for full-length tests: each exam-year of PYQs becomes a paper on its own, in the
 * order the questions appear in the bank, plus any mock papers listed in papers.json.
 */
function buildPapers(): Paper[] {
  const pyq = new Map<string, Question[]>();
  for (const q of questions) {
    if (q.source !== 'pyq' || !q.year) continue;
    const key = `${q.exam}-${q.year}`;
    pyq.set(key, [...(pyq.get(key) ?? []), q]);
  }
  const fromPyq: Paper[] = [...pyq.entries()].map(([key, qs]) => {
    const exam = examById.get(qs[0].exam)!;
    // Scale the time to the number of questions, in case a year is only partly loaded.
    const minutes = Math.round((exam.paper.durationMin * qs.length) / exam.paper.questions);
    return {
      id: `pyq-${key}`,
      exam: exam.id,
      title: `${exam.name} ${qs[0].year} ${exam.paper.label}`,
      year: qs[0].year,
      durationMin: Math.max(1, Math.min(exam.paper.durationMin, minutes)),
      marking: exam.paper.marking,
      questions: qs.map((q) => q.id),
    };
  });
  fromPyq.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  return [...fromPyq, ...(rawPapers as Paper[])];
}
export const papers = buildPapers();
export const paperById = new Map(papers.map((p) => [p.id, p]));

export const years = [...new Set(questions.filter((q) => q.source === 'pyq' && q.year).map((q) => q.year!))].sort((a, b) => b - a);

/** A practice set is a filter over the bank. Every list and player is driven by one. */
export type SetFilter = { exam?: string; subject?: string; chapter?: string; year?: number; source?: string };

export function filterQuestions(f: SetFilter): Question[] {
  return questions.filter(
    (q) =>
      (!f.exam || q.exam === f.exam) &&
      (!f.subject || q.subject === f.subject) &&
      (!f.chapter || q.chapter === f.chapter) &&
      (!f.year || q.year === f.year) &&
      (!f.source || q.source === f.source),
  );
}

export function setTitle(f: SetFilter): string {
  if (f.chapter && f.subject) return chapterName(f.subject, f.chapter);
  if (f.subject) return subjectById.get(f.subject)?.name ?? f.subject;
  if (f.year) return `${examById.get(f.exam ?? '')?.name ?? ''} ${f.year} PYQs`.trim();
  if (f.exam) return `${examById.get(f.exam)?.name ?? f.exam} question bank`;
  return 'All questions';
}

export function setToParams(f: SetFilter): URLSearchParams {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== '') p.set(k, String(v));
  return p;
}

export function paramsToSet(p: URLSearchParams): SetFilter {
  const year = p.get('year');
  return {
    exam: p.get('exam') ?? undefined,
    subject: p.get('subject') ?? undefined,
    chapter: p.get('chapter') ?? undefined,
    year: year ? Number(year) : undefined,
    source: p.get('source') ?? undefined,
  };
}

// Catch mistakes in a newly added bank during development rather than in front of students.
if (import.meta.env.DEV) {
  const seen = new Set<string>();
  for (const q of questions) {
    const where = `Question ${q.id}`;
    if (seen.has(q.id)) console.error(`${where}: duplicate id`);
    seen.add(q.id);
    if (!examById.has(q.exam)) console.error(`${where}: unknown exam "${q.exam}"`);
    if (!subjectById.has(q.subject)) console.error(`${where}: unknown subject "${q.subject}"`);
    else if (!subjectById.get(q.subject)!.chapters.some((c) => c.id === q.chapter)) console.error(`${where}: unknown chapter "${q.chapter}"`);
    if (q.answer < 0 || q.answer >= q.options.length) console.error(`${where}: answer out of range`);
    if (q.source === 'pyq' && !q.year) console.error(`${where}: PYQ without a year`);
  }
  for (const p of rawPapers as Paper[]) for (const id of p.questions) if (!byId.has(id)) console.error(`Paper ${p.id}: unknown question ${id}`);
}
