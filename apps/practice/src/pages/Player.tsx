import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Empty } from '../components/Empty';
import { byId, chapterName, dailyIds, ncertById, ncertTag, formatOf, qCode, subjectById, pyqTag, testsOf, testLabel } from '../content/bank';
import { FORMAT_NAMES } from '../content/taxonomy';
import type { Question } from '../content/types';
import { Icon, Pips } from '../components/Icon';
import { Explanation, KEYS, Options, Stem } from '../components/QuestionView';
import { day } from '../lib/format';
import { resolveSet } from '../lib/sets';
import { actions, lastAttempt, statusOf, today, useStore, type Confidence } from '../lib/store';
import { ignoreShortcut } from '../lib/keys';
import { toast } from '../lib/toast';
import { useSwipe } from '../lib/swipe';

const HELP = 'https://t.me/AceDefenceHelp';
const CONF: [Confidence, string][] = [['sure', 'Sure'], ['likely', 'Fairly sure'], ['guess', 'Guessing']];

export function Player() {
  const s = useStore();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const rawDaily = params.get('daily');
  // Only today's set counts as the daily challenge. An earlier day's set opens for review and
  // practice; a later day's set is not open yet.
  const dailyDate = rawDaily && /^\d{4}-\d{2}-\d{2}$/.test(rawDaily) ? rawDaily : null;
  const dailyLive = dailyDate === today();

  const set = useMemo(() => {
    if (dailyDate) {
      const qs = dailyIds(dailyDate).map((id) => byId.get(id)).filter((q): q is Question => !!q);
      return { title: 'Daily challenge', questions: qs, query: `daily=${dailyDate}`, back: { label: 'Daily challenge', to: '/daily' }, via: 'daily' as const };
    }
    return resolveSet(params, s);
    // The set is fixed for the visit: answering must not reshuffle a filtered list under the student.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.toString().replace(/(^|&)q=[^&]*/, '')]);

  const qid = params.get('q');
  const index = Math.max(0, set.questions.findIndex((q) => q.id === qid));
  const q = set.questions[index];

  const [picked, setPicked] = useState<number | null>(null);
  const [conf, setConf] = useState<Confidence | null>(null);
  const [struck, setStruck] = useState<number[]>([]);
  const [fresh, setFresh] = useState<{ xp: number } | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [noting, setNoting] = useState(false);
  const shownAt = useRef(Date.now());
  // What was checked in this sitting, for the recap at the end of the set.
  const sitting = useRef(new Map<string, { ok: boolean; xp: number }>());
  const [recap, setRecap] = useState(false);
  const setKey = set.query;
  useEffect(() => { sitting.current = new Map(); setRecap(false); }, [setKey]);

  // Time with the tab hidden is not time spent on the question.
  useEffect(() => {
    let hiddenAt = 0;
    const onVis = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now();
      else if (hiddenAt) { shownAt.current += Date.now() - hiddenAt; hiddenAt = 0; }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    setPicked(null); setConf(null); setStruck([]); setFresh(null); setRetrying(false);
    setNoting(!!(q && s.notes[q.id]));
    shownAt.current = Date.now();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qid]);

  const dailyChoice = dailyDate && q ? s.daily[dailyDate]?.answers[q.id] : undefined;
  const prior = q ? lastAttempt(s, q.id) : undefined;
  const lockedChoice = dailyLive ? dailyChoice : dailyChoice ?? (!retrying && !fresh && prior ? prior.choice : undefined);
  const revealed = fresh !== null || lockedChoice !== undefined;
  const shownChoice = fresh ? picked : lockedChoice ?? picked;

  // Back returns to the page the set was opened from; a direct link falls back to the set's home.
  const opened = useRef(((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0);
  const leave = () => (opened.current ? navigate(-1) : navigate(set.back.to));
  const finish = () => {
    if (sitting.current.size && set.via !== 'daily') setRecap(true);
    else leave();
  };
  const go = (i: number) => {
    const target = set.questions[i];
    if (target) navigate(`/play?${set.query}&q=${target.id}`, { replace: true });
    else if (i >= set.questions.length && revealed) finish();
  };

  const check = () => {
    if (!q || picked === null || revealed) return;
    const ms = Date.now() - shownAt.current;
    // Checked fresh: a set opened before midnight is yesterday's by now, and counts as practice.
    const xp = dailyDate === today() ? actions.answerDaily(dailyDate!, q.id, picked, ms) : actions.answer(q.id, picked, { ms, conf: conf ?? undefined, via: dailyDate ? 'practice' : set.via });
    setFresh({ xp });
    sitting.current.set(q.id, { ok: picked === q.answer, xp });
    // A small tick on touch phones that support it: one for right, two for wrong.
    if (matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(picked === q.answer ? 12 : [14, 60, 14]);
  };

  const card = useRef<HTMLElement>(null);
  useSwipe(card, {
    next: index < set.questions.length - 1 ? () => go(index + 1) : revealed ? finish : undefined,
    prev: index > 0 ? () => go(index - 1) : undefined,
  });

  const strike = (i: number) => setStruck((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (ignoreShortcut(e)) return;
      if (!q || recap) return;
      const k = e.key.toUpperCase();
      const n = KEYS.indexOf(k);
      if (n >= 0 && n < q.options.length && !revealed) {
        if (e.shiftKey) strike(n);
        else setPicked(n);
      } else if (['1', '2', '3'].includes(e.key) && !revealed) setConf(CONF[Number(e.key) - 1][0]);
      else if (e.key === 'Enter') { if (!revealed) check(); else go(index + 1); }
      else if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (k === 'B') actions.toggleBookmark(q.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // The daily challenge is off for now: its old links go home.
  if (dailyDate) return <Navigate to="/" replace />;
  if (!q)
    return (
      <div className="page">
        <Empty card art={set.questions.length ? 'compass' : 'filter'} title={set.questions.length ? 'Question not found' : 'Nothing to practise here'}
          action={<Link className="btn btn-primary" to={set.back.to}>Back to {set.back.label.toLowerCase()}</Link>}>
          {set.questions.length ? 'It may have been moved out of this set.' : 'This set has no questions right now.'}
        </Empty>
      </div>
    );

  if (recap) return <Recap set={set} sitting={sitting.current} onLeave={leave} onAgain={() => { sitting.current = new Map(); setRecap(false); go(0); }} />;

  const correct = shownChoice === q.answer;
  const attempts = s.attempts[q.id] ?? [];
  const report = async () => {
    try { await navigator.clipboard.writeText(`Question ${q.id}: `); } catch { /* clipboard blocked */ }
    toast('Question code copied. Paste it in your message to the help desk.');
    window.open(HELP, '_blank', 'noopener');
  };

  return (
    <div className="page">
      <h1 className="sr">{set.title}, question {index + 1} of {set.questions.length}</h1>
      <div className="player">
        <div className="player-top">
          <div className="crumbs">
            <Link to={set.back.to} onClick={(e) => { if (opened.current) { e.preventDefault(); leave(); } }}>← {opened.current ? 'Back' : set.back.label}</Link>
            <span>/</span>
            <span className="num">{index + 1} of {set.questions.length}</span>
          </div>
          <div className="track" aria-hidden="true">
            {set.questions.length <= 60 && set.questions.map((x, i) => (
              <i key={x.id} className={`${dailyDate ? (s.daily[dailyDate]?.answers[x.id] === undefined ? 'new' : s.daily[dailyDate].answers[x.id] === x.answer ? 'correct' : 'wrong') : statusOf(s, x.id)}${i === index ? ' here' : ''}`} />
            ))}
          </div>
        </div>

        <article className="card qcard" ref={card}>
          <div className="qhead">
            <div className="meta">
              {q.source === 'pyq'
                ? <span className="tag pyq">{pyqTag(q)}{q.number ? ` · Q${q.number}` : ''}</span>
                : <span className="code">{qCode(q)}</span>}
              {q.ncert && <span className="tag ncert" title={ncertById.get(q.ncert.book)?.title}>{ncertTag(q)}</span>}
              <span className="tag">{subjectById.get(q.subject)?.short} · {chapterName(q.subject, q.chapter)}</span>
              {formatOf(q) !== 'single' && <span className="tag fmt">{FORMAT_NAMES[formatOf(q)]}</span>}
              {q.difficulty && <span className="tag diff"><Pips n={q.difficulty} /></span>}
              {testsOf.get(q.id)?.map((p) => <span key={p.id} className="tag set" title={`In ${p.title}`}><Icon name="layers" size={12} />{testLabel(p)}</span>)}
            </div>
            <div className="tools">
              <button className={`icon-btn${noting ? ' on' : ''}`} onClick={() => setNoting((x) => !x)} aria-label="Note" title="Your note on this question"><Icon name="note" size={18} /></button>
              <button className={`icon-btn${s.bookmarks[q.id] ? ' on' : ''}`} onClick={() => actions.toggleBookmark(q.id)} aria-label={s.bookmarks[q.id] ? 'Remove bookmark' : 'Bookmark'} title="Bookmark (B)">
                <Icon name="bookmark" size={18} filled={!!s.bookmarks[q.id]} />
              </button>
            </div>
          </div>

          {!dailyDate && prior && !fresh && !retrying && (
            <div className="prior">
              <span>Attempted {day(prior.at)}{prior.via !== 'practice' ? ` in ${prior.via === 'test' ? 'a test' : prior.via === 'daily' ? 'the daily challenge' : 'revision'}` : ''} · {prior.correct ? 'right' : 'wrong'}{attempts.length > 1 ? ` · ${attempts.length} attempts` : ''}</span>
              <button className="btn btn-line btn-sm" onClick={() => setRetrying(true)}><Icon name="repeat" size={14} />Try again</button>
            </div>
          )}

          <Stem q={q} />
          <div className={fresh ? 'just-checked' : undefined}>
            <Options q={q} picked={shownChoice} reveal={revealed} struck={struck} onPick={revealed ? undefined : setPicked} onStrike={revealed ? undefined : strike} />
          </div>

          {!revealed && (
            <div className="confbar">
              <div className="row wrap" style={{ gap: 10 }}>
                <span className="lbl">How sure?</span>
                <div className="seg">
                  {CONF.map(([c, label]) => (
                    <button key={c} className={conf === c ? 'on' : ''} onClick={() => setConf(conf === c ? null : c)}>{label}</button>
                  ))}
                </div>
              </div>
              <button className="btn btn-primary" disabled={picked === null} onClick={check}>Check answer</button>
            </div>
          )}

          {revealed && (
            <>
              {fresh && (
                <div className={`verdict ${correct ? 'ok' : 'no'}`}>
                  <Icon name={correct ? 'check' : 'x'} />
                  {correct ? 'Right.' : `Not this time. The answer is ${KEYS[q.answer]}.`}
                  {!correct && set.via !== 'daily' && <span className="mono" style={{ fontWeight: 400 }}>Added to revision</span>}
                  {fresh.xp > 0 && <span className="xp">+{fresh.xp} XP</span>}
                </div>
              )}
              <Explanation q={q} />
            </>
          )}

          {noting && (
            <div className="note-box">
              <textarea defaultValue={s.notes[q.id] ?? ''} placeholder="Your note: a mnemonic, a source, why the trap caught you" onBlur={(e) => actions.setNote(q.id, e.target.value)} aria-label="Your note" />
            </div>
          )}

          <div className="row between" style={{ marginTop: 16 }}>
            <span className="code">{revealed && attempts[0]?.ms ? `Took ${Math.round(attempts[0].ms / 1000)}s` : ''}</span>
            <button className="btn btn-ghost btn-sm" onClick={report}><Icon name="alert" size={14} />Report an error</button>
          </div>
        </article>

        <div className="player-nav">
          <button className="btn btn-line" disabled={index === 0} onClick={() => go(index - 1)}><Icon name="chevronLeft" size={18} />Previous</button>
          {index < set.questions.length - 1 ? (
            <button className={`btn ${revealed ? 'btn-primary' : 'btn-line'}`} onClick={() => go(index + 1)}>{revealed ? 'Next' : 'Skip'}<Icon name="chevronRight" size={18} /></button>
          ) : (
            <button className="btn btn-primary" onClick={finish}>Finish<Icon name="check" size={18} /></button>
          )}
        </div>
        <div className="hints">
          <span><span className="kbd">A</span>–<span className="kbd">D</span> choose</span>
          <span><span className="kbd">Shift</span>+<span className="kbd">A</span> strike out</span>
          <span><span className="kbd">1</span>–<span className="kbd">3</span> how sure</span>
          <span><span className="kbd">Enter</span> check, then next</span>
          <span><span className="kbd">B</span> bookmark</span>
        </div>
      </div>
    </div>
  );
}

type SetInfo = { title: string; questions: Question[]; back: { label: string; to: string } };

/** The end of a practice sitting: how it went, and the ones to try again. */
function Recap({ set, sitting, onAgain, onLeave }: { set: SetInfo; sitting: Map<string, { ok: boolean; xp: number }>; onAgain: () => void; onLeave: () => void }) {
  const rows = [...sitting.entries()];
  const right = rows.filter(([, r]) => r.ok).length;
  const missed = rows.filter(([, r]) => !r.ok).map(([id]) => id);
  const xp = rows.reduce((a, [, r]) => a + r.xp, 0);
  const acc = Math.round((right / rows.length) * 100);
  const retry = new URLSearchParams({ ids: missed.join(','), title: `${set.title}: missed`, back: set.back.to });
  const R = 44, C = 2 * Math.PI * R;
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <div className="page" style={{ maxWidth: 720 }}>
      <h1 className="sr">{set.title}: sitting complete</h1>
      <section className="card recap">
        <div className="recap-top topo">
          <div className="ring" style={{ width: 112, height: 112 }}>
            <svg width="112" height="112" viewBox="0 0 112 112" aria-hidden="true">
              <circle cx="56" cy="56" r={R} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="9" />
              <circle className="recap-arc" cx="56" cy="56" r={R} fill="none" stroke="var(--brass-300)" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - acc / 100)} style={{ '--c': C } as React.CSSProperties} />
            </svg>
            <div className="ring-in"><b>{acc}%</b><span>right</span></div>
          </div>
          <div>
            <span className="mono">Sitting complete</span>
            <h2>{set.title}</h2>
            <p>{rows.length === set.questions.length ? 'You went through the whole set.' : `You checked ${rows.length} of ${set.questions.length} here.`} {missed.length ? `${missed.length === 1 ? 'One is' : `${missed.length} are`} now in your revision queue.` : 'Not one missed.'}</p>
          </div>
        </div>
        <div className="recap-cells">
          <div><b className="num">{rows.length}</b><span>Checked</span></div>
          <div><b className="num" style={{ color: 'var(--green)' }}>{right}</b><span>Right</span></div>
          <div><b className="num" style={{ color: 'var(--red)' }}>{missed.length}</b><span>Missed</span></div>
          <div><b className="num">+{xp}</b><span>XP earned</span></div>
        </div>
        <div className="recap-actions">
          {missed.length > 0 && <Link className="btn btn-primary" replace to={`/play?${retry.toString()}`}><Icon name="repeat" size={17} />Retry {missed.length} missed</Link>}
          <button className="btn btn-line" onClick={onAgain}>Start the set again</button>
          <button className="btn btn-ghost" onClick={onLeave}>Done</button>
        </div>
      </section>
    </div>
  );
}
