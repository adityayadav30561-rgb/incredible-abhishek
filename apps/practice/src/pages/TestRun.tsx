import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { byId, qCode, subjectById, pyqTag } from '../content/bank';
import { Icon, Pips } from '../components/Icon';
import { KEYS, Options, Stem } from '../components/QuestionView';
import { clock } from '../lib/format';
import { actions, getState, useStore, type Confidence } from '../lib/store';
import { ignoreShortcut } from '../lib/keys';
import { toast } from '../lib/toast';
import { useSwipe } from '../lib/swipe';
import { ToastHost } from '../components/ToastHost';

const CONF: [Confidence, string][] = [['sure', 'Sure'], ['likely', 'Fairly sure'], ['guess', 'Guessing']];

/** The exam hall: one question at a time, a running clock, and an answer sheet that is either a palette or an OMR sheet. */
export function TestRun() {
  const { id = '' } = useParams();
  const s = useStore();
  const t = s.tests[id];
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [sheetOpen, setSheetOpen] = useState(false);
  const enteredAt = useRef(Date.now());

  const current = t?.current ?? 0;
  const qid = t?.questionIds[current];

  /** Adds the time spent on the current question since it was opened. */
  const flush = useCallback(() => {
    const live = getState().tests[id];
    if (!live || live.submittedAt || !qid) return;
    const add = Date.now() - enteredAt.current;
    enteredAt.current = Date.now();
    if (add > 0) actions.updateTest(id, { spent: { ...live.spent, [qid]: (live.spent[qid] ?? 0) + add } });
  }, [id, qid]);

  const go = useCallback((i: number) => {
    const live = getState().tests[id];
    if (!live) return;
    const n = Math.max(0, Math.min(live.questionIds.length - 1, i));
    if (n === live.current) return;
    flush();
    actions.updateTest(id, { current: n });
  }, [id, flush]);

  const submit = useCallback(() => {
    flush();
    actions.submitTest(id);
    navigate(`/tests/result/${id}`, { replace: true });
  }, [id, flush, navigate]);

  // Clock and auto-submit.
  useEffect(() => {
    if (!t || t.submittedAt) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => { clearInterval(timer); };
  }, [t?.id, t?.submittedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const left = t && t.durationSec ? t.durationSec - Math.floor((now - t.startedAt) / 1000) : null;
  useEffect(() => {
    if (left !== null && left <= 0 && t && !t.submittedAt) submit();
  }, [left, t, submit]);

  // Warn once at five minutes and at one minute, as an invigilator would.
  const warned = useRef<Set<number>>(new Set());
  useEffect(() => {
    if (left === null || !t || t.submittedAt) return;
    for (const mark of [300, 60]) {
      if (left <= mark && left > mark - 30 && !warned.current.has(mark)) {
        warned.current.add(mark);
        toast(mark === 300 ? 'Five minutes left' : 'One minute left');
      }
      if (left <= mark) warned.current.add(mark);
    }
  }, [left, t]);

  // Save the time spent when leaving the page.
  useEffect(() => {
    // Time away from the tab is not time spent on the question.
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush();
      else enteredAt.current = Date.now();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); flush(); };
  }, [flush]);

  // Swipe between questions on touch screens.
  const card = useRef<HTMLDivElement>(null);
  const total = t?.questionIds.length ?? 0;
  useSwipe(card, {
    next: current < total - 1 ? () => go(current + 1) : undefined,
    prev: current > 0 ? () => go(current - 1) : undefined,
  });

  // Keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (ignoreShortcut(e) || confirm) return;
      const live = getState().tests[id];
      if (!live || live.submittedAt) return;
      const q = byId.get(live.questionIds[live.current]);
      if (!q) return;
      const k = e.key.toUpperCase();
      const idx = KEYS.indexOf(k);
      if (idx >= 0 && idx < q.options.length) {
        e.preventDefault();
        if (e.shiftKey) strike(idx);
        else pick(idx);
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); go(live.current + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(live.current - 1); }
      else if (k === 'M') toggleReview();
      else if (k === 'X') clear();
      else if (['1', '2', '3'].includes(e.key)) setConf(CONF[Number(e.key) - 1][0]);
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); };
  });

  if (!t) return <Navigate to="/tests" replace />;
  if (t.submittedAt) return <Navigate to={`/tests/result/${t.id}`} replace />;
  const q = qid ? byId.get(qid) : undefined;
  if (!q) return <Navigate to="/tests" replace />;

  function pick(i: number) {
    const live = getState().tests[id];
    const cur = live.questionIds[live.current];
    const answers = { ...live.answers };
    if (answers[cur] === i) delete answers[cur];
    else answers[cur] = i;
    actions.updateTest(id, { answers });
  }
  function pickFor(qId: string, i: number) {
    const live = getState().tests[id];
    const answers = { ...live.answers };
    if (answers[qId] === i) delete answers[qId];
    else answers[qId] = i;
    actions.updateTest(id, { answers });
  }
  function strike(i: number) {
    const live = getState().tests[id];
    const cur = live.questionIds[live.current];
    const list = live.struck[cur] ?? [];
    actions.updateTest(id, { struck: { ...live.struck, [cur]: list.includes(i) ? list.filter((x) => x !== i) : [...list, i] } });
  }
  function toggleReview() {
    const live = getState().tests[id];
    const cur = live.questionIds[live.current];
    const review = { ...live.review };
    if (review[cur]) delete review[cur];
    else review[cur] = true;
    actions.updateTest(id, { review });
  }
  function clear() {
    const live = getState().tests[id];
    const cur = live.questionIds[live.current];
    const answers = { ...live.answers };
    delete answers[cur];
    actions.updateTest(id, { answers });
  }
  function setConf(c: Confidence) {
    const live = getState().tests[id];
    const cur = live.questionIds[live.current];
    const conf = { ...live.conf };
    if (conf[cur] === c) delete conf[cur];
    else conf[cur] = c;
    actions.updateTest(id, { conf });
  }

  const n = t.questionIds.length;
  const answered = Object.keys(t.answers).length;
  const marked = Object.keys(t.review).length;
  const picked = t.answers[q.id];
  const sub = subjectById.get(q.subject);
  const elapsed = Math.floor((now - t.startedAt) / 1000);
  const low = left !== null && left <= 300;
  const unanswered = n - answered;

  const sheet = (
    <div className="card pad">
      <div className="row between" style={{ marginBottom: 12 }}>
        <h4>{t.omr ? 'OMR answer sheet' : 'Questions'}</h4>
        <span className="code">{answered}/{n}</span>
      </div>
      {t.omr ? (
        <div className="omr" role="grid" aria-label="OMR answer sheet">
          {t.questionIds.map((x, i) => {
            const qq = byId.get(x)!;
            return (
              <div key={x} className={`omr-row${i === current ? ' here' : ''}`}>
                <span role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => go(i)} onKeyDown={(e) => { if (e.key === 'Enter') go(i); }}>
                  {t.review[x] ? '◆' : ''}{i + 1}
                </span>
                {qq.options.slice(0, 4).map((_, j) => (
                  <button key={j} className={t.answers[x] === j ? 'on' : ''} aria-label={`Question ${i + 1}, option ${KEYS[j]}`} aria-pressed={t.answers[x] === j}
                    onClick={() => { pickFor(x, j); go(i); }}>{KEYS[j]}</button>
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="palette">
          {t.questionIds.map((x, i) => (
            <button key={x} className={`${t.answers[x] !== undefined ? 'ans' : ''}${t.review[x] ? ' rev' : ''}${i === current ? ' here' : ''}`}
              aria-label={`Question ${i + 1}${t.answers[x] !== undefined ? ', answered' : ''}${t.review[x] ? ', marked for review' : ''}`}
              onClick={() => { go(i); setSheetOpen(false); }}>{i + 1}</button>
          ))}
        </div>
      )}
      <div className="sheet-legend">
        {t.omr ? (
          <>
            <span>Darken a bubble to answer. Tap it again to clear it.</span>
            <span>◆ marks a question you flagged for review.</span>
          </>
        ) : (
          <>
            <span><i style={{ background: 'var(--accent)', borderColor: 'var(--accent)' }} />Answered · {answered}</span>
            <span><i />Not answered · {unanswered}</span>
            <span><i style={{ background: 'var(--brass)', borderColor: 'var(--brass)', borderRadius: '50%' }} />Marked for review · {marked}</span>
          </>
        )}
      </div>
      <button className="btn btn-primary" style={{ width: '100%', marginTop: 16 }} onClick={() => setConfirm(true)}>Submit test</button>
    </div>
  );

  return (
    <div className="hall">
      <header className="hall-bar">
        <div style={{ minWidth: 0 }}>
          <span className="code">Question {current + 1} of {n}</span>
          <h1 style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.title}</h1>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <div className={`timer${low ? ' low' : ''}`} role="timer" aria-label={left !== null ? 'Time left' : 'Time taken'}>
            <Icon name="clock" size={18} />{left !== null ? clock(Math.max(0, left)) : clock(elapsed)}
          </div>
          <button className="btn btn-brass btn-sm" onClick={() => setConfirm(true)}>Submit</button>
        </div>
      </header>

      <div className="hall-body">
        <div>
          <div className="card qcard" ref={card}>
            <div className="qhead">
              <div className="meta">
                {q.source === 'pyq'
                  ? <span className="tag pyq">{pyqTag(q)}{q.number ? ` · Q${q.number}` : ''}</span>
                  : <span className="code">{qCode(q)}</span>}
                <span className="tag">{sub?.name}</span>
                {q.difficulty && <span className="tag diff"><Pips n={q.difficulty} /></span>}
              </div>
              <div className="tools">
                <button className={`icon-btn${t.review[q.id] ? ' on' : ''}`} title="Mark for review (M)" aria-pressed={!!t.review[q.id]} onClick={toggleReview}><Icon name="flag" size={17} /></button>
              </div>
            </div>
            <Stem q={q} />
            <Options q={q} picked={picked} reveal={false} struck={t.struck[q.id]} onPick={t.omr ? undefined : pick} onStrike={strike} />
            {t.omr && <p className="dim" style={{ fontSize: 13, marginTop: 12 }}>This test is answered on the OMR sheet. Strike out options here as you think, then darken your bubble on the sheet.</p>}
            <div className="confbar">
              <div className="row wrap" style={{ gap: 10 }}>
                <span className="lbl">How sure?</span>
                <div className="seg">
                  {CONF.map(([c, label]) => <button key={c} className={t.conf[q.id] === c ? 'on' : ''} onClick={() => setConf(c)}>{label}</button>)}
                </div>
              </div>
              {picked !== undefined && <button className="btn btn-ghost btn-sm" onClick={clear}><Icon name="x" size={15} />Clear answer</button>}
            </div>
          </div>
          <div className="player-nav">
            <button className="btn btn-line" disabled={current === 0} onClick={() => go(current - 1)}><Icon name="chevronLeft" size={18} />Previous</button>
            <button className="btn btn-line sheet-toggle" onClick={() => setSheetOpen(true)}><Icon name="grid" size={16} />{answered}/{n}</button>
            {current < n - 1
              ? <button className="btn btn-primary" onClick={() => go(current + 1)}>Next<Icon name="chevronRight" size={18} /></button>
              : <button className="btn btn-primary" onClick={() => setConfirm(true)}>Finish</button>}
          </div>
          <div className="hints">
            <span><span className="kbd">A</span>–<span className="kbd">D</span> answer</span>
            <span><span className="kbd">⇧</span>+<span className="kbd">A</span> strike out</span>
            <span><span className="kbd">1</span>–<span className="kbd">3</span> confidence</span>
            <span><span className="kbd">M</span> mark</span>
            <span><span className="kbd">←</span><span className="kbd">→</span> move</span>
          </div>
        </div>
        <aside className={`sheet${sheetOpen ? ' open' : ''}`}>
          <div className="sheet-close"><button className="icon-btn" aria-label="Close" onClick={() => setSheetOpen(false)}><Icon name="x" size={18} /></button></div>
          {sheet}
          <Link to="/tests" className="btn btn-ghost btn-sm" style={{ marginTop: 10, width: '100%' }} onClick={() => flush()}>Leave and finish later</Link>
        </aside>
      </div>

      {confirm && (
        <div className="modal-back" onClick={() => setConfirm(false)}>
          <div className="card modal" role="dialog" aria-modal="true" aria-labelledby="submit-h" onClick={(e) => e.stopPropagation()}>
            <h2 id="submit-h">Submit the test?</h2>
            <p>
              You have answered {answered} of {n}.
              {unanswered > 0 && ` ${unanswered} left blank, which score zero.`}
              {marked > 0 && ` ${marked} still marked for review.`}
              {left !== null && left > 0 && ` ${clock(left)} remains on the clock.`}
            </p>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Keep going</button>
              <button className="btn btn-primary" onClick={submit}>Submit</button>
            </div>
          </div>
        </div>
      )}
      <ToastHost />
    </div>
  );
}
