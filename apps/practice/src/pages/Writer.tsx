import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { prompts } from '../content/bank';
import { KIND_NAMES, RUBRIC, textStats, type Kind } from '../content/writing';
import { Icon } from '../components/Icon';
import { clock } from '../lib/format';
import { actions, getState, useStore, type Draft, ESSAY_BONUS_WORDS } from '../lib/store';
import { toast } from '../lib/toast';

export function Writer() {
  const { id = '' } = useParams();
  const s = useStore();
  const navigate = useNavigate();
  const prompt = prompts.find((p) => p.id === id);
  const existing = s.drafts[id];
  const own = !prompt && existing;
  const kind: Kind | undefined = prompt?.kind ?? (existing?.promptId.startsWith('own:') ? (existing.promptId.slice(4) as Kind) : undefined);
  const title = prompt?.title ?? existing?.title ?? '';
  const target = prompt?.words ?? (kind === 'essay' ? 600 : kind === 'precis' ? 150 : 250);
  const minutes = prompt?.minutes ?? (kind === 'essay' ? 45 : 20);

  const [text, setText] = useState(existing?.text ?? '');
  const [seconds, setSeconds] = useState(existing?.seconds ?? 0);
  const [running, setRunning] = useState(false);
  const [saved, setSaved] = useState(true);
  const lastType = useRef(0);
  const draftRef = useRef<Draft | null>(null);

  draftRef.current = {
    id,
    promptId: prompt?.id ?? existing?.promptId ?? '',
    title: own ? existing.title : undefined,
    text,
    startedAt: existing?.startedAt ?? Date.now(),
    savedAt: Date.now(),
    seconds,
    checks: existing?.checks ?? [],
    done: existing?.done,
  };

  // The clock runs while you are typing (pauses after two idle minutes), or when started by hand.
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (running || Date.now() - lastType.current < 120000) setSeconds((x) => x + 1);
    }, 1000);
    return () => { clearInterval(t); };
  }, [running]);

  // Autosave two seconds after the last keystroke (not reset by the clock's tick), and on
  // leaving the page, hiding the tab or closing it.
  useEffect(() => {
    if (saved) return;
    const t = setTimeout(save, 2000);
    return () => { clearTimeout(t); };
  }, [saved, text]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const flush = () => { if (draftRef.current && (draftRef.current.text || getState().drafts[id])) actions.saveDraft({ ...draftRef.current, savedAt: Date.now() }); };
    const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onHide);
    return () => { window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', onHide); flush(); };
  }, [id]);

  if (!prompt && !existing) return <Navigate to="/writing" replace />;

  function save() {
    if (!draftRef.current) return;
    if (!draftRef.current.text && !getState().drafts[id]) { setSaved(true); return; }
    actions.saveDraft({ ...draftRef.current, savedAt: Date.now() });
    setSaved(true);
  }
  const onType = (v: string) => { setText(v); setSaved(false); lastType.current = Date.now(); };
  const toggleCheck = (c: string) => {
    const d = draftRef.current!;
    actions.saveDraft({ ...d, checks: d.checks.includes(c) ? d.checks.filter((x) => x !== c) : [...d.checks, c] });
  };
  const finish = () => {
    const d = draftRef.current!;
    const first = !d.done;
    const xp = actions.saveDraft({ ...d, done: !d.done });
    setRunning(false);
    if (first) toast(xp || existing?.rewarded ? 'Marked as finished' : `Marked as finished. Answers of ${ESSAY_BONUS_WORDS} words or more earn XP.`, xp || undefined);
  };
  const startOver = () => {
    if (!confirm('Clear this answer and start again? The current text will be lost.')) return;
    setText(''); setSeconds(0); setSaved(false);
    actions.saveDraft({ ...draftRef.current!, text: '', seconds: 0, checks: [], done: false, startedAt: Date.now() });
  };
  const remove = () => {
    if (!confirm('Delete this piece of writing?')) return;
    actions.deleteDraft(id);
    navigate('/writing');
  };
  const download = () => {
    const blob = new Blob([`${title}\n\n${text}\n\n(${st.words} words, ${clock(seconds)})\n`], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${title.slice(0, 40).replace(/[^\w]+/g, '-').toLowerCase() || 'writing'}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const st = textStats(text);
  const left = minutes * 60 - seconds;
  const ratio = st.words / target;
  const checks = existing?.checks ?? [];
  const rubric = kind ? RUBRIC[kind] : [];
  const done = !!existing?.done;

  return (
    <div className="page">
      <div className="page-head" style={{ marginBottom: 18 }}>
        <div style={{ maxWidth: 820 }}>
          <Link to="/writing" className="code" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="chevronLeft" size={14} />Paper 2 writing</Link>
          <div className="chips" style={{ marginTop: 14 }}>
            <span className="tag">{kind ? KIND_NAMES[kind] : 'Writing'}</span>
            <span className="tag fmt num"><Icon name="pen" size={12} />{target} words</span>
            <span className="tag fmt num"><Icon name="clock" size={12} />{minutes} min</span>
          </div>
          <h2 style={{ marginTop: 6, fontSize: 30, textTransform: 'none', fontFamily: 'var(--f-body)', fontWeight: 600, lineHeight: 1.3 }}>{title}</h2>
          {prompt?.brief && <p style={{ whiteSpace: 'pre-line' }}>{prompt.brief}</p>}
        </div>
      </div>

      <div className="writer">
        <div className="card paper-sheet">
          <textarea value={text} onChange={(e) => onType(e.target.value)} onBlur={save} placeholder="Start writing. Leave a blank line between paragraphs." spellCheck aria-label="Your answer" readOnly={done} />
        </div>
        <aside className="side-panel">
          <div className="card pad">
            <div className="row between" style={{ alignItems: 'flex-end' }}>
              <div>
                <span className="code">Words</span>
                <div className="wc num" style={{ color: ratio > 1.1 ? 'var(--red)' : undefined }}>{st.words}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span className="code">{left >= 0 ? 'Time left' : 'Over time'}</span>
                <div className="wc num" style={{ fontSize: 32, color: left < 0 ? 'var(--red)' : undefined }}>{clock(Math.abs(left))}</div>
              </div>
            </div>
            <div className="sbar" style={{ marginTop: 12, background: 'var(--sunk)', borderRadius: 2 }} aria-label={`${Math.round(ratio * 100)}% of the word target`}>
              <i style={{ width: `${Math.min(100, ratio * 100)}%`, background: ratio > 1.1 ? 'var(--red)' : ratio >= 0.9 ? 'var(--green)' : 'var(--brass)' }} />
            </div>
            <p className="code" style={{ marginTop: 8 }}>{ratio < 0.9 ? `${target - st.words} to go` : ratio <= 1.1 ? 'Within the limit' : `${st.words - target} over; cut it down`}</p>
            <div className="row" style={{ gap: 8, marginTop: 14 }}>
              <button className="btn btn-line btn-sm" style={{ flex: 1 }} onClick={() => setRunning(!running)} disabled={done}>
                <Icon name={running ? 'clock' : 'play'} size={15} />{running ? 'Pause clock' : 'Run clock'}
              </button>
              <span className="code" style={{ alignSelf: 'center' }}>{saved ? 'Saved' : 'Saving…'}</span>
            </div>
          </div>

          <div className="card pad">
            <h4 style={{ marginBottom: 10 }}>Read it back</h4>
            <div className="kv" style={{ gridTemplateColumns: '1fr 1fr', border: '1px solid var(--line)', borderRadius: 'var(--r)', overflow: 'hidden' }}>
              <div><b className="num">{st.paragraphs}</b><span>Paragraphs</span></div>
              <div><b className="num">{st.sentences}</b><span>Sentences</span></div>
              <div><b className="num" style={{ color: st.avgSentence > 25 ? 'var(--red)' : undefined }}>{st.avgSentence || '—'}</b><span>Words a sentence</span></div>
              <div><b className="num">{st.long}</b><span>Over 30 words</span></div>
            </div>
            {st.repeated.length > 0 && (
              <p style={{ fontSize: 13, marginTop: 10 }} className="dim">Used a lot: {st.repeated.map(([w, n]) => `${w} (${n})`).join(', ')}. Vary a few.</p>
            )}
          </div>

          {rubric.length > 0 && (
            <div className="card pad">
              <h4 style={{ marginBottom: 10 }}>Examiner’s checklist</h4>
              <div className="stack" style={{ gap: 9 }}>
                {rubric.map((c) => (
                  <label key={c} className="check" style={{ alignItems: 'flex-start', fontSize: 13.5 }}>
                    <input type="checkbox" checked={checks.includes(c)} onChange={() => toggleCheck(c)} style={{ marginTop: 2 }} />{c}
                  </label>
                ))}
              </div>
              <p className="code" style={{ marginTop: 12 }}>{checks.filter((c) => rubric.includes(c)).length} of {rubric.length} met</p>
            </div>
          )}

          <button className={`btn ${done ? 'btn-line' : 'btn-primary'}`} onClick={finish} disabled={!st.words}>
            <Icon name="check" size={17} />{done ? 'Reopen to edit' : 'Mark as finished'}
          </button>
          <div className="row" style={{ gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-ghost btn-sm" onClick={download} disabled={!st.words}><Icon name="download" size={15} />Download</button>
            <button className="btn btn-ghost btn-sm" onClick={() => { navigator.clipboard?.writeText(`${title}\n\n${text}`); toast('Copied'); }} disabled={!st.words}>Copy</button>
            {own ? <button className="btn btn-ghost btn-sm" onClick={remove}>Delete</button> : <button className="btn btn-ghost btn-sm" onClick={startOver} disabled={!text}>Start over</button>}
          </div>
        </aside>
      </div>
    </div>
  );
}
