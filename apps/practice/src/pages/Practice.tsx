import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { filterQuestions, papers, years } from '../content/bank';
import { exams, subjects } from '../content/taxonomy';
import { SampleNotice } from '../components/SampleNotice';
import { Icon } from '../components/Icon';
import { pct } from '../lib/format';
import { statusOf, useStore, type State } from '../lib/store';

type By = 'subject' | 'year' | 'exam';

function count(s: State, ids: { id: string }[]) {
  let done = 0;
  for (const q of ids) if (statusOf(s, q.id) !== 'new') done++;
  return { done, total: ids.length };
}

export function Practice() {
  const s = useStore();
  const [params, setParams] = useSearchParams();
  const by = (params.get('by') as By) || 'subject';

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Practice</h1>
          <p>A question you answer anywhere shows as attempted everywhere it appears.</p>
        </div>
        <div className="seg" role="tablist">
          {(['subject', 'year', 'exam'] as By[]).map((b) => (
            <button key={b} role="tab" aria-selected={by === b} className={by === b ? 'on' : ''} onClick={() => setParams(b === 'subject' ? {} : { by: b })}>
              By {b}
            </button>
          ))}
        </div>
      </div>
      <SampleNotice />
      {by === 'subject' && <BySubject s={s} />}
      {by === 'year' && <ByYear s={s} />}
      {by === 'exam' && <ByExam s={s} />}
    </div>
  );
}

function BySubject({ s }: { s: State }) {
  const rows = useMemo(
    () =>
      subjects.map((sub) => ({
        sub,
        all: count(s, filterQuestions({ subject: sub.id })),
        chapters: sub.chapters.map((c) => ({ c, ...count(s, filterQuestions({ subject: sub.id, chapter: c.id })) })),
      })),
    [s],
  );
  return (
    <div className="subject-grid">
      {rows.map(({ sub, all, chapters }) => (
        <div key={sub.id} className="card subject-card">
          <header>
            <Link to={`/practice/set?subject=${sub.id}`}><h3>{sub.name}</h3></Link>
            <span className="muted num" style={{ fontSize: 13 }}>{all.done} / {all.total}</span>
          </header>
          {chapters.map(({ c, done, total }) => (
            <Link key={c.id} to={`/practice/set?subject=${sub.id}&chapter=${c.id}`} className={`chap${total ? '' : ' none'}`}>
              <span>{c.name}</span>
              <span className="muted num" style={{ fontSize: 12.5 }}>{total ? `${done} / ${total}` : 'Coming soon'}</span>
              {total > 0 && <div className="bar"><i style={{ width: `${pct(done, total)}%` }} /></div>}
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
}

function ByYear({ s }: { s: State }) {
  if (!years.length)
    return (
      <div className="card empty">
        <h3>No previous year papers yet</h3>
        <p>PYQs appear here year by year once they are added to the bank, each with its own full-length test.</p>
      </div>
    );
  return (
    <div className="card list-rows">
      {years.map((y) => {
        const qs = filterQuestions({ year: y, source: 'pyq' });
        const c = count(s, qs);
        const paper = papers.find((p) => p.year === y);
        return (
          <div key={y} className="paper-row">
            <div>
              <h3>{y}</h3>
              <span className="muted num" style={{ fontSize: 13 }}>{c.done} of {c.total} attempted</span>
            </div>
            <Link className="btn btn-line btn-sm" to={`/practice/set?year=${y}&source=pyq`}>Questions</Link>
            {paper ? <Link className="btn btn-primary btn-sm" to={`/tests?paper=${paper.id}`}>Full test</Link> : <span />}
          </div>
        );
      })}
    </div>
  );
}

function ByExam({ s }: { s: State }) {
  return (
    <div className="card list-rows">
      {exams.map((e) => {
        const qs = filterQuestions({ exam: e.id });
        const c = count(s, qs);
        return (
          <Link key={e.id} to={`/practice/set?exam=${e.id}`} className="paper-row">
            <div>
              <h3>{e.name}</h3>
              <span className="muted num" style={{ fontSize: 13 }}>{c.total} questions · {c.done} attempted</span>
            </div>
            <span />
            <Icon name="chevronRight" />
          </Link>
        );
      })}
    </div>
  );
}
