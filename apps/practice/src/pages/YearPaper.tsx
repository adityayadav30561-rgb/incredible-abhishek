import { useMemo } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { archive } from '../content/bank';
import { paperInfo, sections, subjects } from '../content/taxonomy';
import type { Question } from '../content/types';
import { StackBar } from '../components/Charts';
import { Icon } from '../components/Icon';
import { SubjectIcon } from '../components/SubjectIcon';
import { pct, signed } from '../lib/format';
import { scoreTest, statusOf, useStore, type State } from '../lib/store';

function tally(s: State, qs: Question[]) {
  let c = 0, w = 0;
  for (const q of qs) {
    const x = statusOf(s, q.id);
    if (x === 'correct') c++;
    else if (x === 'wrong') w++;
  }
  return { c, w, done: c + w, total: qs.length };
}

/** One year's paper, two ways in: the whole paper as a timed test, or its questions subject by subject. */
export function YearPaper() {
  const { year: y = '' } = useParams();
  const s = useStore();
  const year = Number(y);
  const entry = archive.find((a) => a.year === year);

  const data = useMemo(() => {
    if (!entry) return null;
    const qs = entry.questions;
    const bySubject = subjects
      .map((sub) => {
        const mine = qs.filter((q) => q.subject === sub.id);
        return { sub, qs: mine, ...tally(s, mine), next: mine.find((q) => statusOf(s, q.id) === 'new') ?? mine[0] };
      })
      .filter((r) => r.total > 0);
    const best = Object.values(s.tests)
      .filter((t) => t.submittedAt && t.paperId === entry.paper?.id)
      .map(scoreTest)
      .reduce<ReturnType<typeof scoreTest> | null>((a, b) => (!a || b.score > a.score ? b : a), null);
    return { qs, bySubject, sum: tally(s, qs), best };
  }, [entry, s]);

  if (!entry || !data || !entry.questions.length) return <Navigate to="/bank?view=years" replace />;
  const { qs, bySubject, sum, best } = data;
  const info = paperInfo[year];
  const unofficial = qs.some((q) => q.key === 'unofficial');

  return (
    <div className="page">
      <div className="crumbs" style={{ marginBottom: 10 }}>
        <Link to="/bank">Question bank</Link><span>/</span><Link to="/bank?view=years">By year</Link><span>/</span><span>{year}</span>
      </div>
      <div className="page-head" style={{ marginBottom: 18 }}>
        <div>
          <h1>{entry.exam.name} {year}</h1>
          <p className="num">
            {entry.exam.paper!.label}, General Ability and Intelligence · {qs.length} questions{info ? ` · held on ${info.date}` : ''}
          </p>
        </div>
        <div className="row wrap">
          {info && <a className="btn btn-ghost" href={info.pdf} target="_blank" rel="noreferrer"><Icon name="download" size={16} />UPSC paper (PDF)</a>}
          {entry.paper && <Link className="btn btn-primary" to={`/tests?paper=${entry.paper.id}`}><Icon name="clock" size={16} />Take the full paper</Link>}
        </div>
      </div>

      {unofficial && (
        <div className="notice">
          <Icon name="info" size={18} />
          <span>
            <b>Answers worked out by Ace Defence.</b> UPSC has not published the official key for this paper yet. Questions whose answer is open to doubt are marked in the explanation.
          </span>
        </div>
      )}

      <div className="card stat-strip subj-strip">
        <div><b className="num">{sum.total}</b><span>Questions</span></div>
        <div><b className="num">{sum.done}</b><span>Answered</span></div>
        <div><b className="num">{sum.done ? `${pct(sum.c, sum.done)}%` : '–'}</b><span>Accuracy</span></div>
        <div><b className="num">{best ? signed(best.score) : '–'}</b><span>{best ? `Best of ${best.max}` : 'Best score'}</span></div>
      </div>

      <div className="card year-ways">
        <Link to={entry.paper ? `/tests?paper=${entry.paper.id}` : '/tests'} className="way">
          <Icon name="clock" size={22} />
          <div><h3>Complete paper</h3><p>All {qs.length} questions in the printed order, {entry.paper?.durationMin ?? 120} minutes, with negative marking, as in the exam hall.</p></div>
          <Icon name="arrowRight" size={18} />
        </Link>
        <Link to={`/play?year=${year}&source=pyq&exam=capf-ac&q=${qs[0].id}`} className="way">
          <Icon name="play" size={22} />
          <div><h3>Practise in order</h3><p>Question 1 to {qs.length}, untimed, with the answer and explanation after each.</p></div>
          <Icon name="arrowRight" size={18} />
        </Link>
      </div>

      <section className="section year-subjects">
        <div className="sec-head"><h2>Subject-wise</h2></div>
        <div className="stack" style={{ gap: 22 }}>
          {sections.map((sec) => {
            const rows = bySubject.filter((r) => r.sub.section === sec.id);
            if (!rows.length) return null;
            const n = rows.reduce((a, r) => a + r.total, 0);
            return (
              <div key={sec.id}>
                <div className="sec-label"><h2>{sec.name}</h2><span className="mono num">{n} {n === 1 ? 'question' : 'questions'}</span></div>
                <div className="card topics">
                  {rows.map(({ sub, total, done, c, w, next }) => (
                    <div key={sub.id} className="topic">
                      <span className="t-n t-code" title={sub.code}><SubjectIcon id={sub.id} size={20} /></span>
                      <div className="t-main">
                        <Link to={`/play?subject=${sub.id}&year=${year}&source=pyq&exam=capf-ac&q=${next.id}`}><h3>{sub.name}</h3></Link>
                        <div className="chips"><span className="tag num">{total} {total === 1 ? 'question' : 'questions'}</span><span className="tag fmt num">{done} answered</span></div>
                      </div>
                      <div className="t-bar"><StackBar correct={c} wrong={w} total={total} /></div>
                      <span className="t-pct num" title="Accuracy">{done ? `${pct(c, done)}%` : '–'}</span>
                      <div className="t-act">
                        <Link className="icon-btn plain" to={`/bank/list?subject=${sub.id}&year=${year}&source=pyq&exam=capf-ac`} title="See the questions" aria-label={`See the ${sub.name} questions from ${year}`}><Icon name="list" size={17} /></Link>
                        <Link className="btn btn-line btn-sm" to={`/tests?tab=custom&subject=${sub.id}&year=${year}&source=pyq&exam=capf-ac`}>Test</Link>
                        <Link className="btn btn-primary btn-sm" to={`/play?subject=${sub.id}&year=${year}&source=pyq&exam=capf-ac&q=${next.id}`}>{done ? (done < total ? 'Continue' : 'Again') : 'Practise'}</Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
