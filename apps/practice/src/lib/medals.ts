import { questions } from '../content/bank';
import { bestStreak, scoreTest, type State } from './store';

export type Metal = 'bronze' | 'silver' | 'gold';
export type MedalDef = { id: string; name: string; how: string; metal: Metal; glyph: string; goal: number; value: (s: State) => number };

const answered = (s: State) => Object.keys(s.attempts).length;
const tests = (s: State) => Object.values(s.tests).filter((t) => t.submittedAt);

export const MEDALS: MedalDef[] = [
  { id: 'first', name: 'First Round', how: 'Answer your first question.', metal: 'bronze', glyph: '1', goal: 1, value: answered },
  { id: 'hundred', name: 'Century', how: 'Answer 100 different questions.', metal: 'silver', glyph: '100', goal: 100, value: answered },
  { id: 'five-hundred', name: 'Five Hundred', how: 'Answer 500 different questions.', metal: 'gold', glyph: '500', goal: 500, value: answered },
  { id: 'streak-7', name: 'Week on Duty', how: 'Practise seven days in a row.', metal: 'silver', glyph: '7', goal: 7, value: (s) => bestStreak(s.days) },
  { id: 'streak-30', name: 'Month on Duty', how: 'Practise thirty days in a row.', metal: 'gold', glyph: '30', goal: 30, value: (s) => bestStreak(s.days) },
  { id: 'full-paper', name: 'Full Paper', how: 'Finish a full-length paper.', metal: 'silver', glyph: 'FP', goal: 1, value: (s) => tests(s).filter((t) => t.kind === 'full').length },
  {
    id: 'sharpshooter', name: 'Sharpshooter', how: 'Score 90% or more in a test of 20 or more questions.', metal: 'gold', glyph: '90', goal: 1,
    value: (s) => tests(s).filter((t) => t.questionIds.length >= 20 && scoreTest(t).score >= 0.9 * scoreTest(t).max).length,
  },
  {
    id: 'daily-7', name: 'Daily Drill', how: 'Complete seven daily challenges.', metal: 'silver', glyph: 'D7', goal: 7,
    value: (s) => Object.values(s.daily).filter((d) => d.done).length,
  },
  {
    id: 'revision-25', name: 'Second Look', how: 'Get 25 revision questions right.', metal: 'bronze', glyph: 'R', goal: 25,
    value: (s) => Object.values(s.attempts).reduce((n, list) => n + list.filter((a) => a.via === 'revision' && a.correct).length, 0),
  },
  {
    id: 'all-subjects', name: 'All-Rounder', how: 'Answer at least ten questions in every subject that has them.', metal: 'silver', glyph: 'AR', goal: 1,
    value: (s) => {
      const per = new Map<string, number>();
      for (const q of questions) if (s.attempts[q.id]) per.set(q.subject, (per.get(q.subject) ?? 0) + 1);
      const subs = new Set(questions.map((q) => q.subject));
      return [...subs].every((sub) => (per.get(sub) ?? 0) >= Math.min(10, questions.filter((q) => q.subject === sub).length)) && answered(s) > 0 ? 1 : 0;
    },
  },
  { id: 'scribe', name: 'Scribe', how: 'Finish five Paper 2 writing exercises.', metal: 'bronze', glyph: 'P2', goal: 5, value: (s) => Object.values(s.drafts).filter((d) => d.done).length },
  { id: 'gazetted', name: 'Gazetted', how: 'Reach the rank of Assistant Commandant.', metal: 'gold', glyph: 'AC', goal: 14000, value: (s) => s.xp },
];

export function medalStatus(s: State) {
  return MEDALS.map((m) => {
    const v = m.value(s);
    return { ...m, current: Math.min(v, m.goal), earned: v >= m.goal };
  });
}
