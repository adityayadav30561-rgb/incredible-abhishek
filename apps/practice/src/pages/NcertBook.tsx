import { Link, Navigate, useParams } from 'react-router';
import { StackBar } from '../components/Charts';
import { Empty } from '../components/Empty';
import { Icon } from '../components/Icon';
import { ncertById, ncertChapters } from '../content/bank';
import { pct } from '../lib/format';
import { statusOf, useStore } from '../lib/store';

/** One NCERT book: its chapters in order, each opening its questions, with progress. */
export function NcertBook() {
  const { book = '' } = useParams();
  const s = useStore();
  const b = ncertById.get(book);
  if (!b) return <Navigate to="/bank?view=ncert" replace />;
  const chapters = ncertChapters(b.id).map((c) => {
    let right = 0, wrong = 0;
    for (const q of c.questions) {
      const x = statusOf(s, q.id);
      if (x === 'correct') right++;
      else if (x === 'wrong') wrong++;
    }
    return { ...c, right, wrong, done: right + wrong, next: c.questions.find((q) => statusOf(s, q.id) === 'new') ?? c.questions[0] };
  });
  const all = chapters.flatMap((c) => c.questions);
  const done = chapters.reduce((n, c) => n + c.done, 0);
  const right = chapters.reduce((n, c) => n + c.right, 0);
  const first = all.find((q) => statusOf(s, q.id) === 'new') ?? all[0];

  return (
    <div className="page">
      <div className="crumbs" style={{ marginBottom: 10 }}>
        <Link to="/bank">Question bank</Link><span>/</span><Link to="/bank?view=ncert">NCERT</Link><span>/</span><span>Class {b.cls}</span>
      </div>
      <div className="page-head" style={{ marginBottom: 18 }}>
        <div>
          <h1>{b.title}</h1>
          <p className="num">Class {b.cls} · {b.area}{all.length ? ` · ${all.length} ${all.length === 1 ? 'question' : 'questions'} across ${chapters.length} ${chapters.length === 1 ? 'chapter' : 'chapters'}` : ''}</p>
        </div>
        {first && (
          <div className="row wrap">
            <Link className="btn btn-line" to={`/tests?tab=custom&ncert=${b.id}`}><Icon name="clock" size={16} />Make a test</Link>
            <Link className="btn btn-primary" to={`/play?ncert=${b.id}&q=${first.id}`}><Icon name="play" size={16} />Practise the book</Link>
          </div>
        )}
      </div>

      {all.length ? (
        <>
          <div className="card stat-strip subj-strip">
            <div><b className="num">{all.length}</b><span>Questions</span></div>
            <div><b className="num">{chapters.length}</b><span>Chapters</span></div>
            <div><b className="num">{done}</b><span>Answered</span></div>
            <div><b className="num">{done ? `${pct(right, done)}%` : '–'}</b><span>Accuracy</span></div>
          </div>
          <section className="section">
            <div className="sec-head"><h2>Chapters</h2></div>
            <div className="card topics">
              {chapters.map((c) => (
                <div key={c.n} className="topic">
                  <span className="t-n stencil num">{String(c.n).padStart(2, '0')}</span>
                  <div className="t-main">
                    <Link className="t-link" to={`/bank/list?ncert=${b.id}&nch=${c.n}`} title="See its questions"><h3>{c.title}</h3></Link>
                    <div className="chips">
                      <span className="tag num">{c.questions.length} {c.questions.length === 1 ? 'question' : 'questions'}</span>
                      <span className="tag fmt num">{c.done} answered</span>
                    </div>
                  </div>
                  <div className="t-bar"><StackBar correct={c.right} wrong={c.wrong} total={c.questions.length} /></div>
                  <span className="t-pct num" title="Accuracy">{c.done ? `${pct(c.right, c.done)}%` : '–'}</span>
                  <div className="t-act">
                    <Link className="btn btn-primary btn-sm" to={`/play?ncert=${b.id}&nch=${c.n}&q=${c.next.id}`} aria-label={`Practise chapter ${c.n}: ${c.title}`}>{c.done ? (c.done < c.questions.length ? 'Continue' : 'Again') : 'Practise'}</Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : (
        <Empty card art="dispatch" title="Questions for this book are being added">Its chapters appear here, in order, as their questions arrive.</Empty>
      )}
    </div>
  );
}
