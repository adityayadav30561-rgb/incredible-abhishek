import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { examById, filterQuestions, papers } from '../content/bank';
import { subjects } from '../content/taxonomy';
import type { Paper } from '../content/types';
import { SampleNotice } from '../components/SampleNotice';
import { day, duration, plural } from '../lib/format';
import { actions, scoreTest, statusOf, useStore } from '../lib/store';

const COUNTS = [5, 10, 20, 30, 50];
const marks = (m: Paper['marking']) => `+${m.correct} / −${Math.abs(Math.round(m.wrong * 100) / 100)}`;

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export function Tests() {
  const s = useStore();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [params] = useSearchParams();

  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView({ block: 'start' });
  }, [hash]);

  // Full-length
  const [timed, setTimed] = useState(true);
  const startPaper = (p: Paper) => {
    const id = actions.startTest({
      kind: 'full', title: p.title, paperId: p.id, questionIds: p.questions,
      durationSec: timed ? p.durationMin * 60 : 0, marking: p.marking,
    });
    navigate(`/tests/run/${id}`);
  };

  // Sectional
  const [subject, setSubject] = useState(params.get('subject') ?? subjects[0].id);
  const [chapter, setChapter] = useState(params.get('chapter') ?? '');
  const [count, setCount] = useState(10);
  const [onlyNew, setOnlyNew] = useState(false);
  const [secTimed, setSecTimed] = useState(true);
  const pool = useMemo(() => {
    const qs = filterQuestions({ subject, chapter: chapter || undefined });
    return onlyNew ? qs.filter((q) => statusOf(s, q.id) === 'new') : qs;
  }, [subject, chapter, onlyNew, s]);
  const n = Math.min(count, pool.length);
  const exam = examById.get('capf-ac')!;
  const perQ = exam.paper.durationMin / exam.paper.questions;
  const minutes = Math.max(1, Math.round(n * perQ));
  const sub = subjects.find((x) => x.id === subject)!;

  const startSectional = () => {
    const picked = shuffle(pool).slice(0, n);
    const chap = sub.chapters.find((c) => c.id === chapter);
    const id = actions.startTest({
      kind: 'sectional', title: chap ? `${sub.short}: ${chap.name}` : `${sub.name}`,
      questionIds: picked.map((q) => q.id), durationSec: secTimed ? minutes * 60 : 0, marking: exam.paper.marking,
    });
    navigate(`/tests/run/${id}`);
  };

  const all = Object.values(s.tests);
  const open = all.filter((t) => !t.submittedAt).sort((a, b) => b.startedAt - a.startedAt);
  const done = all.filter((t) => t.submittedAt).sort((a, b) => b.submittedAt! - a.submittedAt!);
  const best = (pid: string) => {
    const sc = done.filter((t) => t.paperId === pid).map((t) => scoreTest(t));
    return sc.length ? sc.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  };
  const highlight = params.get('paper');

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Tests</h1>
          <p>Scored the way the exam is: {marks(exam.paper.marking)} per question in {exam.name} {exam.paper.label}.</p>
        </div>
      </div>
      <SampleNotice />

      {open.length > 0 && (
        <section style={{ marginBottom: 24 }}>
          <h2 style={{ marginBottom: 12 }}>Unfinished</h2>
          <div className="card list-rows">
            {open.map((t) => (
              <div key={t.id} className="paper-row">
                <div>
                  <h3>{t.title}</h3>
                  <span className="muted" style={{ fontSize: 13 }}>Started {day(t.startedAt)} · {Object.keys(t.answers).length} of {t.questionIds.length} answered</span>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => actions.discardTest(t.id)}>Discard</button>
                <Link className="btn btn-primary btn-sm" to={`/tests/run/${t.id}`}>Resume</Link>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="tests-grid">
        <section className="card">
          <div className="pad row between wrap-row" style={{ paddingBottom: 14 }}>
            <h2>Full-length</h2>
            <div className="seg">
              <button className={timed ? 'on' : ''} onClick={() => setTimed(true)}>Timed</button>
              <button className={!timed ? 'on' : ''} onClick={() => setTimed(false)}>Untimed</button>
            </div>
          </div>
          {papers.length === 0 && <div className="empty">Previous year papers appear here as they are added.</div>}
          {papers.map((p) => {
            const b = best(p.id);
            return (
              <div key={p.id} className="paper-row" style={highlight === p.id ? { background: 'var(--blue-soft)' } : undefined}>
                <div>
                  <h3>{p.title}</h3>
                  <span className="muted num" style={{ fontSize: 13 }}>
                    {p.questions.length} questions · {p.durationMin} min · {marks(p.marking)}
                    {b && ` · Best ${b.score} / ${b.max}`}
                  </span>
                </div>
                <span />
                <button className="btn btn-primary btn-sm" onClick={() => startPaper(p)}>Start</button>
              </div>
            );
          })}
        </section>

        <section className="card pad form" id="sectional" style={{ scrollMarginTop: 24 }}>
          <h2>Sectional</h2>
          <div className="form-row">
            <label className="field">
              Subject
              <select value={subject} onChange={(e) => { setSubject(e.target.value); setChapter(''); }}>
                {subjects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
            <label className="field">
              Chapter
              <select value={chapter} onChange={(e) => setChapter(e.target.value)}>
                <option value="">All chapters</option>
                {sub.chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
          </div>
          <label className="field">
            Questions
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {COUNTS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="check"><input type="checkbox" checked={onlyNew} onChange={(e) => setOnlyNew(e.target.checked)} /> Only questions I haven't attempted</label>
          <label className="check"><input type="checkbox" checked={secTimed} onChange={(e) => setSecTimed(e.target.checked)} /> Timed, at exam pace{n > 0 && secTimed ? ` (${minutes} min)` : ''}</label>
          <div className="row between wrap-row">
            <span className="muted num" style={{ fontSize: 13 }}>
              {pool.length === 0 ? 'No questions match.' : n < count ? `Only ${plural(n, 'question')} available.` : `${plural(n, 'question')}.`}
            </span>
            <button className="btn btn-primary" disabled={n === 0} onClick={startSectional}>Start test</button>
          </div>
        </section>
      </div>

      {done.length > 0 && (
        <section className="section">
          <h2>Past tests</h2>
          <div className="card list-rows">
            {done.map((t) => {
              const sc = scoreTest(t);
              return (
                <Link key={t.id} to={`/tests/result/${t.id}`} className="paper-row">
                  <div>
                    <h3>{t.title}</h3>
                    <span className="muted num" style={{ fontSize: 13 }}>
                      {day(t.submittedAt!)} · {t.durationSec ? 'Timed' : 'Untimed'} · {duration(sc.timeSec)}
                    </span>
                  </div>
                  <span className="muted num" style={{ fontSize: 13 }}>{sc.correct} ✓ · {sc.wrong} ✗</span>
                  <b className="num">{sc.score} / {sc.max}</b>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
