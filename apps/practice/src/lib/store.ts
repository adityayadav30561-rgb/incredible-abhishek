import { useSyncExternalStore } from 'react';
import { byId } from '../content/bank';
import type { Marking } from '../content/types';

/*
 * All of a student's progress, keyed by question id so a question answered anywhere
 * (chapter set, year paper, sectional test) shows as attempted everywhere it appears.
 *
 * For now it lives in localStorage. When accounts arrive, `repo` gets a server-backed
 * version and this state is uploaded on sign-up, so nothing done before signing up is lost.
 */

export type Attempt = { choice: number; correct: boolean; at: number; via: 'practice' | 'test' };

export type TestSession = {
  id: string;
  kind: 'full' | 'sectional';
  title: string;
  paperId?: string;
  questionIds: string[];
  /** 0 for an untimed test. */
  durationSec: number;
  marking: Marking;
  startedAt: number;
  answers: Record<string, number>;
  review: Record<string, true>;
  current: number;
  submittedAt?: number;
};

export type Profile = { name: string; state: string };

export type State = {
  v: 1;
  profile: Profile;
  attempts: Record<string, Attempt[]>;
  bookmarks: Record<string, number>;
  tests: Record<string, TestSession>;
  xp: number;
  days: string[];
};

/** XP is earned once per question, on its first attempt, so repeating a set cannot farm it. */
export const XP = { correct: 10, wrong: 2, test: 25 };

interface ProgressRepo {
  load(): State | null;
  save(s: State): void;
}

const KEY = 'ia-practice';
const localRepo: ProgressRepo = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as State) : null;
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
const repo: ProgressRepo = localRepo;

const empty: State = { v: 1, profile: { name: '', state: '' }, attempts: {}, bookmarks: {}, tests: {}, xp: 0, days: [] };

let state: State = { ...empty, ...(repo.load() ?? {}) };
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
      return () => listeners.delete(l);
    },
    () => state,
  );
}
export const getState = () => state;

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const withDay = (days: string[]) => (days.includes(today()) ? days : [...days, today()]);

/** Records answers and returns the XP they earned. */
function addAttempts(s: State, entries: { id: string; choice: number }[], via: Attempt['via']): { s: State; xp: number } {
  const attempts = { ...s.attempts };
  let xp = 0;
  const at = Date.now();
  for (const { id, choice } of entries) {
    const q = byId.get(id);
    if (!q) continue;
    const correct = choice === q.answer;
    const prev = attempts[id] ?? [];
    if (prev.length === 0) xp += correct ? XP.correct : XP.wrong;
    attempts[id] = [{ choice, correct, at, via }, ...prev];
  }
  return { s: { ...s, attempts, xp: s.xp + xp, days: entries.length ? withDay(s.days) : s.days }, xp };
}

export const actions = {
  answer(id: string, choice: number) {
    const { s, xp } = addAttempts(state, [{ id, choice }], 'practice');
    set(s);
    return xp;
  },

  toggleBookmark(id: string) {
    const bookmarks = { ...state.bookmarks };
    if (bookmarks[id]) delete bookmarks[id];
    else bookmarks[id] = Date.now();
    set({ ...state, bookmarks });
  },

  setProfile(profile: Profile) {
    set({ ...state, profile });
  },

  startTest(t: Omit<TestSession, 'id' | 'startedAt' | 'answers' | 'review' | 'current'>): string {
    const id = `t${Date.now().toString(36)}`;
    set({ ...state, tests: { ...state.tests, [id]: { ...t, id, startedAt: Date.now(), answers: {}, review: {}, current: 0 } } });
    return id;
  },

  updateTest(id: string, patch: Partial<Pick<TestSession, 'answers' | 'review' | 'current'>>) {
    const t = state.tests[id];
    if (!t || t.submittedAt) return;
    set({ ...state, tests: { ...state.tests, [id]: { ...t, ...patch } } });
  },

  submitTest(id: string) {
    const t = state.tests[id];
    if (!t || t.submittedAt) return;
    const entries = Object.entries(t.answers).map(([qid, choice]) => ({ id: qid, choice }));
    const { s } = addAttempts(state, entries, 'test');
    set({ ...s, xp: s.xp + XP.test, tests: { ...s.tests, [id]: { ...t, submittedAt: Date.now() } } });
  },

  discardTest(id: string) {
    const tests = { ...state.tests };
    delete tests[id];
    set({ ...state, tests });
  },

  reset() {
    set(empty);
  },
};

/** Latest attempt at a question, if any. */
export const lastAttempt = (s: State, id: string): Attempt | undefined => s.attempts[id]?.[0];

export type QStatus = 'new' | 'correct' | 'wrong';
export const statusOf = (s: State, id: string): QStatus => {
  const a = lastAttempt(s, id);
  return !a ? 'new' : a.correct ? 'correct' : 'wrong';
};

export function streak(days: string[]): number {
  const set = new Set(days);
  let n = 0;
  const d = new Date();
  // Today not done yet still counts yesterday's run.
  if (!set.has(today())) d.setDate(d.getDate() - 1);
  for (;;) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!set.has(k)) return n;
    n++;
    d.setDate(d.getDate() - 1);
  }
}

export type TestScore = { score: number; max: number; correct: number; wrong: number; skipped: number; timeSec: number };
export function scoreTest(t: TestSession): TestScore {
  let correct = 0, wrong = 0;
  for (const id of t.questionIds) {
    const a = t.answers[id];
    if (a === undefined) continue;
    if (byId.get(id)?.answer === a) correct++;
    else wrong++;
  }
  const score = correct * t.marking.correct + wrong * t.marking.wrong;
  const end = t.submittedAt ?? Date.now();
  const timeSec = Math.round((end - t.startedAt) / 1000);
  return {
    score: Math.round(score * 100) / 100,
    max: t.questionIds.length * t.marking.correct,
    correct, wrong, skipped: t.questionIds.length - correct - wrong,
    timeSec: t.durationSec ? Math.min(timeSec, t.durationSec) : timeSec,
  };
}
