import type { Prompt } from './types';

export type Kind = Prompt['kind'];

export const KIND_NAMES: Record<Kind, string> = {
  essay: 'Essay',
  report: 'Report writing',
  argument: 'Argument',
  precis: 'Précis',
  comprehension: 'Comprehension',
};

/** What an examiner looks for, per kind. Ticked by the writer after reading their own answer back. */
export const RUBRIC: Record<Kind, string[]> = {
  essay: [
    'The introduction states a clear position in two or three lines',
    'Each paragraph makes one point and opens with it',
    'At least three concrete examples, data points or cases',
    'Links to security, the forces or governance where it fits',
    'The opposing view is stated and answered',
    'The conclusion gives a way forward, not a summary',
    'Within the word limit',
  ],
  report: [
    'Heading, place, date and byline',
    'The first paragraph answers who, what, when and where',
    'Facts in the past tense, written in the third person',
    'Causes, response and what is still needed are covered',
    'No personal opinion except in a closing line, if asked for',
    'Within the word limit',
  ],
  argument: [
    'The side you are arguing is clear from the first line',
    'Three separate arguments, each with evidence',
    'The strongest counter-argument is stated and answered',
    'The conclusion follows from the arguments',
    'Within the word limit',
  ],
  precis: [
    'About one third of the original length',
    'Written in your own words, not lifted sentences',
    'Keeps the main idea and the author’s order of ideas',
    'Nothing added that the author did not say',
    'Has a short title',
  ],
  comprehension: [
    'Every part of every question is answered',
    'Answers are in your own words',
    'Complete sentences, no bullet points',
    'Nothing from outside the passage',
  ],
};

const STOP = new Set(('a an the and or but if of to in on at by for with from as is are was were be been being it its this that these those there their they them he she his her we our you your i me my not no so than then also can could would should will shall may might must do does did has have had which who whom whose what when where why how all any each more most other some such only own same too very just into over under about after before between through during against again further once here both few nor up down out off above below because while until upon per one two three'.split(' ')));

/** Plain counts that help a writer edit: nothing is scored by a machine. */
export function textStats(text: string) {
  const words = text.match(/[A-Za-zÀ-ɏ0-9’'-]+/g) ?? [];
  const sentences = text.split(/[.!?]+(?=\s|$)/).map((x) => x.trim()).filter((x) => x.split(/\s+/).length >= 2);
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim()).length;
  const lens = sentences.map((x) => x.split(/\s+/).length);
  const long = lens.filter((n) => n > 30).length;
  const freq = new Map<string, number>();
  for (const w of words) {
    const k = w.toLowerCase().replace(/[’']s$/, '');
    if (k.length < 4 || STOP.has(k) || /^\d+$/.test(k)) continue;
    freq.set(k, (freq.get(k) ?? 0) + 1);
  }
  const repeated = [...freq.entries()].filter(([, n]) => n >= Math.max(4, words.length / 80)).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return {
    words: words.length,
    sentences: sentences.length,
    paragraphs,
    avgSentence: lens.length ? Math.round(lens.reduce((a, b) => a + b, 0) / lens.length) : 0,
    long,
    repeated,
  };
}
