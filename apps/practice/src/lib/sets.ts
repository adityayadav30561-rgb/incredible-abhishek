import { byId, filterQuestions, paramsToSet, setTitle, setToParams, subjectById, type SetFilter } from '../content/bank';
import type { Question } from '../content/types';
import { dueReviews, statusOf, type State, type Via } from './store';

export type Status = 'new' | 'correct' | 'wrong' | 'saved' | 'noted';

export type ResolvedSet = {
  title: string;
  questions: Question[];
  /** Query string that identifies the set (without `q`). */
  query: string;
  back: { label: string; to: string };
  via: Via;
  filter: SetFilter;
  status?: Status[];
};

export function applyStatus(s: State, qs: Question[], status?: Status[]) {
  if (!status?.length) return qs;
  return qs.filter((q) =>
    status.some((st) =>
      st === 'saved' ? !!s.bookmarks[q.id] : st === 'noted' ? !!s.notes[q.id] : statusOf(s, q.id) === st,
    ),
  );
}

/** Turns the query string of a list or player page into its questions. */
export function resolveSet(params: URLSearchParams, s: State): ResolvedSet {
  const status = params.get('status')?.split(',').filter((v): v is Status => ['new', 'correct', 'wrong', 'saved', 'noted'].includes(v));
  const keep = new URLSearchParams(params);
  keep.delete('q');

  if (params.get('revision')) {
    const ids = params.get('ids')?.split(',') ?? dueReviews(s);
    return {
      title: 'Revision', questions: ids.map((id) => byId.get(id)).filter((q): q is Question => !!q),
      query: `revision=1&ids=${ids.join(',')}`, back: { label: 'Revision', to: '/revision' }, via: 'revision', filter: {},
    };
  }
  if (params.get('ids')) {
    const ids = params.get('ids')!.split(',');
    return {
      title: params.get('title') ?? 'Selected questions', questions: ids.map((id) => byId.get(id)).filter((q): q is Question => !!q),
      query: keep.toString(), back: { label: 'Back', to: /^\/(?!\/)/.test(params.get('back') ?? '') ? params.get('back')! : '/bank' }, via: 'practice', filter: {},
    };
  }

  const filter = paramsToSet(params);
  let qs = filterQuestions(filter);
  if (params.get('bookmarks')) qs = qs.filter((q) => s.bookmarks[q.id] || s.notes[q.id]);
  qs = applyStatus(s, qs, status);
  const listQ = setToParams(filter);
  if (status?.length) listQ.set('status', status.join(','));
  if (params.get('bookmarks')) listQ.set('bookmarks', '1');

  const one = filter.subject?.length === 1 ? subjectById.get(filter.subject[0]) : undefined;
  return {
    title: params.get('bookmarks') ? 'Bookmarks & notes' : setTitle(filter),
    questions: qs,
    query: listQ.toString(),
    back: params.get('bookmarks') ? { label: 'Bookmarks', to: '/bookmarks' } : { label: one ? one.short : 'Question bank', to: `/bank/list?${listQ.toString()}` },
    via: 'practice',
    filter,
    status,
  };
}
