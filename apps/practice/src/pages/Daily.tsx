import { Link } from 'react-router';
import { byId, chapterName, dailyIds, subjectById } from '../content/bank';
import { Icon } from '../components/Icon';
import { addDays, today, useStore, XP } from '../lib/store';

export function Daily() {
  const s = useStore();
  const t = today();
  const ids = dailyIds(t);
  const d = s.daily[t];
  const answered = ids.filter((id) => d?.answers[id] !== undefined);
  const right = answered.filter((id) => d!.answers[id] === byId.get(id)?.answer).length;
  const next = ids.find((id) => d?.answers[id] === undefined);
  const week = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const doneCount = Object.values(s.daily).filter((x) => x.done).length;

  return (
    <div className="page" style={{ maxWidth: 900 }}>
      <div className="page-head">
        <div>
          <h1>Daily challenge</h1>
          <p>Ten questions picked for the date, the same set for every student. Finish all ten for {XP.daily} bonus XP. A new set arrives at midnight.</p>
        </div>
      </div>

      <section className="brief topo brief-pad">
        <div className="row between wrap" style={{ gap: 20 }}>
          <div>
            <span className="b-label">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <div className="b-big" style={{ marginTop: 8 }}>
              <span className="stencil" style={{ fontSize: 72 }}>{d?.done ? right : answered.length}</span>
              <small>{d?.done ? `right out of ${ids.length}` : `of ${ids.length} answered`}</small>
            </div>
            <ol className="dc-pips" aria-label={`${answered.length} of ${ids.length} answered, ${right} right`}>
              {ids.map((id, i) => {
                const v = d?.answers[id];
                const st = v === undefined ? '' : v === byId.get(id)?.answer ? 'ok' : 'no';
                return <li key={id} className={st} title={`Question ${i + 1}: ${st === 'ok' ? 'right' : st === 'no' ? 'wrong' : 'not answered'}`} />;
              })}
            </ol>
          </div>
          {next ? (
            <Link className="btn btn-brass btn-lg" to={`/play?daily=${t}&q=${next}`}>{answered.length ? 'Continue' : 'Start today\'s ten'}<Icon name="arrowRight" size={18} /></Link>
          ) : (
            <Link className="btn btn-brass btn-lg" to={`/play?daily=${t}&q=${ids[0]}`}>Review answers</Link>
          )}
        </div>
        <div className="row wrap" style={{ gap: 8, marginTop: 22 }}>
          {week.map((k) => {
            const x = s.daily[k];
            const [y, m, dd] = k.split('-').map(Number);
            const label = new Date(y, m - 1, dd).toLocaleDateString('en-IN', { weekday: 'short' });
            const past = k !== t && x && Object.keys(x.answers).length > 0;
            const cell = { display: 'grid', justifyItems: 'center', gap: 6, color: 'inherit', textDecoration: 'none' } as const;
            const inner = (
              <>
                <span className={`bub ${x?.done ? 'correct' : ''}`} style={{ width: 30, height: 30, borderColor: k === t ? 'var(--brass)' : 'rgba(255,255,255,.25)' }}>
                  {x?.done && <Icon name="check" size={14} stroke={3} />}
                </span>
                <span style={{ fontSize: 12.5, color: 'rgba(255,255,255,.6)' }}>{label}</span>
              </>
            );
            return past
              ? <Link key={k} to={`/play?daily=${k}&q=${dailyIds(k)[0]}`} title="Review that day" style={cell}>{inner}</Link>
              : <div key={k} style={cell}>{inner}</div>;
          })}
          <span style={{ marginLeft: 'auto', alignSelf: 'center', fontSize: 13, color: 'rgba(255,255,255,.65)' }}>{doneCount} completed in all</span>
        </div>
      </section>

      <section className="section">
        <div className="sec-head"><h2>Today's set</h2></div>
        <div className="card q-list">
          {ids.map((id, i) => {
            const q = byId.get(id)!;
            const a = d?.answers[id];
            const st = a === undefined ? 'new' : a === q.answer ? 'correct' : 'wrong';
            return (
              <Link key={id} to={`/play?daily=${t}&q=${id}`} className="q-row">
                <span className="qn">#{i + 1}</span>
                <div>
                  <p className="q-t">{q.text}</p>
                  <div className="q-meta"><span className="tag">{subjectById.get(q.subject)?.short} · {chapterName(q.subject, q.chapter)}</span></div>
                </div>
                <div className="end">
                  <span className={`bub ${st}`}>{st === 'correct' && <Icon name="check" size={12} stroke={3} />}{st === 'wrong' && <Icon name="x" size={12} stroke={3} />}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
