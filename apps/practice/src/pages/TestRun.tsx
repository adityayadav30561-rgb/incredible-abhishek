import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { byId, chapterName, subjectById } from '../content/bank';
import { Icon } from '../components/Icon';
import { clock } from '../lib/format';
import { actions, useStore } from '../lib/store';
import { KEYS } from './Player';

export function TestRun() {
  const { id = '' } = useParams();
  const s = useStore();
  const navigate = useNavigate();
  const t = s.tests[id];
  const [now, setNow] = useState(Date.now());
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const h = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(h);
  }, []);

  const elapsed = t ? (now - t.startedAt) / 1000 : 0;
  const left = t?.durationSec ? t.durationSec - elapsed : Infinity;

  // Time's up: submit whatever is answered, as the exam hall would.
  useEffect(() => {
    if (t && !t.submittedAt && left <= 0) {
      actions.submitTest(t.id);
      navigate(`/tests/result/${t.id}`, { replace: true });
    }
  }, [left, t, navigate]);

  if (!t) return <Navigate to="/tests" replace />;
  if (t.submittedAt) return <Navigate to={`/tests/result/${t.id}`} replace />;

  const i = t.current;
  const q = byId.get(t.questionIds[i]);
  const total = t.questionIds.length;
  const answered = Object.keys(t.answers).length;
  const reviewCount = Object.keys(t.review).length;
  const go = (n: number) => actions.updateTest(t.id, { current: Math.max(0, Math.min(total - 1, n)) });

  const pick = (choice: number) => {
    if (!q) return;
    const answers = { ...t.answers };
    if (answers[q.id] === choice) delete answers[q.id];
    else answers[q.id] = choice;
    actions.updateTest(t.id, { answers });
  };
  const toggleReview = () => {
    if (!q) return;
    const review = { ...t.review };
    if (review[q.id]) delete review[q.id];
    else review[q.id] = true;
    actions.updateTest(t.id, { review });
  };
  const submit = () => {
    actions.submitTest(t.id);
    navigate(`/tests/result/${t.id}`, { replace: true });
  };

  return (
    <div className="main" style={{ marginLeft: 0, paddingTop: 8 }}>
      <div className="run">
        <div>
          <div className="run-head">
            <div style={{ minWidth: 0 }}>
              <Link to="/tests" className="muted" style={{ fontSize: 13 }}>← Leave (progress is kept)</Link>
              <h1>{t.title}</h1>
            </div>
            <div className="row">
              <span className={`timer num${left < Math.min(300, t.durationSec * 0.2) ? ' low' : ''}`} title={t.durationSec ? 'Time left' : 'Time taken'}>
                <Icon name="clock" size={18} />
                {t.durationSec ? clock(left) : clock(elapsed)}
              </span>
              <button className="btn btn-yellow" onClick={() => setConfirming(true)}>Submit</button>
            </div>
          </div>

          {q ? (
            <div className="card q-card">
              <div className="q-meta">
                <span className="num">Question {i + 1} of {total} · {subjectById.get(q.subject)?.short} · {chapterName(q.subject, q.chapter)}</span>
              </div>
              <p className="q-text">{q.text}</p>
              <div className="opts">
                {q.options.map((o, k) => (
                  <button key={k} className={`opt${t.answers[q.id] === k ? ' picked' : ''}`} onClick={() => pick(k)}>
                    <span className="key">{KEYS[k]}</span>
                    <span>{o}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="card empty">This question is no longer in the bank and is skipped.</div>
          )}

          <div className="player-nav wrap-row">
            <button className="btn btn-line" disabled={i === 0} onClick={() => go(i - 1)}>
              <Icon name="chevronLeft" size={18} /> Previous
            </button>
            <button className={`btn ${q && t.review[q.id] ? 'btn-yellow' : 'btn-ghost'}`} onClick={toggleReview}>
              <Icon name="flag" size={16} /> {q && t.review[q.id] ? 'Marked for review' : 'Mark for review'}
            </button>
            {i < total - 1 ? (
              <button className="btn btn-primary" onClick={() => go(i + 1)}>
                Next <Icon name="chevronRight" size={18} />
              </button>
            ) : (
              <button className="btn btn-primary" onClick={() => setConfirming(true)}>Finish</button>
            )}
          </div>
        </div>

        <aside className="card pad palette">
          <div className="row between" style={{ marginBottom: 12 }}>
            <b>Questions</b>
            <span className="muted num" style={{ fontSize: 13 }}>{answered} / {total} answered</span>
          </div>
          <div className="grid-n">
            {t.questionIds.map((qid, n) => (
              <button
                key={qid}
                className={`num${t.answers[qid] !== undefined ? ' ans' : ''}${t.review[qid] ? ' rev' : ''}${n === i ? ' here' : ''}`}
                onClick={() => go(n)}
                aria-label={`Question ${n + 1}`}
              >
                {n + 1}
              </button>
            ))}
          </div>
          <div className="legend">
            <span><i style={{ background: 'var(--navy-900)' }} /> Answered</span>
            <span><i /> Not answered</span>
            <span><i style={{ background: 'var(--yellow)', border: 0, borderRadius: '50%' }} /> Marked for review</span>
          </div>
        </aside>
      </div>

      {confirming && (
        <div className="modal-back" onClick={() => setConfirming(false)}>
          <div className="card modal" onClick={(e) => e.stopPropagation()}>
            <h2>Submit the test?</h2>
            <p className="num">
              {answered} answered, {total - answered} not answered{reviewCount ? `, ${reviewCount} marked for review` : ''}.
              Unanswered questions score zero and stay unattempted in practice.
            </p>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setConfirming(false)}>Keep going</button>
              <button className="btn btn-primary" onClick={submit}>Submit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
