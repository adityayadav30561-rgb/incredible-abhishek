import { Link } from 'react-router';
import { Insignia } from '../components/Insignia';
import { fmt, RANKS, rankProgress } from '../lib/ranks';
import { useStore, XP } from '../lib/store';

export function Ranks() {
  const s = useStore();
  const { cur, next, pct } = rankProgress(s.xp);
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Ranks</h1>
          <p>Thirteen ranks on the CAPF ladder, Constable to Director General.</p>
        </div>
        <div className="row">
          <Link className="btn btn-line btn-sm" to="/leaderboard">Leaderboard</Link>
          <Link className="btn btn-line btn-sm" to="/duels">Duels</Link>
        </div>
      </div>

      <div className="card pad rank-card" style={{ marginBottom: 24 }}>
        <Insignia rank={cur.id} size={72} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="label">You are</div>
          <h2>{cur.name}</h2>
          <div className="bar yellow"><i style={{ width: `${pct * 100}%` }} /></div>
          <div className="next num">{fmt(s.xp)} XP{next ? ` · ${fmt(next.xp - s.xp)} more for ${next.name}` : ''}</div>
        </div>
      </div>

      <div className="ladder">
        {RANKS.map((r) => {
          const reached = s.xp >= r.xp;
          return (
            <div key={r.id} className={`card${r.id === cur.id ? ' now' : ''}`}>
              <Insignia rank={r.id} size={48} dim={!reached} />
              <b>{r.name}</b>
              <span className="num">{r.xp ? `${fmt(r.xp)} XP` : 'Start'}</span>
              {r.id === cur.id && <span className="tag">Current</span>}
              {r.gazetted && r.id === 'ac' && r.id !== cur.id && <span className="tag">Gazetted from here</span>}
            </div>
          );
        })}
      </div>

      <section className="section">
        <h2>Earning XP</h2>
        <div className="card">
          <div className="subj-row" style={{ gridTemplateColumns: '1fr auto' }}><span>First attempt at a question, answered right</span><b className="num">+{XP.correct}</b></div>
          <div className="subj-row" style={{ gridTemplateColumns: '1fr auto' }}><span>First attempt at a question, answered wrong</span><b className="num">+{XP.wrong}</b></div>
          <div className="subj-row" style={{ gridTemplateColumns: '1fr auto' }}><span>Finishing a test</span><b className="num">+{XP.test}</b></div>
          <div className="subj-row muted" style={{ gridTemplateColumns: '1fr', fontSize: 14 }}>Repeat attempts earn nothing, so XP shows how much of the bank you have covered.</div>
        </div>
      </section>
    </div>
  );
}
