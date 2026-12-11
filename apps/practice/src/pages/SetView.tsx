import { Fragment, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { chapterName, subjectById } from '../content/bank';
import { Icon } from '../components/Icon';
import { pct } from '../lib/format';
import { resolveSet } from '../lib/sets';
import { actions, statusOf, useStore } from '../lib/store';

type Filter = 'all' | 'new' | 'wrong' | 'saved';
const FILTERS: [Filter, string][] = [['all', 'All'], ['new', 'Not attempted'], ['wrong', 'Wrong'], ['saved', 'Bookmarked']];

export function SetView({ bookmarks = false }: { bookmarks?: boolean }) {
  const s = useStore();
  const [params] = useSearchParams();
  const [filter, setFilter] = useState<Filter>('all');
  const set = useMemo(() => resolveSet(bookmarks ? new URLSearchParams('bookmarks=1') : params, s), [params, s, bookmarks]);

  const counts = useMemo(() => {
    let done = 0, correct = 0;
    for (const q of set.questions) {
      const st = statusOf(s, q.id);
      if (st !== 'new') done++;
      if (st === 'correct') correct++;
    }
    return { done, correct };
  }, [set, s]);

  const shown = set.questions
    .map((q, i) => ({ q, n: i + 1, st: statusOf(s, q.id) }))
    .filter(({ q, st }) =>
      filter === 'all' ? true : filter === 'new' ? st === 'new' : filter === 'wrong' ? st === 'wrong' : !!s.bookmarks[q.id],
    );

  const firstNew = set.questions.find((q) => statusOf(s, q.id) === 'new') ?? set.questions[0];
  const play = (id: string) => `/practice/play?${set.query}&q=${id}`;
  const subject = params.get('subject');

  return (
    <div className="page">
      {!bookmarks && (
        <div className="crumbs">
          {set.crumbs.map((c, i) => (
            <Fragment key={i}>
              {i > 0 && <span>/</span>}
              {c.to ? <Link to={c.to}>{c.label}</Link> : <span>{c.label}</span>}
            </Fragment>
          ))}
        </div>
      )}
      <div className="set-head">
        <div>
          <h1>{set.title}</h1>
          <p className="muted num" style={{ margin: '6px 0 0' }}>
            {set.questions.length} questions · {counts.done} attempted
            {counts.done > 0 && ` · ${pct(counts.correct, counts.done)}% correct`}
          </p>
        </div>
        {set.questions.length > 0 && (
          <div className="row wrap-row">
            {subject && !bookmarks && (
              <Link className="btn btn-line" to={`/tests?subject=${subject}${params.get('chapter') ? `&chapter=${params.get('chapter')}` : ''}#sectional`}>
                Test on this
              </Link>
            )}
            <Link className="btn btn-primary" to={play(firstNew.id)}>
              {counts.done === 0 ? 'Start' : counts.done < set.questions.length ? 'Continue' : 'Revise'} <Icon name="arrowRight" size={16} />
            </Link>
          </div>
        )}
      </div>

      {set.questions.length === 0 ? (
        <div className="card empty">
          {bookmarks ? (
            <>
              <h3>No bookmarks yet</h3>
              <p>Bookmark a question while practising and it is kept here for revision.</p>
              <Link className="btn btn-primary" to="/practice">Go to practice</Link>
            </>
          ) : (
            <>
              <h3>No questions here yet</h3>
              <p>Questions for this set are being added.</p>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="toolbar">
            <div className="seg">
              {FILTERS.filter(([f]) => !(bookmarks && f === 'saved')).map(([f, label]) => (
                <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{label}</button>
              ))}
            </div>
          </div>
          <div className="card list-rows">
            {shown.length === 0 && <div className="empty">Nothing matches this filter.</div>}
            {shown.map(({ q, n, st }) => (
              <div key={q.id} className="q-row">
                <span className="qn num">{n}.</span>
                <Link to={play(q.id)}>
                  <p>{q.text}</p>
                  <div className="meta">
                    {subjectById.get(q.subject)?.short} · {chapterName(q.subject, q.chapter)}
                    {q.source === 'pyq' && q.year ? ` · PYQ ${q.year}` : ''}
                  </div>
                </Link>
                <div className="end">
                  <button
                    className={`icon-btn${s.bookmarks[q.id] ? ' on' : ''}`}
                    aria-label={s.bookmarks[q.id] ? 'Remove bookmark' : 'Bookmark'}
                    onClick={() => actions.toggleBookmark(q.id)}
                    style={{ width: 32, height: 32 }}
                  >
                    <Icon name="bookmark" size={16} filled={!!s.bookmarks[q.id]} />
                  </button>
                  <span className={`mark ${st}`} title={st === 'new' ? 'Not attempted' : st === 'correct' ? 'Answered correctly' : 'Answered wrong'}>
                    {st === 'correct' && <Icon name="check" size={14} />}
                    {st === 'wrong' && <Icon name="x" size={14} />}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export const Bookmarks = () => <SetView bookmarks />;
