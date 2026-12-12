import { useState } from 'react';
import { Link } from 'react-router';
import { Empty } from '../components/Empty';
import { Icon } from '../components/Icon';
import { Insignia } from '../components/Insignia';
import { day, pct } from '../lib/format';
import { fmt, rankForXp } from '../lib/ranks';
import { bestStreak, scoreTest, useStore } from '../lib/store';

export function Leaderboard() {
  const s = useStore();
  const [scope, setScope] = useState<'india' | 'state'>('india');
  const rank = rankForXp(s.xp);
  const region = s.profile.state;

  const tests = Object.values(s.tests).filter((t) => t.submittedAt && t.questionIds.length >= 10);
  const bestTest = tests.map((t) => ({ t, p: pct(Math.max(0, scoreTest(t).score), scoreTest(t).max) })).sort((a, b) => b.p - a.p)[0];
  const dailyBest = Object.entries(s.daily).filter(([, d]) => d.done).length;
  const answered = Object.keys(s.attempts).length;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Leaderboard</h1>
          <p>Ranked by XP across India and within your state.</p>
        </div>
        <div className="seg">
          <button className={scope === 'india' ? 'on' : ''} onClick={() => setScope('india')}>All India</button>
          <button className={scope === 'state' ? 'on' : ''} onClick={() => setScope('state')}>{region || 'Your state'}</button>
        </div>
      </div>

      <div className="notice" style={{ marginBottom: 20 }}>
        <Icon name="info" size={18} />
        <div><b>The boards fill when sign-in launches.</b> Until then only your own row shows, and the XP you earn now carries over. To compete today, send someone a <Link to="/duels" style={{ textDecoration: 'underline' }}>duel link</Link>.</div>
      </div>

      <div className="podium" aria-hidden>
        {[2, 1, 3].map((n) => (
          <div key={n}>
            <span className="stencil">{n}</span>
            <span className="code">Open</span>
          </div>
        ))}
      </div>

      {scope === 'state' && !region ? (
        <Empty card art="podium" title="Choose your state" action={<Link className="btn btn-primary" to="/settings">Set it in settings</Link>}>
          Your state decides which regional board you appear on.
        </Empty>
      ) : (
        <div className="card" style={{ overflowX: 'auto', marginBottom: 26 }}>
          <table className="board">
            <thead><tr><th style={{ width: 64 }}>#</th><th>Name</th><th>Rank</th><th className="r">XP</th></tr></thead>
            <tbody>
              <tr className="you">
                <td className="num">–</td>
                <td><b>{s.profile.name || 'You'}</b>{region && <div className="muted" style={{ fontSize: 12.5 }}>{region}</div>}</td>
                <td><span className="row" style={{ gap: 8 }}><Insignia rank={rank.id} size={20} />{rank.abbr}</span></td>
                <td className="r num"><b>{fmt(s.xp)}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="sec-head"><h2 style={{ fontSize: 24 }}>Personal records</h2></div>
      <div className="card stat-strip">
        <div><b className="num">{fmt(answered)}</b><span>Questions covered</span></div>
        <div><b className="num">{bestStreak(s.days)}</b><span>Longest streak, days</span></div>
        <div><b className="num">{bestTest ? `${bestTest.p}%` : '—'}</b><span>{bestTest ? `Best test · ${day(bestTest.t.submittedAt!)}` : 'Best test (10+ Qs)'}</span></div>
        <div><b className="num">{dailyBest}</b><span>Daily challenges done</span></div>
        <div><b className="num">{fmt(s.xp)}</b><span>Total XP</span></div>
      </div>
    </div>
  );
}
