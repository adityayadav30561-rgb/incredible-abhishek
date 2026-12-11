import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { prompts } from '../content/bank';
import { KIND_NAMES, type Kind } from '../content/writing';
import { Icon } from '../components/Icon';
import { day, duration } from '../lib/format';
import { actions, useStore } from '../lib/store';

export function Writing() {
  const s = useStore();
  const navigate = useNavigate();
  const [kind, setKind] = useState<Kind | ''>('');
  const [own, setOwn] = useState('');
  const [ownKind, setOwnKind] = useState<Kind>('essay');
  const kinds = (Object.keys(KIND_NAMES) as Kind[]).filter((k) => prompts.some((p) => p.kind === k));
  const shown = prompts.filter((p) => !kind || p.kind === kind);
  const drafts = Object.values(s.drafts).sort((a, b) => b.savedAt - a.savedAt);
  const done = drafts.filter((d) => d.done).length;

  const startOwn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!own.trim()) return;
    const id = `own-${Date.now().toString(36)}`;
    actions.saveDraft({ id, promptId: `own:${ownKind}`, title: own.trim(), text: '', startedAt: Date.now(), savedAt: Date.now(), seconds: 0, checks: [] });
    navigate(`/writing/${id}`);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Paper 2 writing</h1>
          <p>Paper 2 is 200 marks of essays, reports, arguments, précis and comprehension, written by hand in three hours. Practise against the clock here: word count, autosave, and the checklist an examiner marks against.</p>
        </div>
        <div className="row" style={{ gap: 18 }}>
          <div><b className="stencil num" style={{ fontSize: 40, lineHeight: 1 }}>{done}</b><div className="code">Finished</div></div>
          <div><b className="stencil num" style={{ fontSize: 40, lineHeight: 1 }}>{drafts.length - done}</b><div className="code">In draft</div></div>
        </div>
      </div>

      {drafts.length > 0 && (
        <section style={{ marginBottom: 26 }}>
          <div className="sec-head"><h2 style={{ fontSize: 24 }}>Your writing</h2></div>
          <div className="card">
            {drafts.slice(0, 8).map((d) => {
              const p = prompts.find((x) => x.id === d.promptId);
              const words = d.text.trim() ? d.text.trim().split(/\s+/).length : 0;
              return (
                <div key={d.id} className="list-row">
                  <div style={{ minWidth: 0 }}>
                    <h4 style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p?.title ?? d.title ?? 'Untitled'}</h4>
                    <span className="code">{d.done ? 'Finished' : 'Draft'} · {words} words · {duration(d.seconds)} · {day(d.savedAt)}</span>
                  </div>
                  <Link className={`btn btn-sm ${d.done ? 'btn-line' : 'btn-primary'}`} to={`/writing/${d.id}`}>{d.done ? 'Open' : 'Continue'}</Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="list-head">
        <h2 style={{ fontSize: 24 }}>Prompts</h2>
        <div className="seg" style={{ flexWrap: 'wrap' }}>
          <button className={kind === '' ? 'on' : ''} onClick={() => setKind('')}>All</button>
          {kinds.map((k) => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>{KIND_NAMES[k]}</button>)}
        </div>
      </div>
      <div className="prompt-grid" style={{ marginBottom: 26 }}>
        {shown.map((p) => {
          const d = s.drafts[p.id];
          return (
            <Link key={p.id} to={`/writing/${p.id}`} className="card prompt">
              <div className="row between">
                <span className="code">{KIND_NAMES[p.kind]}{p.year ? ` · ${p.year}` : p.sample ? ' · Sample' : ''}</span>
                {d && <span className="code" style={{ color: d.done ? 'var(--green)' : 'var(--brass-700)' }}>{d.done ? 'Finished' : 'Draft'}</span>}
              </div>
              <h3>{p.title}</h3>
              {p.brief && <p className="dim" style={{ fontSize: 14 }}>{p.brief.length > 140 ? `${p.brief.slice(0, 140)}…` : p.brief}</p>}
              <div className="row" style={{ gap: 14, marginTop: 'auto' }}>
                <span className="code"><Icon name="pen" size={13} /> {p.words} words</span>
                <span className="code"><Icon name="clock" size={13} /> {p.minutes} min</span>
              </div>
            </Link>
          );
        })}
      </div>

      <form className="card pad" onSubmit={startOwn}>
        <h3 style={{ marginBottom: 6 }}>Your own topic</h3>
        <p className="dim" style={{ fontSize: 14, marginBottom: 14 }}>Took a topic from a newspaper editorial or a class? Write it here with the same timer and checklist.</p>
        <div className="row wrap" style={{ gap: 10, alignItems: 'flex-end' }}>
          <label className="field" style={{ flex: '1 1 320px' }}>Topic
            <input value={own} onChange={(e) => setOwn(e.target.value)} placeholder="e.g. Drones and the changing face of border management" maxLength={160} />
          </label>
          <label className="field">Type
            <select value={ownKind} onChange={(e) => setOwnKind(e.target.value as Kind)}>
              {(Object.keys(KIND_NAMES) as Kind[]).map((k) => <option key={k} value={k}>{KIND_NAMES[k]}</option>)}
            </select>
          </label>
          <button className="btn btn-primary" disabled={!own.trim()}>Start writing</button>
        </div>
      </form>
    </div>
  );
}
