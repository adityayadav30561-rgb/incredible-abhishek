import { useMemo } from 'react';
import { Link } from 'react-router';
import { Empty } from '../components/Empty';
import { chapterName, dailyIds, questions, subjectById } from '../content/bank';
import { subjects } from '../content/taxonomy';
import { Calendar, CalendarScale, Ring, StackBar } from '../components/Charts';
import { Icon } from '../components/Icon';
import { SubjectIcon } from '../components/SubjectIcon';
import { Insignia } from '../components/Insignia';
import { SampleNotice } from '../components/SampleNotice';
import { fmt, rankProgress } from '../lib/ranks';
import { day, pct, signed } from '../lib/format';
import { bestStreak, daysUntil, dueReviews, scoreTest, statusOf, streak, today, useStore } from '../lib/store';

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Late watch' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export function Dashboard() {
  const s = useStore();
  const { cur, next, pct: toNext } = rankProgress(s.xp);
  const t = today();
  const done = s.days[t] ?? 0;
  const left = daysUntil(s.profile.examDate);
  const due = dueReviews(s).length;
  const daily = s.daily[t];
  const dIds = dailyIds(t);
  const dDone = dIds.filter((id) => daily?.answers[id] !== undefined).length;

  const st = useMemo(() => {
    let attempted = 0, correct = 0;
    const bySub = new Map<string, { total: number; c: number; w: number }>();
    const byChap = new Map<string, { sub: string; chap: string; c: number; n: number }>();
    for (const q of questions) {
      const x = statusOf(s, q.id);
      const r = bySub.get(q.subject) ?? { total: 0, c: 0, w: 0 };
      r.total++;
      if (x !== 'new') {
        attempted++;
        const k = `${q.subject}/${q.chapter}`;
        const ch = byChap.get(k) ?? { sub: q.subject, chap: q.chapter, c: 0, n: 0 };
        ch.n++;
        if (x === 'correct') ch.c++;
        byChap.set(k, ch);
      }
      if (x === 'correct') { correct++; r.c++; }
      if (x === 'wrong') r.w++;
      bySub.set(q.subject, r);
    }
    const weak = [...byChap.values()].filter((c) => c.n >= 2).sort((a, b) => a.c / a.n - b.c / b.n).slice(0, 4);
    const tests = Object.values(s.tests).filter((x) => x.submittedAt).sort((a, b) => b.submittedAt! - a.submittedAt!);
    const open = Object.values(s.tests).filter((x) => !x.submittedAt);
    const nextQ = questions.find((q) => statusOf(s, q.id) === 'new');
    return { attempted, correct, bySub, weak, tests, open, nextQ };
  }, [s]);

  const first = s.profile.name.split(' ')[0];
  const continueTo = st.nextQ ? `/play?subject=${st.nextQ.subject}&chapter=${st.nextQ.chapter}&q=${st.nextQ.id}` : '/bank';

  return (
    <div className="page">
      <SampleNotice />

      <section className="brief topo">
        <div className="brief-top">
          <div>
            <span className="b-label">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            <h1 style={{ marginTop: 8 }}>{greeting()}{first ? `, ${first}` : ''}</h1>
            <p>{done >= s.profile.target ? `Target met for today: ${done} questions. Anything more is extra credit.` : `${s.profile.target - done} questions to today's target.`}</p>
          </div>
          {left >= 0 && (
            <div className="countdown">
              <div>
                <span>Days to</span>
                <b>CAPF AC {s.profile.examDate.slice(0, 4)}</b>
                <span>{new Date(s.profile.examDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </div>
              <span className="stencil" aria-label={`${left} days`}>{left}</span>
            </div>
          )}
        </div>
        <div className="brief-grid">
          <Link to="/ranks" className="b-rank" style={{ display: 'flex' }}>
            <Insignia rank={cur.id} size={56} />
            <div className="grow">
              <span className="b-label">Rank</span>
              <h2>{cur.name}</h2>
              <div className="bar"><i style={{ width: `${toNext * 100}%` }} /></div>
              <p className="mono">{fmt(s.xp)} XP{next ? ` · ${fmt(next.xp - s.xp)} more for ${next.name}` : ' · The summit'}</p>
            </div>
          </Link>
          <div className="b-target">
            <Ring value={done / s.profile.target} size={84}>
              <div><b>{done}</b><br /><span>of {s.profile.target}</span></div>
            </Ring>
            <div>
              <span className="b-label">Today</span>
              <p style={{ marginTop: 6, color: 'rgba(255,255,255,.75)', fontSize: 14 }}>Questions answered against your daily target.</p>
              <Link to="/settings" className="mono" style={{ color: 'var(--brass-300)', display: 'inline-block', marginTop: 6 }}>Change target</Link>
            </div>
          </div>
          <div>
            <span className="b-label">Streak</span>
            <div className="b-big"><span className="stencil">{streak(s.days)}</span><small>{streak(s.days) === 1 ? 'day' : 'days'}</small></div>
            <p style={{ color: 'rgba(255,255,255,.6)', marginTop: 4, fontSize: 13 }}>Best {bestStreak(s.days)}. Answer one question a day to keep it going.</p>
          </div>
        </div>
      </section>

      <div className="missions">
        <Link to={continueTo} className="card mission hot topo">
          <div className="m-top"><span className="m-ico"><Icon name="play" /></span></div>
          <div>
            <h3>{st.attempted ? 'Continue practising' : 'Start practising'}</h3>
            <p style={{ marginTop: 6 }}>{st.nextQ ? `${subjectById.get(st.nextQ.subject)?.short} · ${chapterName(st.nextQ.subject, st.nextQ.chapter)}` : 'Every question attempted. Revise from the bank.'}</p>
          </div>
          <div className="m-foot"><span className="tag num">{st.attempted} of {questions.length} done</span><Icon name="arrowRight" size={18} /></div>
        </Link>
        <Link to="/daily" className="card mission">
          <div className="m-top"><span className="m-ico"><Icon name="calendar" /></span>{daily?.done && <span className="bub correct"><Icon name="check" size={13} /></span>}</div>
          <div>
            <h3>Daily challenge</h3>
            <p style={{ marginTop: 6 }}>{daily?.done ? 'Done for today. A new set arrives at midnight.' : `Ten questions, the same for everyone today.`}</p>
          </div>
          <div className="m-foot"><span className="tag num">{dDone} of {dIds.length} answered</span><Icon name="arrowRight" size={18} /></div>
        </Link>
        <Link to="/revision" className="card mission">
          <div className="m-top"><span className="m-ico"><Icon name="repeat" /></span></div>
          <div>
            <h3>Revision</h3>
            <p style={{ marginTop: 6 }}>{due ? 'Questions you got wrong, back at the right interval.' : 'Nothing due. Wrong answers come back here on schedule.'}</p>
          </div>
          <div className="m-foot"><span className={`tag num${due ? ' due' : ''}`}>{due} due today</span><Icon name="arrowRight" size={18} /></div>
        </Link>
      </div>

      {st.open.length > 0 && (
        <section className="section">
          <div className="sec-head"><h2>Unfinished tests</h2></div>
          <div className="card">
            {st.open.map((x) => (
              <div key={x.id} className="list-row">
                <div>
                  <h4>{x.title}</h4>
                  <div className="chips"><span className="tag fmt">Started {day(x.startedAt)}</span><span className="tag num">{Object.keys(x.answers).length} of {x.questionIds.length} answered</span></div>
                </div>
                <Link className="btn btn-primary btn-sm" to={`/tests/run/${x.id}`}>Resume</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="dash-cols section">
        <section>
          <div className="sec-head">
            <h2>Subject mastery</h2>
            <div className="legend"><span><i className="c" />Right</span><span><i className="w" />Wrong</span><span><i className="n" />Not yet</span></div>
          </div>
          <div className="card">
            {subjects.map((sub) => {
              const r = st.bySub.get(sub.id) ?? { total: 0, c: 0, w: 0 };
              const att = r.c + r.w;
              return (
                <Link key={sub.id} to={`/bank/s/${sub.id}`} className="mastery-row">
                  <span className="code-box" title={sub.code}><SubjectIcon id={sub.id} size={18} /></span>
                  <div>
                    <b>{sub.name}</b>
                    <StackBar correct={r.c} wrong={r.w} total={Math.max(1, r.total)} />
                  </div>
                  <span className="pct num">{att ? `${pct(r.c, att)}%` : '–'}<small>{r.total ? `${att}/${r.total}` : 'No Qs yet'}</small></span>
                </Link>
              );
            })}
          </div>
        </section>
        <div className="stack" style={{ gap: 16 }}>
          <section>
            <div className="sec-head"><h2>Activity</h2><CalendarScale /></div>
            <div className="card">
              <div className="pad"><Calendar days={s.days} /></div>
              <div className="kv">
                <div><b className="num">{st.attempted}</b><span>Answered</span></div>
                <div><b className="num">{st.attempted ? `${pct(st.correct, st.attempted)}%` : '–'}</b><span>Accuracy</span></div>
                <div><b className="num">{st.tests.length}</b><span>Tests</span></div>
              </div>
            </div>
          </section>
          <section>
            <div className="sec-head"><h2>Weakest chapters</h2><Link to="/analytics">Analytics</Link></div>
            <div className="card">
              {st.weak.length === 0 && <Empty compact art="chart" title="No weak chapters yet">Answer a few questions per chapter to see where to focus.</Empty>}
              {st.weak.map((w) => (
                <Link key={`${w.sub}/${w.chap}`} to={`/bank/list?subject=${w.sub}&chapter=${w.chap}`} className="weak" style={{ display: 'grid' }}>
                  <span>{chapterName(w.sub, w.chap)}</span>
                  <div className="chips"><span className="tag">{subjectById.get(w.sub)?.short}</span><span className="tag fmt num">{w.c} of {w.n} right</span></div>
                  <b className="num">{pct(w.c, w.n)}%</b>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>

      {st.tests.length > 0 && (
        <section className="section">
          <div className="sec-head"><h2>Recent tests</h2><Link to="/tests?tab=history">All tests</Link></div>
          <div className="card">
            {st.tests.slice(0, 4).map((x) => {
              const sc = scoreTest(x);
              return (
                <Link key={x.id} to={`/tests/result/${x.id}`} className="list-row">
                  <div>
                    <h4>{x.title}</h4>
                    <div className="chips">
                      <span className="tag fmt">{day(x.submittedAt!)}</span>
                      <span className="tag ok num">{sc.correct} right</span>
                      {sc.wrong > 0 && <span className="tag miss num">{sc.wrong} wrong</span>}
                      {sc.skipped > 0 && <span className="tag num">{sc.skipped} blank</span>}
                    </div>
                  </div>
                  <span className="stencil" style={{ fontSize: 28 }}>{signed(sc.score)}<span className="muted" style={{ fontSize: 16 }}> / {sc.max}</span></span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
