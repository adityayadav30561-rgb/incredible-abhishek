import rawQuestions from './questions.json';
import rawPapers from './papers.json';
import rawPrompts from './prompts.json';
import { exams, FORMAT_NAMES, ncertBooks, subjects } from './taxonomy';
import type { Difficulty, Format, Paper, Prompt, Question } from './types';

export const questions = rawQuestions as Question[];
export const byId = new Map(questions.map((q) => [q.id, q]));
export const prompts = rawPrompts as Prompt[];

/** True while the bank holds only the placeholder questions. */
export const isSampleBank = questions.length > 0 && questions.every((q) => q.source === 'sample');

export const examById = new Map(exams.map((e) => [e.id, e]));
export const subjectById = new Map(subjects.map((s) => [s.id, s]));
export const chapterName = (subject: string, chapter: string) =>
  subjectById.get(subject)?.chapters.find((c) => c.id === chapter)?.name ?? chapter;
export const formatOf = (q: Question): Format => q.format ?? 'single';
/** The exam this platform prepares for: CAPF AC. */
export const mainExam = exams.find((e) => e.main)!;
/** "CDS II 2023", "CAPF AC 2025": where a PYQ was asked. */
export const askedIn = (q: Question) => {
  if (q.source !== 'pyq') return '';
  const e = examById.get(q.exam);
  return [e?.name ?? q.exam, q.sitting, q.year].filter(Boolean).join(' ');
};
/** The short tag shown on a question: "PYQ 2025" for CAPF, "CDS II 2023" for other exams. */
export const pyqTag = (q: Question) => (q.exam === mainExam.id ? `PYQ ${q.year}` : askedIn(q));
export const qCode = (q: Question) =>
  q.year && q.number ? `${q.exam === mainExam.id ? '' : `${examById.get(q.exam)?.name ?? q.exam} `}${q.year}${q.sitting ? ` ${q.sitting}` : ''}·Q${q.number}` : `${subjectById.get(q.subject)?.code ?? 'Q'}·${q.id.replace(/^\D+/, '').replace(/^0+/, '') || q.id}`;

/**
 * Every year of the main exam's PYQs becomes a paper, in printed order, plus the mocks and
 * fixed sectionals in papers.json. Other exams' PYQs never make papers.
 */
function buildPapers(): Paper[] {
  const pyq = new Map<string, Question[]>();
  for (const q of questions) {
    if (q.source !== 'pyq' || !q.year || !examById.get(q.exam)?.main) continue;
    const key = `${q.exam}-${q.year}`;
    pyq.set(key, [...(pyq.get(key) ?? []), q]);
  }
  const fromPyq: Paper[] = [...pyq.entries()].map(([key, unsorted]) => {
    const qs = [...unsorted].sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
    const exam = examById.get(qs[0].exam)!;
    const ep = exam.paper!;
    const minutes = Math.round((ep.durationMin * qs.length) / ep.questions);
    return {
      id: `pyq-${key}`,
      exam: exam.id,
      kind: 'pyq' as const,
      title: `${exam.name} ${qs[0].year} ${ep.label}`,
      year: qs[0].year,
      durationMin: Math.max(1, Math.min(ep.durationMin, minutes)),
      marking: ep.marking,
      questions: qs.map((q) => q.id),
    };
  });
  fromPyq.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  return [...fromPyq, ...(rawPapers as Paper[])];
}
export const papers = buildPapers();
export const paperById = new Map(papers.map((p) => [p.id, p]));
export const pyqPapers = papers.filter((p) => p.kind === 'pyq');
export const mockPapers = papers.filter((p) => p.kind === 'mock').sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
/** A set test's short name, for a chip: "Mock 1", "POL Sectional 2". */
export const testLabel = (p: Paper) =>
  p.kind === 'mock' ? `Mock ${p.number ?? ''}`.trim()
  : p.chapter ? `${chapterName(p.subject ?? '', p.chapter)} Test ${p.number ?? ''}`.trim()
  : `${subjectById.get(p.subject ?? '')?.short ?? ''} Sectional ${p.number ?? ''}`.trim();
/** The full mocks and set sectionals each question appears in. Their questions all live in the bank. */
export const testsOf = new Map<string, Paper[]>();
for (const p of papers) if (p.kind !== 'pyq') for (const id of p.questions) testsOf.set(id, [...(testsOf.get(id) ?? []), p]);
if (import.meta.env.DEV) for (const p of papers) {
  const missing = p.questions.filter((id) => !byId.has(id));
  if (missing.length) console.warn(`${p.id} lists questions that are not in the bank:`, missing);
}
export const fixedSectionals = papers.filter((p) => p.kind === 'sectional').sort((a, b) => (a.number ?? 0) - (b.number ?? 0));

/** The archive: every exam year from archiveFrom to archiveTo, with whatever is loaded for it. */
export const archive = exams.filter((e) => e.main).flatMap((e) => {
  const out = [];
  for (let y = e.archiveTo!; y >= e.archiveFrom!; y--) {
    const qs = questions.filter((q) => q.exam === e.id && q.source === 'pyq' && q.year === y);
    out.push({ exam: e, year: y, questions: qs, paper: papers.find((p) => p.exam === e.id && p.year === y) });
  }
  return out;
});

/** PYQ count per subject per year, for the weightage map. */
export function trends() {
  const years = archive.map((a) => a.year);
  const grid = subjects.map((s) => ({
    subject: s,
    counts: years.map((y) => questions.filter((q) => q.source === 'pyq' && q.exam === mainExam.id && q.year === y && q.subject === s.id).length),
    chapters: s.chapters.map((c) => ({
      chapter: c,
      counts: years.map((y) => questions.filter((q) => q.source === 'pyq' && q.exam === mainExam.id && q.year === y && q.subject === s.id && q.chapter === c.id).length),
    })),
  }));
  return { years, grid, total: questions.filter((q) => q.source === 'pyq' && q.exam === mainExam.id).length };
}

export const ncertById = new Map(ncertBooks.map((b) => [b.id, b]));
/** A book's chapters that have questions, in order, with their questions. */
export function ncertChapters(book: string) {
  const m = new Map<number, { n: number; title: string; questions: Question[] }>();
  for (const q of questions) {
    if (q.ncert?.book !== book) continue;
    const c = m.get(q.ncert.chapter) ?? { n: q.ncert.chapter, title: q.ncert.title, questions: [] };
    c.questions.push(q);
    m.set(c.n, c);
  }
  return [...m.values()].sort((a, b) => a.n - b.n);
}

/** "NCERT 11 · Ch 4": the book and chapter an NCERT question is written on. */
export const ncertTag = (q: Question) => (q.ncert ? `NCERT ${ncertById.get(q.ncert.book)?.cls ?? ''} · Ch ${q.ncert.chapter}`.replace('  ', ' ') : '');

/** Exams that have PYQs in the bank, the main exam first. */
export const pyqExams = exams.filter((e) => questions.some((q) => q.source === 'pyq' && q.exam === e.id));

/** A set is a filter over the bank. Every list, player and custom test is driven by one. */
export type SetFilter = {
  /** Which exams' questions; PYQs are tagged with the exam they were asked in. */
  exam?: string[];
  /** Only the questions of this mock or set sectional, in its order. */
  test?: string;
  /** NCERT practice: a book id, and optionally chapter numbers within it. */
  ncert?: string;
  nch?: number[];
  subject?: string[];
  chapter?: string[];
  year?: number[];
  source?: string;
  format?: Format[];
  difficulty?: Difficulty[];
  search?: string;
};

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ');
export const haystack = new Map(
  questions.map((q) => [q.id, norm([q.text, ...(q.statements ?? []), ...(q.lists?.left.items ?? []), ...(q.lists?.right.items ?? []), ...q.options, q.explanation ?? '', q.topic ?? ''].join(' '))]),
);

export function matchesSearch(q: Question, search: string) {
  const words = norm(search).split(/\s+/).filter(Boolean);
  const h = haystack.get(q.id) ?? '';
  return words.every((w) => h.includes(w));
}

export function filterQuestions(f: SetFilter): Question[] {
  const inTest = f.test ? paperById.get(f.test)?.questions ?? [] : null;
  const pool = inTest ? inTest.map((id) => byId.get(id)).filter((q): q is Question => !!q) : questions;
  return pool.filter(
    (q) =>
      (!f.exam?.length || f.exam.includes(q.exam)) &&
      (!f.subject?.length || f.subject.includes(q.subject)) &&
      (!f.chapter?.length || f.chapter.includes(q.chapter)) &&
      (!f.year?.length || (q.year !== undefined && f.year.includes(q.year))) &&
      (!f.ncert || q.ncert?.book === f.ncert) &&
      (!f.nch?.length || (q.ncert !== undefined && f.nch.includes(q.ncert.chapter))) &&
      // 'mcq' is teachers' practice questions, 'ncert' those written chapter by chapter on NCERT.
      (!f.source || (f.source === 'mcq' ? q.source !== 'pyq' && !q.ncert : f.source === 'ncert' ? !!q.ncert : q.source === f.source)) &&
      (!f.format?.length || f.format.includes(formatOf(q))) &&
      (!f.difficulty?.length || (q.difficulty !== undefined && f.difficulty.includes(q.difficulty))) &&
      (!f.search || matchesSearch(q, f.search)),
  );
}

const LIST_KEYS = ['exam', 'subject', 'chapter', 'year', 'format', 'difficulty'] as const;

export function setToParams(f: SetFilter): URLSearchParams {
  const p = new URLSearchParams();
  if (f.test) p.set('test', f.test);
  if (f.ncert) p.set('ncert', f.ncert);
  if (f.nch?.length) p.set('nch', f.nch.join(','));
  if (f.source) p.set('source', f.source);
  if (f.search) p.set('search', f.search);
  for (const k of LIST_KEYS) {
    const v = f[k];
    if (v?.length) p.set(k, v.join(','));
  }
  return p;
}

export function paramsToSet(p: URLSearchParams): SetFilter {
  // Values that name nothing (an old or hand-edited link) are dropped rather than matching nothing.
  const list = <T,>(k: string, ok: (v: string) => boolean, map: (v: string) => T = (v) => v as T) => {
    const v = p.get(k)?.split(',').filter(ok).map(map);
    return v?.length ? v : undefined;
  };
  const subject = list<string>('subject', (v) => subjectById.has(v));
  const test = p.get('test');
  const source = p.get('source');
  const ncert = p.get('ncert');
  return {
    ncert: ncert && ncertById.has(ncert) ? ncert : undefined,
    nch: ncert ? list('nch', (v) => /^\d+$/.test(v), Number) : undefined,
    exam: list<string>('exam', (v) => examById.has(v)),
    test: test && paperById.has(test) ? test : undefined,
    source: source === 'pyq' || source === 'mcq' || source === 'ncert' ? source : undefined,
    search: p.get('search')?.trim() || undefined,
    subject,
    chapter: list<string>('chapter', (v) => subjects.some((x) => (!subject || subject.includes(x.id)) && x.chapters.some((c) => c.id === v))),
    year: list('year', (v) => /^\d{4}$/.test(v), Number),
    format: list<Format>('format', (v) => v in FORMAT_NAMES),
    difficulty: list<Difficulty>('difficulty', (v) => v === '1' || v === '2' || v === '3', (v) => Number(v) as Difficulty),
  };
}

export function setTitle(f: SetFilter): string {
  if (f.search) return `“${f.search}”`;
  if (f.test) return paperById.get(f.test)?.title ?? 'Test';
  if (f.ncert) {
    const book = ncertById.get(f.ncert);
    const ch = f.nch?.length === 1 ? ncertChapters(f.ncert).find((c) => c.n === f.nch![0]) : undefined;
    return ch ? ch.title : book ? `${book.title} (Class ${book.cls})` : 'NCERT';
  }
  if (f.chapter?.length === 1 && f.subject?.length === 1) return chapterName(f.subject[0], f.chapter[0]);
  if (f.subject?.length === 1 && !f.chapter?.length) return subjectById.get(f.subject[0])?.name ?? f.subject[0];
  if (f.year?.length === 1 && !f.subject?.length) return `${examById.get(f.exam?.[0] ?? mainExam.id)?.name ?? ''} ${f.year[0]} PYQs`.trim();
  return 'Question bank';
}

/** Deterministic pick from a string seed, so a day's challenge is the same for everyone. */
export function seededPick<T>(items: T[], n: number, seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

export const dailyIds = (date: string) => seededPick(questions, Math.min(10, questions.length), `daily-${date}`).map((q) => q.id);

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
    if (q.ncert && (!ncertById.has(q.ncert.book) || !(q.ncert.chapter > 0))) console.error(`${where}: unknown NCERT book or chapter`);
  }
  for (const p of rawPapers as Paper[]) for (const id of p.questions) if (!byId.has(id)) console.error(`Paper ${p.id}: unknown question ${id}`);
}
