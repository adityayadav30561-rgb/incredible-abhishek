import { Insignia } from '../components/Insignia';
import { Medal } from '../components/Medal';
import { medalStatus } from '../lib/medals';
import { fmt, RANKS, rankProgress } from '../lib/ranks';
import { useStore, XP } from '../lib/store';

export function Ranks() {
  const s = useStore();
  const { cur, next, pct } = rankProgress(s.xp);
  const medals = medalStatus(s);
  const earned = medals.filter((m) => m.earned).length;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Ranks & medals</h1>
          <p>Thirteen ranks on the CAPF ladder, Constable to Director General, and medals for the habits that clear the exam.</p>
        </div>
      </div>

      <section className="card rank-hero topo" style={{ marginBottom: 24 }}>
        <div className="rank-hero-badge"><Insignia rank={cur.id} size={84} /></div>
        <div style={{ minWidth: 0 }}>
          <div className="chips on-dark" style={{ marginTop: 0 }}><span className="tag num">Rank {cur.n} of {RANKS.length}</span>{cur.gazetted && <span className="tag due">Gazetted</span>}</div>
          <h2>{cur.name}</h2>
          <div className="xp-track" role="progressbar" aria-label={next ? `Progress to ${next.name}` : 'Top rank reached'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct * 100)}><i style={{ width: `${pct * 100}%` }} /></div>
          <div className="row between wrap" style={{ marginTop: 8 }}>
            <span className="mono">{fmt(s.xp)} XP</span>
            <span className="mono">{next ? `${fmt(next.xp - s.xp)} XP to ${next.name}` : 'The summit'}</span>
          </div>
        </div>
        {next && (
          <div className="rank-hero-next">
            <Insignia rank={next.id} size={40} dim />
            <span className="code">Next</span>
            <b>{next.abbr}</b>
          </div>
        )}
      </section>

      <div className="sec-head"><h2 style={{ fontSize: 24 }}>The ladder</h2></div>
      <div className="ladder" style={{ marginBottom: 30 }}>
        {RANKS.map((r) => {
          const reached = s.xp >= r.xp;
          return (
            <div key={r.id} className={`card rank-tile${r.id === cur.id ? ' now' : ''}${reached ? '' : ' locked'}`}>
              <Insignia rank={r.id} size={54} dim={!reached} />
              <b>{r.name}</b>
              <span className="mono">{r.xp ? `${fmt(r.xp)} XP` : 'Start'}</span>
              {r.id === 'ac' && <span className="gz">Gazetted from here</span>}
            </div>
          );
        })}
      </div>

      <div className="sec-head">
        <h2 style={{ fontSize: 24 }}>Medal cabinet</h2>
        <div className="chips" style={{ marginTop: 0 }}><span className="tag due num">{earned} of {medals.length} earned</span></div>
      </div>
      <div className="medals" style={{ marginBottom: 30 }}>
        {medals.map((m) => (
          <div key={m.id} className={`card medal${m.earned ? '' : ' locked'}`}>
            <Medal metal={m.metal} glyph={m.glyph} />
            <b>{m.name}</b>
            <p>{m.how}</p>
            {!m.earned && m.goal > 1 && (
              <div className="medal-prog">
                <div className="sbar" style={{ background: 'var(--sunk)', borderRadius: 2, height: 6 }}><i style={{ width: `${(m.current / m.goal) * 100}%`, background: 'var(--brass)' }} /></div>
                <span className="code">{fmt(m.current)} / {fmt(m.goal)}</span>
              </div>
            )}
            {m.earned && <div className="chips"><span className="tag due">Earned</span></div>}
          </div>
        ))}
      </div>

      <div className="sec-head"><h2 style={{ fontSize: 24 }}>How XP is earned</h2></div>
      <div className="card">
        <table className="chap-table">
          <tbody>
            <tr><td>First attempt at a question, right</td><td className="r num"><b>+{XP.correct}</b></td></tr>
            <tr><td>First attempt at a question, wrong</td><td className="r num"><b>+{XP.wrong}</b></td></tr>
            <tr><td>Finishing a test</td><td className="r num"><b>+{XP.test}</b></td></tr>
            <tr><td>Completing the daily challenge</td><td className="r num"><b>+{XP.daily}</b></td></tr>
            <tr><td>A revision question answered right</td><td className="r num"><b>+{XP.revision}</b></td></tr>
            <tr><td>Finishing a Paper 2 writing exercise</td><td className="r num"><b>+{XP.essay}</b></td></tr>
            <tr><td colSpan={2} className="muted" style={{ fontSize: 13.5 }}>Repeating a question earns nothing, so your rank reflects how much of the bank you have covered and revised.</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
