import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { byId, filterQuestions, subjectById } from '../content/bank';
import { subjects } from '../content/taxonomy';
import { Icon } from '../components/Icon';
import { Explanation, KEYS, Options, Stem } from '../components/QuestionView';
import { actions, useStore } from '../lib/store';
import { ignoreShortcut } from '../lib/keys';
import { toast } from '../lib/toast';

const PER_Q = 30;
type Player = { name: string; answers: Record<string, number>; ms: number; score: number };
type Challenge = { i: string[]; n: string; s: number; t: number; sub?: string };
type Phase = { at: 'setup' } | { at: 'play'; who: number } | { at: 'handover'; who: number } | { at: 'result' };

const encode = (c: Challenge) => btoa(unescape(encodeURIComponent(JSON.stringify(c)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function decode(code: string): Challenge | null {
  try {
    const c = JSON.parse(decodeURIComponent(escape(atob(code.replace(/-/g, '+').replace(/_/g, '/')))));
    if (!Array.isArray(c.i) || typeof c.s !== 'number') return null;
    const ids = (c.i as string[]).filter((id) => byId.has(id));
    return ids.length ? { ...c, i: ids } : null;
  } catch { return null; }
}
function pickSet(subject: string, n = 10) {
  const pool = filterQuestions(subject ? { subject: [subject] } : {});
  const a = [...pool];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n).map((q) => q.id);
}
function linkFor(code: string) {
  const base = import.meta.env.BASE_URL;
  return base !== '/' ? `${location.origin}${base}#/duels?c=${code}` : `${location.origin}/duels?c=${code}`;
}

export function Duels() {
  const s = useStore();
  const [params, setParams] = useSearchParams();
  const incoming = useMemo(() => (params.get('c') ? decode(params.get('c')!) : null), [params]);
  const [mode, setMode] = useState<'link' | 'local'>('link');
  const [subject, setSubject] = useState('');
  const [names, setNames] = useState([s.profile.name || 'You', 'Friend']);
  const [ids, setIds] = useState<string[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [phase, setPhase] = useState<Phase>({ at: 'setup' });

  const begin = () => {
    const set = incoming ? incoming.i : pickSet(subject);
    if (!set.length) { toast('No questions for that subject yet'); return; }
    setIds(set);
    const me = s.profile.name || 'You';
    setPlayers(mode === 'local' && !incoming
      ? names.map((n) => ({ name: n.trim() || 'Player', answers: {}, ms: 0, score: 0 }))
      : [{ name: me, answers: {}, ms: 0, score: 0 }]);
    setPhase({ at: 'play', who: 0 });
  };

  const done = (who: number, p: Player) => {
    const next = players.map((x, i) => (i === who ? p : x));
    setPlayers(next);
    // Only the device owner's answers (player one) are kept as practice attempts.
    if (who === 0) for (const [id, c] of Object.entries(p.answers)) actions.answer(id, c, { via: 'practice' });
    if (who + 1 < next.length) setPhase({ at: 'handover', who: who + 1 });
    else setPhase({ at: 'result' });
  };

  const reset = () => { setPhase({ at: 'setup' }); setPlayers([]); setIds([]); if (incoming) setParams({}); };

  if (phase.at === 'play') return <DuelRun key={phase.who} ids={ids} player={players[phase.who]} onDone={(p) => done(phase.who, p)} />;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Duels</h1>
          <p>Ten questions, thirty seconds each, same set for both sides. Most right wins; the faster total time breaks a tie.</p>
        </div>
      </div>

      {phase.at === 'handover' && (
        <div className="card pad duel-hand brackets">
          <span className="code">Round two</span>
          <h2>Pass the device to {players[phase.who].name}</h2>
          <p className="dim">{players[0].name} has finished. No peeking at the score until both have played.</p>
          <button className="btn btn-primary btn-lg" onClick={() => setPhase({ at: 'play', who: phase.who })}>{players[phase.who].name}, start<Icon name="arrowRight" size={18} /></button>
        </div>
      )}

      {phase.at === 'result' && <DuelResult ids={ids} players={players} challenge={incoming} subject={incoming?.sub ?? subject} onAgain={reset} />}

      {phase.at === 'setup' && incoming && (
        <div className="card pad duel-hand brackets">
          <div className="chips" style={{ marginTop: 0 }}><span className="tag due">Challenge received</span>{incoming.sub && <span className="tag">{subjectById.get(incoming.sub)?.name}</span>}</div>
          <h2>{incoming.n} scored {incoming.s} out of {incoming.i.length}</h2>
          <p className="dim">Same {incoming.i.length} questions, {PER_Q} seconds each. Beat {incoming.s}, or match it faster than {Math.round(incoming.t / 1000)} seconds.</p>
          <button className="btn btn-primary btn-lg" onClick={begin}>Accept the challenge<Icon name="swords" size={18} /></button>
        </div>
      )}

      {phase.at === 'setup' && !incoming && (
        <div className="duel-setup">
          <div className="card pad">
            <div className="seg" style={{ marginBottom: 18 }}>
              <button className={mode === 'link' ? 'on' : ''} onClick={() => setMode('link')}>Challenge by link</button>
              <button className={mode === 'local' ? 'on' : ''} onClick={() => setMode('local')}>Two players, one phone</button>
            </div>
            <p className="dim" style={{ marginBottom: 16, fontSize: 14.5 }}>
              {mode === 'link'
                ? 'Play your ten, then send the link on WhatsApp or Telegram. Your friend gets the same questions and sees your score to beat.'
                : 'Sitting with a study partner? Each of you plays the same ten in turn on this device.'}
            </p>
            <label className="field" style={{ marginBottom: 14 }}>Subject
              <select value={subject} onChange={(e) => setSubject(e.target.value)}>
                <option value="">Mixed, all subjects</option>
                {subjects.map((x) => <option key={x.id} value={x.id} disabled={!filterQuestions({ subject: [x.id] }).length}>{x.name}</option>)}
              </select>
            </label>
            {mode === 'local' && (
              <div className="form-row" style={{ marginBottom: 14 }}>
                {names.map((n, i) => (
                  <label key={i} className="field">Player {i + 1}
                    <input value={n} maxLength={24} onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))} />
                  </label>
                ))}
              </div>
            )}
            <button className="btn btn-primary btn-lg" onClick={begin}><Icon name="swords" size={18} />Start the duel</button>
          </div>
          <div className="duel-steps">
            <div className="card pad"><span className="stencil">1</span><div><h2 className="h4">Same ten</h2><p>Both sides answer the same questions in the same order.</p></div></div>
            <div className="card pad"><span className="stencil">2</span><div><h2 className="h4">Thirty seconds</h2><p>The clock moves you on. A blank costs nothing but scores nothing.</p></div></div>
            <div className="card pad"><span className="stencil">3</span><div><h2 className="h4">Answers after</h2><p>Both see every answer and explanation once the duel ends.</p></div></div>
          </div>
        </div>
      )}
    </div>
  );
}

function DuelRun({ ids, player, onDone }: { ids: string[]; player: Player; onDone: (p: Player) => void }) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [left, setLeft] = useState(PER_Q);
  const [picked, setPicked] = useState<number | null>(null);
  const total = useRef(0);
  const shownAt = useRef(Date.now());
  const q = byId.get(ids[i])!;

  const advance = (choice: number | null) => {
    total.current += Math.min(PER_Q * 1000, Date.now() - shownAt.current);
    const next = choice === null ? answers : { ...answers, [q.id]: choice };
    setAnswers(next);
    if (i + 1 >= ids.length) {
      const score = ids.filter((id) => next[id] === byId.get(id)?.answer).length;
      onDone({ ...player, answers: next, ms: total.current, score });
      return;
    }
    setI(i + 1); setPicked(null); setLeft(PER_Q); shownAt.current = Date.now();
  };

  // Time left is read from the clock, not counted down: a background tab's timers slow to
  // once a minute, which would otherwise give extra time to look an answer up elsewhere.
  useEffect(() => {
    const tick = () => setLeft(PER_Q - Math.floor((Date.now() - shownAt.current) / 1000));
    const t = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); };
  }, [i]);
  useEffect(() => { if (left <= 0) advance(picked); }); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (ignoreShortcut(e)) return;
      const k = KEYS.indexOf(e.key.toUpperCase());
      if (k >= 0 && k < q.options.length) setPicked(k);
      else if (e.key === 'Enter' && picked !== null) advance(picked);
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); };
  });

  return (
    <div className="hall">
      <header className="hall-bar">
        <div>
          <span className="code">{player.name} · question {i + 1} of {ids.length}</span>
          <h1>Duel</h1>
        </div>
        <div className={`timer${left <= 10 ? ' low' : ''}`} role="timer"><Icon name="clock" size={18} />0:{String(Math.max(0, left)).padStart(2, '0')}</div>
      </header>
      <div className="duel-clock"><i style={{ width: `${(Math.max(0, left) / PER_Q) * 100}%` }} /></div>
      <div className="player" style={{ padding: '22px clamp(14px, 3vw, 28px) 60px' }}>
        <div className="card qcard">
          <Stem q={q} />
          <Options q={q} picked={picked} reveal={false} onPick={setPicked} />
          <div className="player-nav" style={{ marginTop: 18 }}>
            <button className="btn btn-ghost" onClick={() => advance(null)}>Skip</button>
            <button className="btn btn-primary" disabled={picked === null} onClick={() => advance(picked)}>Lock answer<Icon name="arrowRight" size={18} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DuelResult({ ids, players, challenge, subject, onAgain }: { ids: string[]; players: Player[]; challenge: Challenge | null; subject: string; onAgain: () => void }) {
  const [open, setOpen] = useState(false);
  const rows: { name: string; score: number; ms: number }[] = challenge ? [players[0], { name: challenge.n, score: challenge.s, ms: challenge.t }] : players;
  const versus = rows.length > 1;
  const winner = versus ? [...rows].sort((a, b) => b.score - a.score || a.ms - b.ms)[0] : null;
  const tie = versus && rows[0].score === rows[1].score && rows[0].ms === rows[1].ms;
  const me = players[0];
  const code = !challenge && players.length === 1 ? encode({ i: ids, n: me.name, s: me.score, t: me.ms, sub: subject || undefined }) : '';
  const link = code ? linkFor(code) : '';
  const share = async () => {
    const text = `I scored ${me.score}/${ids.length} in a CAPF AC duel. Beat me:`;
    if (navigator.share) { try { await navigator.share({ title: 'CAPF AC duel', text, url: link }); return; } catch { /* fall back */ } }
    await navigator.clipboard?.writeText(`${text} ${link}`);
    toast('Link copied');
  };

  return (
    <>
      <section className="card duel-result topo">
        {versus ? (
          <>
            <span className="code">{tie ? 'Dead heat' : `${winner!.name} wins`}</span>
            <div className="duel-vs">
              {rows.map((r, k) => (
                <div key={k} className={winner === r && !tie ? 'win' : ''}>
                  <b className="stencil">{r.score}</b>
                  <span>{r.name}</span>
                  <span className="mono">{Math.round(r.ms / 1000)}s total</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <span className="code">Your score to beat</span>
            <div className="duel-vs"><div><b className="stencil">{me.score}</b><span>out of {ids.length}</span><span className="mono">{Math.round(me.ms / 1000)}s total</span></div></div>
          </>
        )}
        <div className="row wrap" style={{ gap: 10, justifyContent: 'center', marginTop: 18 }}>
          {link && <button className="btn btn-brass" onClick={share}><Icon name="share" size={17} />Send the challenge</button>}
          <button className="btn btn-line" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'See'} answers</button>
          <button className="btn btn-ghost" onClick={onAgain} style={{ color: 'inherit' }}>New duel</button>
        </div>
      </section>
      {open && (
        <div className="stack" style={{ marginTop: 16 }}>
          {ids.map((id, k) => {
            const q = byId.get(id)!;
            return (
              <div key={id} className="card qcard">
                <div className="chips" style={{ marginTop: 0 }}>
                  <span className="tag num">Q{k + 1}</span>
                  {players.length > 1 && players.map((p, pi) => {
                    const a = p.answers[id];
                    return <span key={pi} className={`tag${a === undefined ? ' fmt' : a === q.answer ? ' ok' : ' miss'}`}>{p.name}: {a !== undefined ? KEYS[a] : '—'}</span>;
                  })}
                </div>
                <div style={{ marginTop: 10 }}><Stem q={q} /></div>
                <Options q={q} picked={players[0].answers[id]} reveal />
                <Explanation q={q} />
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
