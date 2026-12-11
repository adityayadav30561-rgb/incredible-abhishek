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
      return raw ? JSON.parse(raw) : null;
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
    for (const t of Object.values(s.tests)) Object.assign(t, { conf: t.conf ?? {}, struck: t.struck ?? {}, spent: t.spent ?? {}, omr: t.omr ?? false });
    // Wrong answers from before go into the revision queue, due today.
    for (const [id, list] of Object.entries(s.attempts)) if (list[0] && !list[0].correct) s.review[id] = { box: 1, due: today() };
  }
  s.v = 2;
  return s;
}

let state: State = migrate(repo.load());
const listeners = new Set<() => void>();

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
    set({ ...state, tests: { ...state.tests, [id]: { ...t, ...patch } } });
  },

  submitTest(id: string) {
    const t = state.tests[id];
    if (!t || t.submittedAt) return;
    const entries = Object.entries(t.answers).filter(([qid]) => t.questionIds.includes(qid)).map(([qid, choice]) => ({ id: qid, choice, ms: t.spent[qid], conf: t.conf[qid] }));
    const bonus = earnsTestBonus(state, t) ? XP.test : 0;
    const { s, xp } = record(state, entries, 'test');
    set({ ...s, xp: s.xp + bonus, tests: { ...s.tests, [id]: { ...t, submittedAt: Date.now(), xp: xp + bonus } } });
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
