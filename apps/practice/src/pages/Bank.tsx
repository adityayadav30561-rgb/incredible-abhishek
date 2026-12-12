import { Fragment, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { archive, filterQuestions, mainExam, ncertChapters, trends } from '../content/bank';
import { exams, ncertBooks, sections, subjects } from '../content/taxonomy';
import { StackBar } from '../components/Charts';
import { Icon } from '../components/Icon';
import { SubjectIcon } from '../components/SubjectIcon';
import { pct, signed } from '../lib/format';
import { scoreTest, statusOf, useStore, type State } from '../lib/store';

type View = 'subjects' | 'years' | 'ncert' | 'exams' | 'trends';
const VIEWS: [View, string][] = [['subjects', 'By subject'], ['years', 'CAPF by year'], ['ncert', 'NCERT'], ['exams', 'Other exams'], ['trends', 'PYQ trends']];

function tally(s: State, ids: { id: string }[]) {
  let c = 0, w = 0;
  for (const q of ids) {
    const x = statusOf(s, q.id);
    if (x === 'correct') c++;
    else if (x === 'wrong') w++;
  }
  return { c, w, total: ids.length, done: c + w };
}

export function Bank() {
  const s = useStore();
  const [params, setParams] = useSearchParams();
  const raw = params.get('view');
  const view: View = VIEWS.some(([v]) => v === raw) ? (raw as View) : 'subjects';
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Question bank</h1>
          <p>Pick a subject to see its topics. Answer a question anywhere and it shows as attempted everywhere.</p>
        </div>
        <Link to="/bank/list" className="btn btn-line"><Icon name="filter" size={16} />All questions with filters</Link>
      </div>

      <div className="list-head">
        <div className="seg" role="tablist">
          {VIEWS.map(([v, label]) => (
            <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => setParams(v === 'subjects' ? {} : { view: v })}>{label}</button>
          ))}
        </div>
        <form className="search-box" onSubmit={(e) => { e.preventDefault(); if (search.trim()) navigate(`/bank/list?search=${encodeURIComponent(search.trim())}`); }}>
          <Icon name="search" size={18} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the bank" aria-label="Search the bank" />
        </form>
      </div>

      {view === 'subjects' && <Subjects s={s} />}
      {view === 'years' && <Years s={s} />}
      {view === 'ncert' && <Ncert s={s} />}
      {view === 'exams' && <OtherExams s={s} />}
      {view === 'trends' && <Trends />}
    </div>
  );
}

function Subjects({ s }: { s: State }) {
  const rows = useMemo(
    () => subjects.map((sub) => {
      const qs = filterQuestions({ subject: [sub.id] });
      return {
        sub,
        ...tally(s, qs),
        pyq: qs.filter((q) => q.source === 'pyq').length,
        topics: sub.chapters.filter((ch) => qs.some((q) => q.chapter === ch.id)).length,
      };
    }),
    [s],
  );
  return (
    <div className="stack bank-subjects" style={{ gap: 30 }}>
      {sections.map((sec) => {
        const mine = rows.filter((r) => r.sub.section === sec.id);
        const n = mine.reduce((a, r) => a + r.total, 0);
        return (
          <section key={sec.id}>
            <div className="sec-label"><h2>{sec.name}</h2><span className="mono num">{n} {n === 1 ? 'question' : 'questions'}</span></div>
            <div className="subj-grid">
              {mine.map(({ sub, total, done, c, w, pyq, topics }) => (
                <Link key={sub.id} to={`/bank/s/${sub.id}`} className={`card subj${total ? '' : ' empty-subj'}`}>
                  <span className="code-box" title={sub.code}><SubjectIcon id={sub.id} size={22} /></span>
                  <div className="subj-main">
                    <h3>{sub.name}</h3>
                    <div className="chips">
                      {total ? <>
                        <span className="tag num">{total} Qs</span>
                        <span className="tag fmt num">{topics} of {sub.chapters.length} topics</span>
                        {pyq > 0 && <span className="tag pyq num">{pyq} PYQs</span>}
                      </> : <span className="tag fmt">{sub.chapters.length} topics · coming</span>}
                    </div>
                  </div>
                  <span className="subj-pct num" title="Accuracy">{done ? `${pct(c, done)}%` : ''}</span>
                  {total > 0 && <StackBar correct={c} wrong={w} total={total} />}
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Years({ s }: { s: State }) {
  const tests = Object.values(s.tests).filter((t) => t.submittedAt);
  const best = (paperId?: string) => {
    if (!paperId) return null;
    const sc = tests.filter((t) => t.paperId === paperId).map(scoreTest);
    return sc.length ? sc.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  };
  const loaded = archive.filter((a) => a.questions.length).length;
  return (
    <>
      <p className="dim" style={{ marginBottom: 16 }}>
        {loaded ? `${loaded} of ${archive.length} papers loaded.` : `The archive runs from ${archive[archive.length - 1]?.year} to ${archive[0]?.year}. Each paper appears here as it is added, with its own full-length test.`}
      </p>
      <div className="years">
        {archive.map((a) => {
          const t = tally(s, a.questions);
          const b = best(a.paper?.id);
          return a.questions.length ? (
            <div key={a.year} className="card year loaded topo">
              <span className="stencil">{a.year}</span>
              <div className="chips">
                <span className="tag num">{a.questions.length} Qs</span>
                <span className="tag fmt num">{t.done} done</span>
                {b && <span className="tag ok num">Best {signed(b.score)} / {b.max}</span>}
              </div>
              <StackBar correct={t.c} wrong={t.w} total={a.questions.length} />
              <div className="y-actions">
                <Link className="btn btn-line btn-sm" to={`/bank/y/${a.year}`}>Subject-wise</Link>
                {a.paper && <Link className="btn btn-primary btn-sm" to={`/tests?paper=${a.paper.id}`}>Full paper</Link>}
              </div>
            </div>
          ) : (
            <div key={a.year} className="card year blank">
              <span className="stencil">{a.year}</span>
              <span className="y-meta">Not loaded yet</span>
            </div>
          );
        })}
      </div>
    </>
  );
}

function Trends() {
  const t = useMemo(trends, []);
  const [open, setOpen] = useState<string | null>(null);
  const max = Math.max(1, ...t.grid.flatMap((g) => g.counts));
  const lvl = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));
  return (
    <>
      {t.total === 0 ? (
        <div className="notice"><Icon name="info" size={18} /><span><b>No PYQs loaded yet.</b> Once the papers are added, this map shows how many questions each subject and chapter got in every year, so you can see where UPSC puts its weight.</span></div>
      ) : (
        <p className="dim" style={{ marginBottom: 16 }}>Questions asked per subject per year, from {t.total} PYQs. Open a subject to see its chapters.</p>
      )}
      <div className="card heat-scroll" style={{ padding: 14 }}>
        <table className="heat-table">
          <thead>
            <tr><th className="l">Subject</th>{t.years.map((y) => <th key={y}>{String(y).slice(2)}</th>)}<th>Total</th></tr>
          </thead>
          <tbody>
            {t.grid.map((g) => (
              <Fragment key={g.subject.id}>
                <tr>
                  <th className="l">
                    <button onClick={() => setOpen(open === g.subject.id ? null : g.subject.id)} style={{ background: 'none', border: 0, padding: 0, display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                      <span style={{ transform: open === g.subject.id ? 'rotate(90deg)' : 'none', display: 'inline-flex', transition: 'transform .15s' }}><Icon name="chevronRight" size={14} /></span>
                      {g.subject.short}
                    </button>
                  </th>
                  {g.counts.map((n, i) => <td key={i} data-l={lvl(n)} title={`${g.subject.short}, ${t.years[i]}: ${n}`}>{n || ''}</td>)}
                  <td style={{ background: 'transparent', fontWeight: 600 }}>{g.counts.reduce((a, b) => a + b, 0)}</td>
                </tr>
                {open === g.subject.id && g.chapters.map((c) => (
                  <tr key={c.chapter.id} className="sub">
                    <th className="l">{c.chapter.name}</th>
                    {c.counts.map((n, i) => <td key={i} data-l={lvl(n)} title={`${c.chapter.name}, ${t.years[i]}: ${n}`}>{n || ''}</td>)}
                    <td style={{ background: 'transparent' }}>{c.counts.reduce((a, b) => a + b, 0)}</td>
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** NCERT practice, Class 9 to 12: each book opens chapter by chapter. */
function Ncert({ s }: { s: State }) {
  return (
    <>
      <p className="dim" style={{ marginBottom: 16 }}>MCQs written chapter by chapter on the NCERT books CAPF AC draws on, so a whole chapter can be covered at once. Each answer also counts in its subject and topic.</p>
      {[9, 10, 11, 12].map((cls) => (
        <section key={cls} className="section ncert-class">
          <div className="sec-head"><h2>Class {cls}</h2></div>
          <div className="books">
            {ncertBooks.filter((b) => b.cls === cls).map((b) => {
              const chs = ncertChapters(b.id);
              const qs = chs.flatMap((c) => c.questions);
              const t = tally(s, qs);
              return qs.length ? (
                <Link key={b.id} to={`/bank/ncert/${b.id}`} className="card book">
                  <span className="code">{b.area}</span>
                  <h3>{b.title}</h3>
                  <div className="chips"><span className="tag num">{qs.length} Qs</span><span className="tag fmt num">{chs.length} {chs.length === 1 ? 'chapter' : 'chapters'}</span><span className="tag fmt num">{t.done} done</span></div>
                  <StackBar correct={t.c} wrong={t.w} total={qs.length} />
                </Link>
              ) : (
                <div key={b.id} className="card book blank">
                  <span className="code">{b.area}</span>
                  <h3>{b.title}</h3>
                  <span className="y-meta">Questions being added</span>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}

/** PYQs from other UPSC and state exams: never full papers, only by subject and topic. */
function OtherExams({ s }: { s: State }) {
  const others = exams.filter((e) => e.id !== mainExam.id);
  return (
    <>
      <p className="dim" style={{ marginBottom: 16 }}>Questions these exams asked on the topics {mainExam.name} covers, filed by subject and topic, each tagged with where and when it was asked. They also turn up in every subject's topics.</p>
      <div className="exam-cards">
        {others.map((e) => {
          const qs = filterQuestions({ exam: [e.id], source: 'pyq' });
          const t = tally(s, qs);
          const subs = new Set(qs.map((q) => q.subject)).size;
          return qs.length ? (
            <Link key={e.id} to={`/bank/list?exam=${e.id}&source=pyq`} className="card exam-card">
              <h3>{e.name}</h3>
              <p>{e.long}</p>
              <div className="chips"><span className="tag pyq num">{qs.length} PYQs</span><span className="tag fmt num">{subs} {subs === 1 ? 'subject' : 'subjects'}</span><span className="tag fmt num">{t.done} done</span></div>
              <StackBar correct={t.c} wrong={t.w} total={qs.length} />
            </Link>
          ) : (
            <div key={e.id} className="card exam-card blank">
              <h3>{e.name}</h3>
              <p>{e.long}</p>
              <span className="y-meta">Questions being added</span>
            </div>
          );
        })}
      </div>
    </>
  );
}
