import { Link } from 'react-router';
import { Empty } from '../components/Empty';
import { byId, chapterName, subjectById } from '../content/bank';
import { Icon } from '../components/Icon';
import { BOX_DAYS, dueReviews, today, useStore, XP } from '../lib/store';
import { day } from '../lib/format';

/** When a question in each round comes back, from BOX_DAYS. */
const BOX_NAMES = ['', 'Next day', 'After 3 days', 'After a week', 'After 2 weeks', 'After a month'];

export function Revision() {
  const s = useStore();
  const due = dueReviews(s);
  const all = Object.entries(s.review).filter(([id]) => byId.has(id));
  const t = today();
  const byBox = [1, 2, 3, 4, 5].map((b) => all.filter(([, r]) => r.box === b).length);
  const upcoming = all.filter(([, r]) => r.due > t).sort((a, b) => a[1].due.localeCompare(b[1].due)).slice(0, 12);

  return (
    <div className="page" style={{ maxWidth: 980 }}>
      <div className="page-head">
        <div>
          <h1>Revision</h1>
          <p>Every question you get wrong comes back here: the next day, then after 3 days, a week, two weeks and a month, each time you get it right. Get it wrong and it starts over. Clear the fifth round and it is mastered.</p>
        </div>
      </div>

      <section className="brief topo brief-pad">
        <div className="row between wrap" style={{ gap: 20 }}>
          <div>
            <span className="b-label">Due today</span>
            <div className="b-big"><span className="stencil" style={{ fontSize: 72 }}>{due.length}</span><small>{due.length === 1 ? 'question' : 'questions'} · +{XP.revision} XP each when right</small></div>
          </div>
          {due.length > 0 ? (
            <Link className="btn btn-brass btn-lg" to={`/play?revision=1&ids=${due.join(',')}&q=${due[0]}`}>Start revision<Icon name="arrowRight" size={18} /></Link>
          ) : (
            <span className="mono" style={{ color: 'rgba(255,255,255,.7)' }}>Nothing due. Come back tomorrow.</span>
          )}
        </div>
        <div className="rounds">
          {byBox.map((n, i) => (
            <div key={i} style={{ padding: '10px 12px', borderRadius: 6, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.08)' }}>
              <span className="b-label">Round {i + 1}</span>
              <div className="stencil" style={{ fontSize: 30, marginTop: 4 }}>{n}</div>
              <span className="mono" style={{ color: 'rgba(255,255,255,.55)' }}>{BOX_NAMES[i + 1]}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="two section">
        <section>
          <div className="sec-head"><h2>Due now</h2></div>
          <div className="card q-list">
            {due.length === 0 && <Empty compact art="clear" title="Your queue is clear">Questions you get wrong land here the next day.</Empty>}
            {due.slice(0, 12).map((id) => {
              const q = byId.get(id)!;
              return (
                <Link key={id} to={`/play?revision=1&ids=${due.join(',')}&q=${id}`} className="q-row" style={{ gridTemplateColumns: '1fr auto' }}>
                  <div>
                    <p className="q-t">{q.text}</p>
                    <div className="q-meta"><span className="tag">{subjectById.get(q.subject)?.short} · {chapterName(q.subject, q.chapter)}</span><span className="tag">Round {s.review[id].box}</span></div>
                  </div>
                  <Icon name="chevronRight" />
                </Link>
              );
            })}
          </div>
        </section>
        <section>
          <div className="sec-head"><h2>Coming up</h2></div>
          <div className="card">
            {upcoming.length === 0 && <Empty compact art="calendar" title="Nothing scheduled yet">Each right answer moves a question to a later round.</Empty>}
            {upcoming.map(([id, r]) => {
              const q = byId.get(id)!;
              return (
                <div key={id} className="weak" style={{ display: 'grid' }}>
                  <span style={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{q.text}</span>
                  <div className="chips"><span className="tag">{subjectById.get(q.subject)?.short}</span><span className="tag fmt num">Round {r.box} of {BOX_DAYS.length - 1}</span></div>
                  <b className="num" style={{ fontSize: 14, fontFamily: 'var(--f-mono)' }}>{day(new Date(r.due).getTime())}</b>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
