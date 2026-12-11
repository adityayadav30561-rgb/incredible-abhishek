import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { chapterName, subjectById } from '../content/bank';
import { Icon } from '../components/Icon';
import { day } from '../lib/format';
import { resolveSet } from '../lib/sets';
import { actions, lastAttempt, statusOf, useStore } from '../lib/store';

export const KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function Player() {
  const s = useStore();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const set = useMemo(() => resolveSet(params, s), [params, s]);
  const qid = params.get('q');
  const index = Math.max(0, set.questions.findIndex((q) => q.id === qid));
  const q = set.questions[index];

  // What happened on this visit to the question: the choice made and XP earned.
  const [fresh, setFresh] = useState<{ choice: number; xp: number } | null>(null);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    setFresh(null);
    setRetrying(false);
  }, [qid]);

  const prior = q ? lastAttempt(s, q.id) : undefined;
  const shownChoice = fresh?.choice ?? (!retrying && prior ? prior.choice : null);
  const revealed = shownChoice !== null;

  const go = (i: number) => {
    const target = set.questions[i];
    if (target) navigate(`/practice/play?${set.query}&q=${target.id}`, { replace: true });
  };

  const choose = (i: number) => {
    if (!q || revealed) return;
    const xp = actions.answer(q.id, i);
    setFresh({ choice: i, xp });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      const k = e.key.toUpperCase();
      const n = KEYS.indexOf(k) >= 0 ? KEYS.indexOf(k) : Number(k) - 1;
      if (q && n >= 0 && n < q.options.length) choose(n);
      else if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!q)
    return (
      <div className="page card empty">
        <h3>Question not found</h3>
        <p>It may have been moved or removed from this set.</p>
        <Link className="btn btn-primary" to="/practice">Back to practice</Link>
      </div>
    );

  const correct = shownChoice === q.answer;
  const listUrl = params.get('bookmarks') ? '/bookmarks' : `/practice/set?${set.query}`;

  return (
    <div className="player">
      <div className="crumbs">
        {set.crumbs.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <span>/</span>}
            {c.to ? <Link to={c.to}>{c.label}</Link> : <Link to={listUrl}>{c.label}</Link>}
          </Fragment>
        ))}
      </div>

      <div className="card q-card">
        <div className="q-meta">
          <span className="num">
            Question {index + 1} of {set.questions.length} · {subjectById.get(q.subject)?.short} · {chapterName(q.subject, q.chapter)}
            {q.source === 'pyq' && q.year ? ` · PYQ ${q.year}` : ''}
          </span>
          <button
            className={`icon-btn${s.bookmarks[q.id] ? ' on' : ''}`}
            aria-label={s.bookmarks[q.id] ? 'Remove bookmark' : 'Bookmark'}
            onClick={() => actions.toggleBookmark(q.id)}
          >
            <Icon name="bookmark" size={18} filled={!!s.bookmarks[q.id]} />
          </button>
        </div>

        {prior && !fresh && !retrying && (
          <div className="prior">
            <span>
              Attempted {day(prior.at)}{prior.via === 'test' ? ' in a test' : ''} · {prior.correct ? 'answered correctly' : 'answered wrong'}
              {s.attempts[q.id].length > 1 && ` · ${s.attempts[q.id].length} attempts`}
            </span>
            <button className="btn btn-line btn-sm" onClick={() => setRetrying(true)}>Try again</button>
          </div>
        )}

        <p className="q-text">{q.text}</p>

        <div className="opts">
          {q.options.map((o, i) => {
            let cls = 'opt';
            if (revealed && i === q.answer) cls += ' right';
            else if (revealed && i === shownChoice) cls += ' wrong';
            return (
              <button key={i} className={cls} disabled={revealed} onClick={() => choose(i)}>
                <span className="key">{KEYS[i]}</span>
                <span>{o}</span>
                {revealed && i === q.answer && <Icon name="check" size={18} />}
              </button>
            );
          })}
        </div>

        {fresh && (
          <div className={`result-line ${correct ? 'ok' : 'no'}`}>
            <Icon name={correct ? 'check' : 'x'} />
            {correct ? 'Correct' : `Not quite. The answer is ${KEYS[q.answer]}.`}
            {fresh.xp > 0 && <span className="xp-gain num">+{fresh.xp} XP</span>}
          </div>
        )}

        {revealed && q.explanation && (
          <div className="explain">
            <b>Explanation</b>
            {q.explanation}
          </div>
        )}
      </div>

      <div className="player-nav">
        <button className="btn btn-line" disabled={index === 0} onClick={() => go(index - 1)}>
          <Icon name="chevronLeft" size={18} /> Previous
        </button>
        {set.questions.length <= 40 && (
          <div className="dots" aria-hidden="true">
            {set.questions.map((x, i) => (
              <i key={x.id} className={`${statusOf(s, x.id)}${i === index ? ' here' : ''}`} />
            ))}
          </div>
        )}
        {index < set.questions.length - 1 ? (
          <button className={`btn ${revealed ? 'btn-primary' : 'btn-line'}`} onClick={() => go(index + 1)}>
            {revealed ? 'Next' : 'Skip'} <Icon name="chevronRight" size={18} />
          </button>
        ) : (
          <Link className="btn btn-primary" to={listUrl}>Finish</Link>
        )}
      </div>
    </div>
  );
}
