import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Empty } from '../components/Empty';
import { SubjectIcon } from '../components/SubjectIcon';
import { byId, questions, setToParams } from '../content/bank';
import { DIFFICULTY_NAMES, FORMAT_NAMES, subjects } from '../content/taxonomy';
import type { Format } from '../content/types';
import { Calendar, CalendarScale, LineChart, StackBar } from '../components/Charts';
import { Icon } from '../components/Icon';
import { pct, plural } from '../lib/format';
import { bestStreak, dateKey, scoreTest, streak, useStore, type Attempt, type Confidence, type State } from '../lib/store';

type Range = 7 | 30 | 90 | 0;

export function Analytics() {
  const s = useStore();
  const [range, setRange] = useState<Range>(30);
  const [subject, setSubject] = useState('');
  const [showAll, setShowAll] = useState(false);
  const a = useMemo(() => analyse(s, range), [s, range]);

  if (!a.total) {
    return (
      <div className="page">
        <div className="page-head"><div><h1>Analytics</h1><p>Accuracy, speed, weak chapters and how well you judge your own answers, worked out from everything you attempt.</p></div></div>
        <Empty card art="chart" title="Nothing to analyse yet" action={<Link className="btn btn-primary" to="/bank">Open the question bank</Link>}>
          Answer a few questions and this page fills in: accuracy by day, speed, weak chapters and how well you judge your own answers.
        </Empty>
      </div>
    );
  }

  const inSubject = a.chapters.filter((c) => !subject || c.subject === subject);
  const untouched = inSubject.filter((c) => c.level === 0).length;
  const chapters = showAll ? inSubject : inSubject.filter((c) => c.level > 0);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Analytics</h1>
          <p>Worked out from your latest answer to each question. Ranges filter by when you answered.</p>
        </div>
        <div className="seg">
          {([[7, '7 days'], [30, '30 days'], [90, '90 days'], [0, 'All time']] as [Range, string][]).map(([r, l]) => (
            <button key={r} className={range === r ? 'on' : ''} onClick={() => setRange(r)}>{l}</button>
          ))}
        </div>
      </div>

      <section className="card stat-strip" style={{ marginBottom: 20 }}>
        <div><b className="num">{a.n}</b><span>Questions answered</span></div>
        <div><b className="num">{pct(a.right, a.n)}%</b><span>Accuracy</span></div>
        <div><b className="num">{a.avgSec ? `${a.avgSec}s` : '—'}</b><span>Average per question</span></div>
        <div><b className="num">{a.tests}</b><span>Tests finished</span></div>
        <div><b className="num">{streak(s.days)}</b><span>Day streak · best {bestStreak(s.days)}</span></div>
      </section>

      <div className="two" style={{ marginBottom: 20 }}>
        <section className="card pad">
          <div className="row between wrap" style={{ marginBottom: 12 }}>
            <h2 className="h3">Accuracy by {a.bucket}</h2>
            <div className="chips" style={{ marginTop: 0 }}><span className="tag fmt num">{plural(a.trend.length, a.bucket)} with answers</span></div>
          </div>
          <LineChart points={a.trend} label={`Accuracy per ${a.bucket}`} />
        </section>
        <section className="card pad">
          <div className="row between wrap" style={{ marginBottom: 12 }}>
            <h2 className="h3">Days on duty</h2>
            <CalendarScale />
          </div>
          <Calendar days={s.days} />
        </section>
      </div>

      <section className="card" style={{ marginBottom: 20 }}>
        <div className="card-head">
          <h2 className="h3">Subjects</h2>
          <div className="legend"><span><i className="c" />Right</span><span><i className="w" />Wrong</span><span><i className="n" />Not attempted</span></div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="chap-table">
            <thead><tr><th>Subject</th><th style={{ width: '34%' }}>Coverage</th><th className="r">Accuracy</th><th className="r">Avg time</th><th className="r">Sure but wrong</th></tr></thead>
            <tbody>
              {a.subjects.map((r) => (
                <tr key={r.id}>
                  <td><Link className="sub-cell" to={`/bank/list?${setToParams({ subject: [r.id] })}`}><SubjectIcon id={r.id} size={16} />{r.name}</Link></td>
                  <td><StackBar correct={r.right} wrong={r.n - r.right} total={r.total} title={`${r.name}: ${r.right} right, ${r.n - r.right} wrong, ${r.total - r.n} not attempted`} /></td>
                  <td className="r num">{r.n ? `${pct(r.right, r.n)}%` : '—'}</td>
                  <td className="r mono">{r.sec ? `${r.sec}s` : '—'}</td>
                  <td className="r num">{r.sureWrong || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="two" style={{ marginBottom: 20 }}>
        <section className="card">
          <div className="card-head"><h2 className="h3">Calibration</h2></div>
          <div className="conf-grid">
            {(['sure', 'likely', 'guess'] as Confidence[]).map((c) => {
              const v = a.conf[c];
              const target = c === 'sure' ? 90 : c === 'likely' ? 65 : 35;
              const p = pct(v.right, v.n);
              return (
                <div key={c}>
                  <span className="conf-k">{c === 'sure' ? 'Sure' : c === 'likely' ? 'Fairly sure' : 'Guessing'}<span className="tag fmt num">{plural(v.n, 'answer')}</span></span>
                  <b className="num">{v.n ? `${p}%` : '—'}</b>
                  <p>{!v.n ? 'Tag answers with how sure you are.' : c === 'guess' ? (p > 25 ? 'Better than chance: educated guesses pay under −⅓ marking.' : 'At chance or below: leave these blank in the exam.') : p >= target ? 'Well judged.' : `Lower than it should be (aim for ${target}%+). Recheck facts you feel sure of.`}</p>
                </div>
              );
            })}
          </div>
        </section>
        <section className="card">
          <div className="card-head"><h2 className="h3">By question type</h2></div>
          <table className="chap-table">
            <tbody>
              {a.formats.map((f) => (
                <tr key={f.label}>
                  <td>{f.label}</td>
                  <td className="r mono">{f.n} answered</td>
                  <td className="r num"><b>{f.n ? `${pct(f.right, f.n)}%` : '—'}</b></td>
                </tr>
              ))}
              {a.diffs.map((f) => (
                <tr key={f.label}>
                  <td>{f.label}</td>
                  <td className="r mono">{f.n} answered</td>
                  <td className="r num"><b>{f.n ? `${pct(f.right, f.n)}%` : '—'}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card" style={{ marginBottom: 20 }}>
        <div className="card-head">
          <h2 className="h3">Chapter mastery</h2>
          <select className="select-sm" value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject">
            <option value="">All subjects</option>
            {subjects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="chap-table">
            <thead><tr><th>Chapter</th><th className="r">Seen</th><th className="r">Accuracy</th><th className="r">Avg time</th><th>Level</th><th /></tr></thead>
            <tbody>
              {chapters.map((c) => (
                <tr key={c.subject + c.id}>
                  <td><span style={{ fontWeight: 600 }}>{c.name}</span><span className="chips inline"><span className="tag">{c.subjectShort}</span></span></td>
                  <td className="r mono">{c.n}/{c.total}</td>
                  <td className="r num">{c.n ? `${pct(c.right, c.n)}%` : '—'}</td>
                  <td className="r mono">{c.sec ? `${c.sec}s` : '—'}</td>
                  <td><span className={`level l${c.level}`}>{['Untouched', 'Weak', 'Building', 'Strong'][c.level]}</span></td>
                  <td className="r">
                    {c.total > 0 && <Link className="btn btn-ghost btn-sm" to={`/play?${setToParams({ subject: [c.subject], chapter: [c.id] })}`}>Practise<Icon name="arrowRight" size={14} /></Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {untouched > 0 && (
          <div style={{ padding: '12px 20px', borderTop: '1px solid var(--line)' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowAll(!showAll)}>{showAll ? 'Hide' : 'Show'} {untouched} untouched {untouched === 1 ? 'chapter' : 'chapters'}</button>
          </div>
        )}
      </section>

      {a.testRows.length > 0 && (
        <section className="card pad">
          <div className="row between wrap" style={{ marginBottom: 12 }}>
            <h2 className="h3">Test scores</h2>
            {a.lost > 0 && <div className="chips" style={{ marginTop: 0 }}><span className="tag miss num">−{a.lost} lost to negative marking</span></div>}
          </div>
          <LineChart points={a.testRows} label="Score as a percentage of the maximum, per test" />
        </section>
      )}
    </div>
  );
}

function analyse(s: State, range: Range) {
  const since = range ? Date.now() - range * 864e5 : 0;
  const latest: [string, Attempt][] = [];
  const all: Attempt[] = [];
  let total = 0;
  for (const [id, list] of Object.entries(s.attempts)) {
    if (!byId.has(id) || !list.length) continue;
    total++;
    const inRange = list.filter((x) => x.at >= since);
    all.push(...inRange);
    if (inRange[0]) latest.push([id, inRange[0]]);
  }
  const n = latest.length;
  const right = latest.filter(([, x]) => x.correct).length;
  const timed = latest.filter(([, x]) => x.ms && x.ms < 600000);
  const avgSec = timed.length ? Math.round(timed.reduce((t, [, x]) => t + x.ms!, 0) / timed.length / 1000) : 0;

  // Trend, bucketed by day for short ranges and by week for long ones.
  const byWeek = range === 0 || range === 90;
  const buckets = new Map<string, { n: number; r: number }>();
  for (const x of all) {
    const d = new Date(x.at);
    if (byWeek) d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const k = dateKey(d);
    const b = buckets.get(k) ?? { n: 0, r: 0 };
    b.n++; if (x.correct) b.r++;
    buckets.set(k, b);
  }
  const trend = [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, b]) => ({
    x: new Date(k).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), y: pct(b.r, b.n), n: b.n,
  }));

  const conf: Record<Confidence, { n: number; right: number }> = { sure: { n: 0, right: 0 }, likely: { n: 0, right: 0 }, guess: { n: 0, right: 0 } };
  const sub = new Map<string, { n: number; right: number; ms: number; tn: number; sureWrong: number }>();
  const chap = new Map<string, { n: number; right: number; ms: number; tn: number }>();
  const fmt = new Map<string, { n: number; right: number }>();
  const dif = new Map<number, { n: number; right: number }>();
  for (const [id, x] of latest) {
    const q = byId.get(id)!;
    if (x.conf) { conf[x.conf].n++; if (x.correct) conf[x.conf].right++; }
    const sr = sub.get(q.subject) ?? { n: 0, right: 0, ms: 0, tn: 0, sureWrong: 0 };
    const ck = `${q.subject}/${q.chapter}`;
    const cr = chap.get(ck) ?? { n: 0, right: 0, ms: 0, tn: 0 };
    for (const r of [sr, cr]) {
      r.n++; if (x.correct) r.right++;
      if (x.ms && x.ms < 600000) { r.ms += x.ms; r.tn++; }
    }
    if (x.conf === 'sure' && !x.correct) sr.sureWrong++;
    sub.set(q.subject, sr); chap.set(ck, cr);
    const f = q.format ?? 'single';
    const fr = fmt.get(f) ?? { n: 0, right: 0 }; fr.n++; if (x.correct) fr.right++; fmt.set(f, fr);
    if (q.difficulty) { const dr = dif.get(q.difficulty) ?? { n: 0, right: 0 }; dr.n++; if (x.correct) dr.right++; dif.set(q.difficulty, dr); }
  }

  const totals = new Map<string, number>();
  for (const q of questions) {
    totals.set(q.subject, (totals.get(q.subject) ?? 0) + 1);
    totals.set(`${q.subject}/${q.chapter}`, (totals.get(`${q.subject}/${q.chapter}`) ?? 0) + 1);
  }

  const subjectsOut = subjects.map((x) => {
    const r = sub.get(x.id) ?? { n: 0, right: 0, ms: 0, tn: 0, sureWrong: 0 };
    return { id: x.id, name: x.name, total: totals.get(x.id) ?? 0, n: r.n, right: r.right, sec: r.tn ? Math.round(r.ms / r.tn / 1000) : 0, sureWrong: r.sureWrong };
  });

  const chapters = subjects.flatMap((x) => x.chapters.map((c) => {
    const r = chap.get(`${x.id}/${c.id}`) ?? { n: 0, right: 0, ms: 0, tn: 0 };
    const acc = r.n ? r.right / r.n : 0;
    const level = r.n === 0 ? 0 : acc < 0.5 ? 1 : acc < 0.8 || r.n < 5 ? 2 : 3;
    return { id: c.id, name: c.name, subject: x.id, subjectShort: x.short, total: totals.get(`${x.id}/${c.id}`) ?? 0, n: r.n, right: r.right, sec: r.tn ? Math.round(r.ms / r.tn / 1000) : 0, level };
  })).sort((a, b) => (a.level === 0 ? 1 : 0) - (b.level === 0 ? 1 : 0) || (a.n ? a.right / a.n : 1) - (b.n ? b.right / b.n : 1));

  const formats = (Object.keys(FORMAT_NAMES) as Format[]).map((f) => ({ label: FORMAT_NAMES[f], ...(fmt.get(f) ?? { n: 0, right: 0 }) }));
  const diffs = ([1, 2, 3] as const).map((d) => ({ label: DIFFICULTY_NAMES[d], ...(dif.get(d) ?? { n: 0, right: 0 }) }));

  const done = Object.values(s.tests).filter((t) => t.submittedAt && t.submittedAt >= since).sort((a, b) => a.submittedAt! - b.submittedAt!);
  const testRows = done.map((t) => { const sc = scoreTest(t); return { x: t.title, y: Math.max(0, pct(sc.score, sc.max)), n: t.questionIds.length }; });
  const lost = Math.round(done.reduce((acc, t) => acc + scoreTest(t).lost, 0) * 100) / 100;

  return { total, n, right, avgSec, tests: done.length, trend, bucket: byWeek ? 'week' : 'day', conf, subjects: subjectsOut, chapters, formats, diffs, testRows, lost };
}
