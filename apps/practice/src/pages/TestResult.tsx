import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { byId, chapterName, subjectById } from '../content/bank';
import { Icon } from '../components/Icon';
import { duration, pct } from '../lib/format';
import { actions, scoreTest, useStore, XP } from '../lib/store';
import { KEYS } from './Player';

type Filter = 'all' | 'wrong' | 'skipped';

export function TestResult() {
  const { id = '' } = useParams();
  const s = useStore();
  const t = s.tests[id];
  const [filter, setFilter] = useState<Filter>('all');

  const bySubject = useMemo(() => {
    const m = new Map<string, { total: number; correct: number; wrong: number }>();
    if (!t) return m;
    for (const qid of t.questionIds) {
      const q = byId.get(qid);
      if (!q) continue;
      const r = m.get(q.subject) ?? { total: 0, correct: 0, wrong: 0 };
      r.total++;
      const a = t.answers[qid];
      if (a !== undefined) a === q.answer ? r.correct++ : r.wrong++;
      m.set(q.subject, r);
    }
    return m;
  }, [t]);

  if (!t) return <Navigate to="/tests" replace />;
  if (!t.submittedAt) return <Navigate to={`/tests/run/${t.id}`} replace />;
  const sc = scoreTest(t);
  const attempted = sc.correct + sc.wrong;

  const rows = t.questionIds
    .map((qid, n) => ({ q: byId.get(qid), n: n + 1, a: t.answers[qid] }))
    .filter((r) => r.q)
    .filter(({ q, a }) => (filter === 'all' ? true : filter === 'skipped' ? a === undefined : a !== undefined && a !== q!.answer));

  return (
    <div className="page">
      <div className="crumbs"><Link to="/tests">Tests</Link><span>/</span><span>Result</span></div>
      <div className="page-head">
        <div>
          <h1>{t.title}</h1>
          <p className="num">{t.durationSec ? 'Timed' : 'Untimed'} · finished in {duration(sc.timeSec)} · +{XP.test} XP for finishing</p>
        </div>
        <Link className="btn btn-line" to="/tests">Back to tests</Link>
      </div>

      <div className="score-top">
        <div className="card pad score-big">
          <span>Score</span>
          <div className="num"><b>{sc.score}</b> <span>/ {sc.max}</span></div>
          <p>{attempted ? `${pct(sc.correct, attempted)}% of attempted questions right.` : 'No questions answered.'} Negative marking applied.</p>
        </div>
        <div className="score-stats">
          <div className="stat"><b className="num" style={{ color: 'var(--green)' }}>{sc.correct}</b><span>Correct</span></div>
          <div className="stat"><b className="num" style={{ color: 'var(--red)' }}>{sc.wrong}</b><span>Wrong</span></div>
          <div className="stat"><b className="num">{sc.skipped}</b><span>Skipped</span></div>
          <div className="stat"><b className="num">{Math.round((sc.wrong * Math.abs(t.marking.wrong)) * 100) / 100}</b><span>Marks lost to negatives</span></div>
        </div>
      </div>

      <section className="section">
        <h2>By subject</h2>
        <div className="card">
          {[...bySubject.entries()].map(([sid, r]) => (
            <div key={sid} className="subj-row">
              <b style={{ fontWeight: 600 }}>{subjectById.get(sid)?.name}</b>
              <div className="bar"><i style={{ width: `${pct(r.correct, r.total)}%`, background: 'var(--green)' }} /></div>
              <span className="num">{r.correct} / {r.total}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="toolbar">
          <h2>Review answers</h2>
          <div className="seg">
            {(['all', 'wrong', 'skipped'] as Filter[]).map((f) => (
              <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f[0].toUpperCase() + f.slice(1)}</button>
            ))}
          </div>
        </div>
        <div className="stack">
          {rows.length === 0 && <div className="card empty">Nothing to show here.</div>}
          {rows.map(({ q, n, a }) => {
            const qq = q!;
            return (
              <div key={qq.id} className="card q-card">
                <div className="q-meta">
                  <span className="num">Q{n} · {subjectById.get(qq.subject)?.short} · {chapterName(qq.subject, qq.chapter)}</span>
                  <button className={`icon-btn${s.bookmarks[qq.id] ? ' on' : ''}`} aria-label="Bookmark" onClick={() => actions.toggleBookmark(qq.id)}>
                    <Icon name="bookmark" size={18} filled={!!s.bookmarks[qq.id]} />
                  </button>
                </div>
                <p className="q-text" style={{ fontSize: 16.5 }}>{qq.text}</p>
                <div className="opts">
                  {qq.options.map((o, k) => (
                    <div key={k} className={`opt${k === qq.answer ? ' right' : k === a ? ' wrong' : ''}`}>
                      <span className="key">{KEYS[k]}</span>
                      <span>{o}</span>
                      <span className="muted" style={{ fontSize: 12.5 }}>{k === a ? 'Your answer' : ''}</span>
                    </div>
                  ))}
                </div>
                {a === undefined && <div className="result-line" style={{ color: 'var(--ink-3)' }}>Not answered</div>}
                {qq.explanation && <div className="explain"><b>Explanation</b>{qq.explanation}</div>}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
