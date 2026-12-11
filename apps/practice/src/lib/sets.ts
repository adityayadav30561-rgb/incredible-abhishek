import { byId, filterQuestions, paramsToSet, setTitle, setToParams, subjectById, examById } from '../content/bank';
import type { Question } from '../content/types';
import type { State } from './store';

export type ResolvedSet = {
  title: string;
  questions: Question[];
  /** Query string that identifies this set, without the leading '?'. */
  query: string;
  crumbs: { label: string; to?: string }[];
};

/** Turns the query string of a list or player page into its list of questions. */
export function resolveSet(params: URLSearchParams, s: State): ResolvedSet {
  if (params.get('bookmarks')) {
    const ids = Object.entries(s.bookmarks).sort((a, b) => b[1] - a[1]).map(([id]) => id);
    return {
      title: 'Bookmarks',
      questions: ids.map((id) => byId.get(id)).filter((q): q is Question => !!q),
      query: 'bookmarks=1',
      crumbs: [{ label: 'Bookmarks', to: '/bookmarks' }],
    };
  }
  const f = paramsToSet(params);
  const crumbs: ResolvedSet['crumbs'] = [{ label: 'Practice', to: '/practice' }];
  if (f.subject) {
    crumbs.push({ label: subjectById.get(f.subject)?.short ?? f.subject, to: f.chapter ? `/practice/set?subject=${f.subject}` : undefined });
    if (f.chapter) crumbs.push({ label: setTitle(f) });
  } else if (f.year) {
    crumbs.push({ label: 'By year', to: '/practice?by=year' }, { label: String(f.year) });
  } else if (f.exam) {
    crumbs.push({ label: 'By exam', to: '/practice?by=exam' }, { label: examById.get(f.exam)?.name ?? f.exam });
  }
  return { title: setTitle(f), questions: filterQuestions(f), query: setToParams(f).toString(), crumbs };
}
