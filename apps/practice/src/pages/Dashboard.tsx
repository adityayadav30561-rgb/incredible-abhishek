import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { papers, questions } from '../content/bank';
import { subjects } from '../content/taxonomy';
import { Icon } from '../components/Icon';
import { Insignia } from '../components/Insignia';
import { ProfileDialog } from '../components/ProfileDialog';
import { SampleNotice } from '../components/SampleNotice';
import { fmt, rankProgress } from '../lib/ranks';
import { day, pct } from '../lib/format';
import { scoreTest, statusOf, streak, useStore } from '../lib/store';

export function Dashboard() {
  const s = useStore();
  const [editing, setEditing] = useState(false);
  const { cur, next, pct: toNext } = rankProgress(s.xp);

  const stats = useMemo(() => {
    let attempted = 0, correct = 0;
    const bySubject = new Map<string, { total: number; done: number; correct: number }>();
    for (const q of questions) {
      const st = statusOf(s, q.id);
      const row = bySubject.get(q.subject) ?? { total: 0, done: 0, correct: 0 };
      row.total++;
      if (st !== 'new') { attempted++; row.done++; }
      if (st === 'correct') { correct++; row.correct++; }
      bySubject.set(q.subject, row);
    }
    const tests = Object.values(s.tests);
    const done = tests.filter((t) => t.submittedAt).sort((a, b) => b.submittedAt! - a.submittedAt!);
    const open = tests.filter((t) => !t.submittedAt);
    const nextQ = questions.find((q) => statusOf(s, q.id) === 'new');
    return { attempted, correct, bySubject, done, open, nextQ };
  }, [s]);

  const first = s.profile.name.split(' ')[0];
  const continueTo = stats.nextQ
    ? `/practice/play?subject=${stats.nextQ.subject}&chapter=${stats.nextQ.chapter}&q=${stats.nextQ.id}`
    : '/practice';

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{first ? `Welcome back, ${first}` : 'Your dashboard'}</h1>
          <p>{s.profile.state ? `${s.profile.state} · ` : ''}Progress is saved on this device until accounts launch.</p>
        </div>
        <button className="btn btn-line btn-sm" onClick={() => setEditing(true)}>
          <Icon name="user" size={16} /> {s.profile.name ? 'Edit profile' : 'Set up profile'}
        </button>
      </div>

      <SampleNotice />

      <div className="dash-top">
        <Link to="/ranks" className="card pad rank-card">
          <Insignia rank={cur.id} size={64} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="label">Current rank</div>
            <h2>{cur.name}</h2>
            <div className="bar yellow"><i style={{ width: `${toNext * 100}%` }} /></div>
            <div className="next num">
              {fmt(s.xp)} XP{next ? ` · ${fmt(next.xp - s.xp)} more for ${next.name}` : ' · Highest rank reached'}
            </div>
          </div>
        </Link>
        <div className="stats">
          <div className="stat"><b className="num">{stats.attempted}<small className="muted" style={{ fontSize: 15 }}> / {questions.length}</small></b><span>Questions attempted</span></div>
          <div className="stat"><b className="num">{stats.attempted ? `${pct(stats.correct, stats.attempted)}%` : '–'}</b><span>Accuracy</span></div>
          <div className="stat"><b className="num">{streak(s.days)}</b><span>Day streak</span></div>
          <div className="stat"><b className="num">{stats.done.length}</b><span>Tests taken</span></div>
        </div>
      </div>

      <section className="section">
        <h2>Start</h2>
        <div className="starts">
          <Link to={continueTo} className="card start">
            <span className="ico"><Icon name="play" /></span>
            <h3>{stats.attempted ? 'Continue practising' : 'Start practising'}</h3>
            <p>{stats.nextQ ? 'Picks up at your next unattempted question.' : 'Every question done. Revise from Practice.'}</p>
          </Link>
          <Link to="/tests#sectional" className="card start">
            <span className="ico"><Icon name="layers" /></span>
            <h3>Sectional test</h3>
            <p>One subject or chapter, timed or untimed.</p>
          </Link>
          <Link to="/tests" className="card start">
            <span className="ico"><Icon name="clock" /></span>
            <h3>Full-length test</h3>
            <p>{papers.length ? `${papers.length} ${papers.length === 1 ? 'paper' : 'papers'} with exam marking.` : 'Papers appear here as they are added.'}</p>
          </Link>
        </div>
      </section>

      {stats.open.length > 0 && (
        <section className="section">
          <h2>Unfinished tests</h2>
          <div className="card list-rows">
            {stats.open.map((t) => (
              <div key={t.id} className="paper-row">
                <div>
                  <h3>{t.title}</h3>
                  <span className="muted" style={{ fontSize: 13 }}>Started {day(t.startedAt)} · {Object.keys(t.answers).length} of {t.questionIds.length} answered</span>
                </div>
                <span />
                <Link className="btn btn-primary btn-sm" to={`/tests/run/${t.id}`}>Resume</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <h2>By subject</h2>
        <div className="card">
          {subjects.map((sub) => {
            const r = stats.bySubject.get(sub.id) ?? { total: 0, done: 0, correct: 0 };
            return (
              <Link key={sub.id} to={`/practice/set?subject=${sub.id}`} className="subj-row">
                <b style={{ fontWeight: 600 }}>{sub.name}</b>
                <div className="bar"><i style={{ width: `${pct(r.done, r.total)}%` }} /></div>
                <span className="num">{r.total ? `${r.done} / ${r.total}` : 'No questions'}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {stats.done.length > 0 && (
        <section className="section">
          <h2>Recent tests</h2>
          <div className="card list-rows">
            {stats.done.slice(0, 5).map((t) => {
              const sc = scoreTest(t);
              return (
                <Link key={t.id} to={`/tests/result/${t.id}`} className="paper-row">
                  <div>
                    <h3>{t.title}</h3>
                    <span className="muted" style={{ fontSize: 13 }}>{day(t.submittedAt!)} · {sc.correct} correct, {sc.wrong} wrong</span>
                  </div>
                  <b className="num">{sc.score} / {sc.max}</b>
                  <Icon name="chevronRight" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {editing && <ProfileDialog onClose={() => setEditing(false)} />}
    </div>
  );
}
