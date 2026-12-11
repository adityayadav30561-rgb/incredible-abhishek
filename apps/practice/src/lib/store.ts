import { useSyncExternalStore } from 'react';
import { byId, dailyIds } from '../content/bank';
import type { Marking } from '../content/types';

/*
 * All of a student's progress, keyed by question id so a question answered anywhere
 * (chapter set, year paper, sectional test, daily challenge) shows as attempted everywhere.
 *
 * It lives in localStorage for now. When accounts arrive, `repo` gets a server-backed
 * version and this state is uploaded on sign-up, so nothing done before signing up is lost.
 */

export type Confidence = 'sure' | 'likely' | 'guess';
export type Via = 'practice' | 'test' | 'daily' | 'revision';
export type Attempt = { choice: number; correct: boolean; at: number; ms?: number; conf?: Confidence; via: Via };

export type TestSession = {
  id: string;
  kind: 'full' | 'sectional' | 'custom' | 'retake';
  title: string;
  paperId?: string;
  questionIds: string[];
  /** 0 for an untimed test. */
  durationSec: number;
  marking: Marking;
  startedAt: number;
  answers: Record<string, number>;
  conf: Record<string, Confidence>;
  review: Record<string, true>;
  struck: Record<string, number[]>;
  /** Milliseconds spent on each question. */
  spent: Record<string, number>;
  current: number;
  omr: boolean;
  submittedAt?: number;
  /** XP the submission earned, test bonus included. */
  xp?: number;
};

export type Draft = { id: string; promptId: string; title?: string; text: string; startedAt: number; savedAt: number; seconds: number; checks: string[]; done?: boolean; rewarded?: boolean };
export type Review = { box: number; due: string };
export type Profile = { name: string; state: string; target: number; examDate: string; theme: 'light' | 'dark' };

export type State = {
  v: 2;
  profile: Profile;
  attempts: Record<string, Attempt[]>;
  bookmarks: Record<string, number>;
  notes: Record<string, string>;
  tests: Record<string, TestSession>;
  review: Record<string, Review>;
  daily: Record<string, { answers: Record<string, number>; done?: boolean }>;
  drafts: Record<string, Draft>;
  xp: number;
  /** Questions answered per day, YYYY-MM-DD. */
  days: Record<string, number>;
};

/**
 * XP is earned once per question, on its first attempt, so repeating a set cannot farm it.
 * The bonuses have rules of their own, below, for the same reason.
 */
export const XP = { correct: 10, wrong: 2, test: 25, daily: 30, revision: 3, essay: 20 };
/** A test bonus needs at least this many questions, half of them answered. */
export const TEST_BONUS_MIN = 10;
/** An essay bonus needs at least this many words, once per answer. */
export const ESSAY_BONUS_WORDS = 100;
export const wordCount = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

/**
 * Whether submitting a test earns the test bonus: enough questions, half of them answered, and
 * either a set paper taken for the first time or mostly questions never answered before.
 * Without this, submitting the same short test over and over would farm XP.
 */
export function earnsTestBonus(s: State, t: TestSession): boolean {
  const answered = Object.keys(t.answers).filter((id) => t.questionIds.includes(id));
  if (t.questionIds.length < TEST_BONUS_MIN || answered.length * 2 < t.questionIds.length) return false;
  if (t.kind === 'retake') return false;
  if (t.paperId) return !Object.values(s.tests).some((x) => x.id !== t.id && x.submittedAt && x.paperId === t.paperId && x.xp);
  const fresh = answered.filter((id) => !s.attempts[id]?.length).length;
  return fresh * 2 >= answered.length;
}
/** Spaced repetition: days until the next review, by Leitner box. Past box 5 a question is mastered. */
export const BOX_DAYS = [0, 1, 3, 7, 14, 30];

interface ProgressRepo {
  load(): unknown;
  save(s: State): void;
}
const KEY = 'ia-practice';
const repo: ProgressRepo = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        // Unreadable: keep a copy aside before a fresh start overwrites it, so it can be recovered.
        localStorage.setItem(`${KEY}-unreadable-${Date.now()}`, raw);
        return null;
      }
    } catch {
      return null;
    }
  },
  save(s) {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* storage full or blocked: progress stays for this visit */
    }
  },
};

/** When a timed test's time runs out, or null for an untimed one. */
export const deadline = (t: Pick<TestSession, 'durationSec' | 'startedAt'>) => (t.durationSec ? t.startedAt + t.durationSec * 1000 : null);

export const DEFAULT_EXAM_DATE = '2027-07-04';
const empty = (): State => ({
  v: 2,
  profile: { name: '', state: '', target: 30, examDate: DEFAULT_EXAM_DATE, theme: 'light' },
  attempts: {}, bookmarks: {}, notes: {}, tests: {}, review: {}, daily: {}, drafts: {}, xp: 0, days: {},
});

/** Brings saved progress from any earlier version up to date. */
export function migrate(raw: unknown): State {
  const base = empty();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown> & { v?: number };
  const s = { ...base, ...r, profile: { ...base.profile, ...((r.profile as object) ?? {}) } } as State;
  if (!r.v || r.v === 1) {
    // v1 kept days as a list of dates and tests without confidence, timings or strikes.
    const days = Array.isArray(r.days) ? (r.days as string[]) : [];
    s.days = Object.fromEntries(days.map((d) => [d, 1]));
    for (const t of Object.values(isObj(s.tests) ? s.tests : {})) if (isObj(t)) Object.assign(t, { conf: t.conf ?? {}, struck: t.struck ?? {}, spent: t.spent ?? {}, omr: t.omr ?? false });
    // Wrong answers from before go into the revision queue, due today.
    if (!isObj(s.review)) s.review = {};
    for (const [id, list] of Object.entries(isObj(s.attempts) ? s.attempts : {})) if (Array.isArray(list) && list[0] && !list[0].correct) s.review[id] = { box: 1, due: today() };
  }
  s.v = 2;
  return sanitize(s);
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x: unknown, d = 0) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
function pick<T>(o: unknown, keep: (k: string, v: unknown) => T | undefined): Record<string, T> {
  const out: Record<string, T> = {};
  if (isObj(o)) for (const [k, v] of Object.entries(o)) { const x = keep(k, v); if (x !== undefined) out[k] = x; }
  return out;
}

/**
 * Repairs anything malformed (a damaged backup, an edited file, an old bug) so one bad value
 * cannot break a page. Tests keep only questions still in the bank; attempts, bookmarks and
 * the revision queue keep every id, so a question that comes back finds its history.
 */
function sanitize(s: State): State {
  const p: Record<string, unknown> = isObj(s.profile) ? s.profile : {};
  const base = empty().profile;
  const profile: Profile = {
    name: typeof p.name === 'string' ? p.name.slice(0, 40) : '',
    state: typeof p.state === 'string' ? p.state : '',
    target: num(p.target, base.target) > 0 ? num(p.target, base.target) : base.target,
    examDate: typeof p.examDate === 'string' && DAY.test(p.examDate) ? p.examDate : base.examDate,
    theme: p.theme === 'dark' ? 'dark' : 'light',
  };
  const attempts = pick<Attempt[]>(s.attempts, (_, v) => {
    if (!Array.isArray(v)) return undefined;
    const list = v.filter((a): a is Attempt => isObj(a) && typeof a.choice === 'number' && typeof a.correct === 'boolean').map((a) => ({ ...a, at: num(a.at) }));
    return list.length ? list : undefined;
  });
  const tests = pick<TestSession>(s.tests, (k, v) => {
    if (!isObj(v) || !Array.isArray(v.questionIds) || !isObj(v.marking)) return undefined;
    const questionIds = (v.questionIds as unknown[]).filter((id): id is string => typeof id === 'string' && byId.has(id));
    if (!questionIds.length) return undefined;
    const keepIds = <T,>(o: unknown, ok: (x: unknown) => x is T) => pick<T>(o, (id, x) => (questionIds.includes(id) && ok(x) ? x : undefined));
    const t = v as unknown as TestSession;
    return {
      ...t,
      id: k,
      kind: (['full', 'sectional', 'custom', 'retake'] as const).includes(t.kind) ? t.kind : 'custom',
      title: typeof t.title === 'string' ? t.title : 'Test',
      questionIds,
      durationSec: Math.max(0, num(t.durationSec)),
      marking: { correct: num(t.marking.correct, 2), wrong: num(t.marking.wrong, 0) },
      startedAt: num(t.startedAt, Date.now()),
      answers: keepIds(t.answers, (x): x is number => typeof x === 'number'),
      conf: keepIds(t.conf, (x): x is Confidence => x === 'sure' || x === 'likely' || x === 'guess'),
      review: keepIds(t.review, (x): x is true => x === true),
      struck: keepIds(t.struck, (x): x is number[] => Array.isArray(x) && x.every((n) => typeof n === 'number')),
      spent: keepIds(t.spent, (x): x is number => typeof x === 'number'),
      current: Math.min(Math.max(0, num(t.current)), questionIds.length - 1),
      omr: !!t.omr,
      submittedAt: t.submittedAt === undefined ? undefined : num(t.submittedAt, Date.now()),
      xp: t.xp === undefined ? undefined : num(t.xp),
    };
  });
  return {
    ...s,
    profile,
    attempts,
    tests,
    bookmarks: pick(s.bookmarks, (_, v) => (typeof v === 'number' ? v : undefined)),
    notes: pick(s.notes, (_, v) => (typeof v === 'string' && v.trim() ? v : undefined)),
    review: pick<Review>(s.review, (_, v) => (isObj(v) && typeof v.box === 'number' && typeof v.due === 'string' && DAY.test(v.due) ? { box: v.box, due: v.due } : undefined)),
    daily: pick(s.daily, (k, v) => (DAY.test(k) && isObj(v) && isObj(v.answers) ? { answers: pick(v.answers, (_, c) => (typeof c === 'number' ? c : undefined)), done: !!v.done } : undefined)),
    drafts: pick<Draft>(s.drafts, (k, v) => (isObj(v) && typeof v.text === 'string' ? { ...(v as unknown as Draft), id: k, checks: Array.isArray(v.checks) ? (v.checks as string[]) : [], seconds: num(v.seconds), startedAt: num(v.startedAt, Date.now()), savedAt: num(v.savedAt, Date.now()) } : undefined)),
    xp: Math.max(0, Math.round(num(s.xp))),
    days: pick(s.days, (k, v) => (DAY.test(k) && typeof v === 'number' && v > 0 ? v : undefined)),
  };
}

let state: State = migrate(repo.load());
const listeners = new Set<() => void>();

// With the app open in two tabs, each would otherwise save its own copy over the other's work.
// Take the other tab's saves as they happen, so both stay the same.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue) return;
    try {
      state = migrate(JSON.parse(e.newValue));
      listeners.forEach((l) => l());
    } catch {
      /* a half-written value; the next save brings it right */
    }
  });
}

function set(next: State) {
  state = next;
  repo.save(state);
  listeners.forEach((l) => l());
}

export function useStore(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => state,
  );
}
export const getState = () => state;

export function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const today = () => dateKey();
export function addDays(key: string, n: number) {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d + n));
}

type Entry = { id: string; choice: number; ms?: number; conf?: Confidence };

/** Records answers, updates the revision queue, and returns the XP earned. */
function record(s: State, entries: Entry[], via: Via): { s: State; xp: number } {
  const attempts = { ...s.attempts };
  const review = { ...s.review };
  let xp = 0;
  const at = Date.now();
  const t = today();
  for (const { id, choice, ms, conf } of entries) {
    const q = byId.get(id);
    if (!q) continue;
    const correct = choice === q.answer;
    const prev = attempts[id] ?? [];
    if (prev.length === 0) xp += correct ? XP.correct : XP.wrong;
    attempts[id] = [{ choice, correct, at, ms, conf, via }, ...prev];

    const r = review[id];
    if (!correct) review[id] = { box: 1, due: addDays(t, BOX_DAYS[1]) };
    else if (r && r.due <= t) {
      if (via === 'revision') xp += XP.revision;
      const box = r.box + 1;
      if (box >= BOX_DAYS.length) delete review[id];
      else review[id] = { box, due: addDays(t, BOX_DAYS[box]) };
    }
  }
  const days = entries.length ? { ...s.days, [t]: (s.days[t] ?? 0) + entries.length } : s.days;
  return { s: { ...s, attempts, review, xp: s.xp + xp, days }, xp };
}

export const actions = {
  answer(id: string, choice: number, extra: { ms?: number; conf?: Confidence; via?: Via } = {}) {
    const { s, xp } = record(state, [{ id, choice, ms: extra.ms, conf: extra.conf }], extra.via ?? 'practice');
    set(s);
    return xp;
  },

  answerDaily(date: string, id: string, choice: number, ms?: number) {
    // Only today's set can be played; another date's set is for review.
    if (date !== today() || !dailyIds(date).includes(id)) return 0;
    const day = state.daily[date] ?? { answers: {} };
    if (day.answers[id] !== undefined) return 0;
    const { s, xp } = record(state, [{ id, choice, ms }], 'daily');
    const answers = { ...day.answers, [id]: choice };
    const done = dailyIds(date).every((q) => answers[q] !== undefined);
    const bonus = done && !day.done ? XP.daily : 0;
    set({ ...s, xp: s.xp + bonus, daily: { ...s.daily, [date]: { answers, done } } });
    return xp + bonus;
  },

  toggleBookmark(id: string) {
    const bookmarks = { ...state.bookmarks };
    if (bookmarks[id]) delete bookmarks[id];
    else bookmarks[id] = Date.now();
    set({ ...state, bookmarks });
  },

  setNote(id: string, text: string) {
    const notes = { ...state.notes };
    if (text.trim()) notes[id] = text;
    else delete notes[id];
    set({ ...state, notes });
  },

  setProfile(p: Partial<Profile>) {
    set({ ...state, profile: { ...state.profile, ...p } });
  },

  startTest(t: Pick<TestSession, 'kind' | 'title' | 'questionIds' | 'durationSec' | 'marking'> & { paperId?: string; omr?: boolean }): string {
    const id = `t${Date.now().toString(36)}`;
    const session: TestSession = { ...t, omr: t.omr ?? false, id, startedAt: Date.now(), answers: {}, conf: {}, review: {}, struck: {}, spent: {}, current: 0 };
    set({ ...state, tests: { ...state.tests, [id]: session } });
    return id;
  },

  updateTest(id: string, patch: Partial<Pick<TestSession, 'answers' | 'conf' | 'review' | 'struck' | 'spent' | 'current' | 'omr'>>) {
    const t = state.tests[id];
    if (!t || t.submittedAt) return;
    // Once time is up the sheet is closed, whatever the screen still shows.
    if (deadline(t) !== null && Date.now() > deadline(t)! + 1000 && (patch.answers || patch.struck || patch.conf)) return;
    set({ ...state, tests: { ...state.tests, [id]: { ...t, ...patch } } });
  },

  /** Submits a test; one whose time ran out is dated at its deadline. */
  submitTest(id: string) {
    const t = state.tests[id];
    if (!t || t.submittedAt) return;
    const end = deadline(t);
    const at = end !== null && Date.now() > end ? end : Date.now();
    const entries = Object.entries(t.answers).filter(([qid]) => t.questionIds.includes(qid)).map(([qid, choice]) => ({ id: qid, choice, ms: t.spent[qid], conf: t.conf[qid] }));
    const bonus = earnsTestBonus(state, t) ? XP.test : 0;
    const { s, xp } = record(state, entries, 'test');
    set({ ...s, xp: s.xp + bonus, tests: { ...s.tests, [id]: { ...t, submittedAt: at, xp: xp + bonus } } });
    return xp + bonus;
  },

  discardTest(id: string) {
    const tests = { ...state.tests };
    delete tests[id];
    set({ ...state, tests });
  },

  /** Saves an answer. Finishing one of at least ESSAY_BONUS_WORDS words earns the bonus, once. */
  saveDraft(d: Draft): number {
    const prev = state.drafts[d.id];
    const rewarded = !!(prev?.rewarded || d.rewarded);
    const earn = !!d.done && !prev?.done && !rewarded && wordCount(d.text) >= ESSAY_BONUS_WORDS;
    set({ ...state, xp: state.xp + (earn ? XP.essay : 0), drafts: { ...state.drafts, [d.id]: { ...d, rewarded: rewarded || earn } } });
    return earn ? XP.essay : 0;
  },

  deleteDraft(id: string) {
    const drafts = { ...state.drafts };
    delete drafts[id];
    set({ ...state, drafts });
  },

  exportData(): string {
    return JSON.stringify({ app: 'incredible-abhishek-practice', exportedAt: new Date().toISOString(), state }, null, 1);
  },

  importData(text: string): boolean {
    try {
      const parsed = JSON.parse(text);
      if (parsed?.app !== 'incredible-abhishek-practice' || !parsed.state) return false;
      set(migrate(parsed.state));
      return true;
    } catch {
      return false;
    }
  },

  reset() {
    set(empty());
  },
};

// A timed test left open past its time (tab closed, phone locked) is handed in when the app
// opens, as the hall would, so it does not sit in Unfinished tests with the clock past zero.
for (const t of Object.values(state.tests)) {
  const end = deadline(t);
  if (!t.submittedAt && end !== null && Date.now() > end) actions.submitTest(t.id);
}

// ---------- Derived values ----------

export const lastAttempt = (s: State, id: string): Attempt | undefined => s.attempts[id]?.[0];

export type QStatus = 'new' | 'correct' | 'wrong';
export const statusOf = (s: State, id: string): QStatus => {
  const a = lastAttempt(s, id);
  return !a ? 'new' : a.correct ? 'correct' : 'wrong';
};

export function streak(days: Record<string, number>): number {
  let n = 0;
  let d = today();
  if (!days[d]) d = addDays(d, -1);
  while (days[d]) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function bestStreak(days: Record<string, number>): number {
  const keys = Object.keys(days).filter((k) => days[k]).sort();
  let best = 0, run = 0, prev = '';
  for (const k of keys) {
    run = prev && addDays(prev, 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return best;
}

export const dueReviews = (s: State) => Object.entries(s.review).filter(([id, r]) => r.due <= today() && byId.has(id)).map(([id]) => id);

export function daysUntil(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  const target = new Date(y, m - 1, d).getTime();
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((target - start) / 86400000);
}

export type TestScore = { score: number; max: number; correct: number; wrong: number; skipped: number; timeSec: number; lost: number };
export function scoreTest(t: TestSession): TestScore {
  let correct = 0, wrong = 0;
  for (const id of t.questionIds) {
    const a = t.answers[id];
    if (a === undefined) continue;
    if (byId.get(id)?.answer === a) correct++;
    else wrong++;
  }
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const end = t.submittedAt ?? Date.now();
  const timeSec = Math.round((end - t.startedAt) / 1000);
  return {
    score: r2(correct * t.marking.correct + wrong * t.marking.wrong),
    max: t.questionIds.length * t.marking.correct,
    correct, wrong, skipped: t.questionIds.length - correct - wrong,
    timeSec: t.durationSec ? Math.min(timeSec, t.durationSec) : timeSec,
    lost: r2(wrong * Math.abs(t.marking.wrong)),
  };
}
