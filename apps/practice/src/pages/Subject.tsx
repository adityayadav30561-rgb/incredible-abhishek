import { useMemo } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { SubjectIcon } from '../components/SubjectIcon';
import { filterQuestions, subjectById } from '../content/bank';
import { sections } from '../content/taxonomy';
import type { Question } from '../content/types';
import { StackBar } from '../components/Charts';
import { Icon } from '../components/Icon';
import { SampleNotice } from '../components/SampleNotice';
import { ViewSwitch } from '../components/ViewSwitch';
import { pct } from '../lib/format';
import { statusOf, useStore, type State } from '../lib/store';

function tally(s: State, qs: Question[]) {
  let c = 0, w = 0;
  for (const q of qs) {
    const x = statusOf(s, q.id);
    if (x === 'correct') c++;
    else if (x === 'wrong') w++;
  }
  return { c, w, done: c + w, total: qs.length, pyq: qs.filter((q) => q.source === 'pyq').length };
}

/** One subject: its topics, how many questions each has, and how far the student has got. */
export function Subject() {
  const { id = '' } = useParams();
  const s = useStore();
  const sub = subjectById.get(id);

  const data = useMemo(() => {
    if (!sub) return null;
    const all = filterQuestions({ subject: [sub.id] });
    const topics = sub.chapters.map((ch) => {
      const qs = all.filter((q) => q.chapter === ch.id);
      return { ch, qs, ...tally(s, qs), next: qs.find((q) => statusOf(s, q.id) === 'new') ?? qs[0] };
    });
    const years = [...new Set(all.filter((q) => q.source === 'pyq' && q.year).map((q) => q.year!))].sort((a, b) => b - a);
    return { all, topics, years, sum: tally(s, all), next: all.find((q) => statusOf(s, q.id) === 'new') ?? all[0] };
  }, [sub, s]);

  if (!sub || !data) return <Navigate to="/bank" replace />;
  const { all, topics, years, sum, next } = data;
  const section = sections.find((x) => x.id === sub.section);
  const loaded = topics.filter((t) => t.total).length;

  return (
    <div className="page">
      <div className="crumbs" style={{ marginBottom: 10 }}>
        <Link to="/bank">Question bank</Link><span>/</span><span>{section?.name}</span>
      </div>
      <div className="page-head" style={{ marginBottom: 18 }}>
        <div className="subject-head">
          <span className="subject-badge" title={sub.code}><SubjectIcon id={sub.id} size={30} stroke={1.6} /></span>
          <div>
          <h1>{sub.name}</h1>
          <p className="num">{all.length ? `${all.length} questions across ${loaded} of ${sub.chapters.length} topics.` : `${sub.chapters.length} topics. Questions are being added.`}</p>
          </div>
        </div>
        {all.length > 0 && (
          <div className="row wrap">
            <Link className="btn btn-line" to={`/tests?tab=custom&subject=${sub.id}`}><Icon name="clock" size={16} />Make a test</Link>
            <Link className="btn btn-primary" to={`/play?subject=${sub.id}&q=${next.id}`}><Icon name="play" size={16} />Practise {sub.short}</Link>
          </div>
        )}
      </div>
      <SampleNotice />
      {all.length > 0 && <ViewSwitch subject={sub.id} view="topics" />}

      <div className="card stat-strip subj-strip">
        <div><b className="num">{sum.total}</b><span>Questions</span></div>
        <div><b className="num">{sum.pyq}</b><span>PYQs</span></div>
        <div><b className="num">{sum.done}</b><span>Answered</span></div>
        <div><b className="num">{sum.done ? `${pct(sum.c, sum.done)}%` : '–'}</b><span>Accuracy</span></div>
      </div>

      <section className="section">
        <div className="sec-head">
          <h2>Topics</h2>
        </div>
        <div className="card topics">
          {topics.map(({ ch, total, done, c, w, pyq, next: q }, i) => (
            <div key={ch.id} className={`topic${total ? '' : ' none'}`}>
              <span className="t-n stencil num">{String(i + 1).padStart(2, '0')}</span>
              <div className="t-main">
                {total ? <Link to={`/play?subject=${sub.id}&chapter=${ch.id}&q=${q.id}`}><h3>{ch.name}</h3></Link> : <h3>{ch.name}</h3>}
                <div className="chips">
                  {total ? <>
                    <span className="tag num">{total} {total === 1 ? 'question' : 'questions'}</span>
                    {pyq > 0 && <Link className="tag pyq num" to={`/bank/s/${sub.id}/pyqs?topic=${ch.id}`} title="PYQs year by year">{pyq} {pyq === 1 ? 'PYQ' : 'PYQs'}<Icon name="chevronRight" size={11} /></Link>}
                    <span className="tag fmt num">{done} answered</span>
                  </> : <span className="tag fmt">Coming soon</span>}
                </div>
              </div>
              {total > 0 && (
                <>
                  <div className="t-bar"><StackBar correct={c} wrong={w} total={total} /></div>
                  <span className="t-pct num" title="Accuracy">{done ? `${pct(c, done)}%` : '–'}</span>
                  <div className="t-act">
                    {pyq > 0
                      ? <Link className="icon-btn plain" to={`/bank/s/${sub.id}/pyqs?topic=${ch.id}`} title="PYQs year by year" aria-label={`${ch.name} PYQs, year by year`}><Icon name="calendar" size={17} /></Link>
                      : <span className="icon-btn plain" aria-hidden="true" style={{ visibility: 'hidden' }} />}
                    <Link className="icon-btn plain" to={`/bank/list?subject=${sub.id}&chapter=${ch.id}`} title="See the questions" aria-label={`See the ${ch.name} questions`}><Icon name="list" size={17} /></Link>
                    <Link className="btn btn-line btn-sm" to={`/tests?tab=custom&subject=${sub.id}&chapter=${ch.id}`}>Test</Link>
                    <Link className="btn btn-primary btn-sm" to={`/play?subject=${sub.id}&chapter=${ch.id}&q=${q.id}`}>{done ? (done < total ? 'Continue' : 'Again') : 'Practise'}</Link>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      {years.length > 0 && (
        <section className="section">
          <div className="sec-head"><h2>PYQs by year</h2><Link to={`/bank/s/${sub.id}/pyqs`}>All {sum.pyq} in order</Link></div>
          <div className="year-chips">
            {years.map((y) => {
              const n = all.filter((q) => q.source === 'pyq' && q.year === y).length;
              return (
                <Link key={y} className="card year-chip" to={`/bank/list?subject=${sub.id}&year=${y}&source=pyq`}>
                  <span className="stencil num">{y}</span><span className="mono num">{n} Qs</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
