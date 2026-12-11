import { useState } from 'react';
import { Insignia } from '../components/Insignia';
import { ProfileDialog } from '../components/ProfileDialog';
import { fmt, rankForXp } from '../lib/ranks';
import { useStore } from '../lib/store';

export function Leaderboard() {
  const s = useStore();
  const [scope, setScope] = useState<'global' | 'region'>('global');
  const [editing, setEditing] = useState(false);
  const rank = rankForXp(s.xp);
  const region = s.profile.state;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Leaderboard</h1>
          <p>Ranked by XP, across India and within your state.</p>
        </div>
        <div className="seg">
          <button className={scope === 'global' ? 'on' : ''} onClick={() => setScope('global')}>All India</button>
          <button className={scope === 'region' ? 'on' : ''} onClick={() => setScope('region')}>{region || 'Your state'}</button>
        </div>
      </div>

      <div className="notice">
        <b>The boards open when accounts launch.</b> Until then only your own row shows. The XP you earn now carries over.
      </div>

      {scope === 'region' && !region ? (
        <div className="card empty">
          <h3>Choose your state</h3>
          <p>Your state decides which regional board you appear on.</p>
          <button className="btn btn-primary" onClick={() => setEditing(true)}>Set your state</button>
        </div>
      ) : (
        <div className="card" style={{ overflow: 'hidden' }}>
          <table className="board">
            <thead>
              <tr><th style={{ width: 64 }}>#</th><th>Name</th><th>Rank</th><th className="r">XP</th></tr>
            </thead>
            <tbody>
              <tr className="you">
                <td className="num">–</td>
                <td><b>{s.profile.name || 'You'}</b>{region && <div className="muted" style={{ fontSize: 12.5 }}>{region}</div>}</td>
                <td><span className="row" style={{ gap: 8 }}><Insignia rank={rank.id} size={16} />{rank.abbr}</span></td>
                <td className="r num"><b>{fmt(s.xp)}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {editing && <ProfileDialog onClose={() => setEditing(false)} />}
    </div>
  );
}
