import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Empty } from '../components/Empty';
import { chapterName, filterQuestions, ncertById, ncertTag, formatOf, paramsToSet, qCode, questions, subjectById, pyqTag, pyqExams, mockPapers, fixedSectionals, testsOf, testLabel } from '../content/bank';
import { FORMAT_NAMES, subjects } from '../content/taxonomy';
import type { Format } from '../content/types';
import { Icon, Pips } from '../components/Icon';
import { ViewSwitch } from '../components/ViewSwitch';
import { resolveSet, type Status } from '../lib/sets';
import { actions, statusOf, useStore } from '../lib/store';

const STATUSES: [Status, string][] = [['new', 'Not attempted'], ['correct', 'Right'], ['wrong', 'Wrong'], ['saved', 'Bookmarked'], ['noted', 'With notes']];
const PAGE = 40;

export function BankList({ bookmarks = false }: { bookmarks?: boolean }) {
  const s = useStore();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [search, setSearch] = useState(params.get('search') ?? '');

  const effective = useMemo(() => {
    const p = new URLSearchParams(params);
    if (bookmarks) p.set('bookmarks', '1');
    return p;
  }, [params, bookmarks]);
  const set = useMemo(() => resolveSet(effective, s), [effective, s]);
  const f = paramsToSet(params);
  const status = set.status ?? [];

  const toggle = (key: string, value: string) => {
    const p = new URLSearchParams(params);
    const cur = p.get(key)?.split(',').filter(Boolean) ?? [];
    const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
    if (next.length) p.set(key, next.join(','));
    else p.delete(key);
    if (key === 'subject' && !next.includes(value)) {
      // Dropping a subject drops its chapters too.
      const sub = subjectById.get(value);
      const ch = (p.get('chapter')?.split(',') ?? []).filter((c) => !sub?.chapters.some((x) => x.id === c));
      if (ch.length) p.set('chapter', ch.join(','));
      else p.delete('chapter');
    }
    setShown(PAGE);
    setParams(p, { replace: true });
  };
  const setOne = (key: string, value?: string) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    setParams(p, { replace: true });
  };
  const clear = () => setParams({}, { replace: true });
  const active = [...params.keys()].filter((k) => k !== 'q').length;

  const counts = useMemo(() => {
    const bySub = new Map<string, number>();
    const byChap = new Map<string, number>();
    for (const q of questions) {
      bySub.set(q.subject, (bySub.get(q.subject) ?? 0) + 1);
      byChap.set(`${q.subject}/${q.chapter}`, (byChap.get(`${q.subject}/${q.chapter}`) ?? 0) + 1);
    }
    return { bySub, byChap };
  }, []);

  const allSubjects = new URLSearchParams([...params].filter(([k]) => k !== 'subject' && k !== 'chapter')).toString();
  const scoped = subjects.filter((x) => f.subject?.includes(x.id));
  const years = useMemo(() => {
    const m = new Map<number, number>();
    for (const q of filterQuestions({ exam: f.exam, subject: f.subject, chapter: f.chapter, source: 'pyq' })) if (q.year) m.set(q.year, (m.get(q.year) ?? 0) + 1);
    // A year that is already ticked stays visible even if a later filter empties it.
    for (const y of f.year ?? []) if (!m.has(y)) m.set(y, 0);
    return [...m.entries()].sort((a, b) => b[0] - a[0]);
  }, [params.get('exam'), params.get('subject'), params.get('chapter'), params.get('year')]);

  const setTests = [...mockPapers, ...fixedSectionals];
  const play = (id: string) => `/play?${set.query}&q=${id}`;
  const firstNew = set.questions.find((q) => statusOf(s, q.id) === 'new') ?? set.questions[0];
  const testLink = `/tests?tab=custom&${new URLSearchParams([...params].filter(([k]) => ['exam', 'test', 'subject', 'chapter', 'year', 'format', 'difficulty', 'source'].includes(k))).toString()}`;

  return (
    <div className="page">
      <div className="crumbs" style={{ marginBottom: 10 }}>
        {bookmarks ? <span>Practice</span> : <Link to="/bank">Question bank</Link>}
        {scoped.length === 1 && <><span>/</span><Link to={`/bank/s/${scoped[0].id}`}>{scoped[0].name}</Link></>}
        <span>/</span><span>{(scoped.length === 1 && !f.chapter?.length && !f.search) || set.title === 'Question bank' ? 'All questions' : set.title}</span>
      </div>
      <div className="page-head" style={{ marginBottom: 18 }}>
        <div>
          <h1>{set.title}</h1>
          <p className="num">{set.questions.length} {set.questions.length === 1 ? 'question' : 'questions'}{active ? ' match these filters' : ''}{bookmarks ? '. Everything you bookmarked or wrote a note on.' : ''}</p>
        </div>
        {set.questions.length > 0 && (
          <div className="row wrap">
            {!bookmarks && <Link className="btn btn-line" to={testLink}><Icon name="clock" size={16} />Make a test</Link>}
            <Link className="btn btn-primary" to={play(firstNew.id)}><Icon name="play" size={16} />Practise these</Link>
          </div>
        )}
      </div>
      {!bookmarks && scoped.length === 1 && <ViewSwitch subject={scoped[0].id} view="questions" />}

      <div className="bank-layout">
        <aside className={`card filters${open ? ' open' : ''}`} aria-label="Filters">
          <div className="f-sec row between">
            <h2 className="h4" style={{ margin: 0 }}>Filters</h2>
            <div className="row" style={{ gap: 4 }}>
              {active > 0 && <button className="btn btn-ghost btn-sm" onClick={clear}>Clear</button>}
              <button className="icon-btn plain filter-toggle" onClick={() => setOpen(false)} aria-label="Close filters"><Icon name="x" size={18} /></button>
            </div>
          </div>
          <div className="f-sec">
            <h3 className="h4">Status</h3>
            <div className="toggles">
              {STATUSES.map(([v, label]) => (
                <button key={v} className={status.includes(v) ? 'on' : ''} onClick={() => toggle('status', v)}>{label}</button>
              ))}
            </div>
          </div>
          {setTests.length > 0 && (
            <div className="f-sec">
              <h3 className="h4">In a set test</h3>
              <select className="select-sm" style={{ width: '100%' }} value={params.get('test') ?? ''} onChange={(e) => setOne('test', e.target.value || undefined)} aria-label="Only the questions of one set test">
                <option value="">Any question</option>
                {setTests.map((p) => <option key={p.id} value={p.id}>{p.title} ({p.questions.length})</option>)}
              </select>
            </div>
          )}
          <div className="f-sec">
            <h3 className="h4">Source</h3>
            {f.ncert && (
              <div className="chips" style={{ margin: '0 0 10px' }}>
                <button className="tag scope-chip" onClick={() => { const p = new URLSearchParams(params); p.delete('ncert'); p.delete('nch'); setParams(p, { replace: true }); }} aria-label="Remove the NCERT book filter">
                  NCERT Class {ncertById.get(f.ncert)?.cls}: {ncertById.get(f.ncert)?.title}{f.nch?.length ? `, ch. ${f.nch.join(', ')}` : ''}<Icon name="x" size={12} />
                </button>
              </div>
            )}
            <div className="seg" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
              {[['', 'All'], ['pyq', 'PYQs'], ['mcq', 'Practice MCQs'], ['ncert', 'NCERT']].map(([v, label]) => (
                <button key={v} className={(params.get('source') ?? '') === v ? 'on' : ''} style={{ padding: '6px 8px' }} onClick={() => setOne('source', v || undefined)}>{label}</button>
              ))}
            </div>
          </div>
          {scoped.length > 0 ? (
            <div className="f-sec tree">
              <h3 className="h4">Topic</h3>
              {scoped.map((sub) => (
                <div key={sub.id}>
                  <div className="scope-sub">
                    <span>{sub.name}</span>
                    {scoped.length === 1 && <Link to={`/bank/list?${allSubjects}`} replace>All subjects</Link>}
                  </div>
                  <div className="kids" style={{ paddingLeft: 0 }}>
                    {sub.chapters.filter((c) => counts.byChap.get(`${sub.id}/${c.id}`)).map((c) => {
                      const n = counts.byChap.get(`${sub.id}/${c.id}`) ?? 0;
                      const con = f.chapter?.includes(c.id);
                      return (
                        <button key={c.id} className={con ? 'on' : ''} onClick={() => toggle('chapter', c.id)}>
                          <span className="box">{con && <Icon name="check" size={12} stroke={3} />}</span>
                          {c.name}
                          <span className="n">{n}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="f-sec tree">
              <h3 className="h4">Subject</h3>
              {subjects.filter((sub) => counts.bySub.get(sub.id)).map((sub) => (
                <button key={sub.id} onClick={() => toggle('subject', sub.id)}>
                  <span className="box" />
                  {sub.name}
                  <span className="n">{counts.bySub.get(sub.id)}</span>
                </button>
              ))}
            </div>
          )}
          {pyqExams.length > 1 && (
            <div className="f-sec">
              <h3 className="h4">Asked in</h3>
              <div className="toggles">
                {pyqExams.map((e) => (
                  <button key={e.id} className={f.exam?.includes(e.id) ? 'on' : ''} onClick={() => toggle('exam', e.id)} title={e.long}>{e.name}</button>
                ))}
              </div>
            </div>
          )}
          {years.length > 0 && (
            <div className="f-sec">
              <h3 className="h4">Year</h3>
              <div className="toggles">
                {years.map(([y, n]) => (
                  <button key={y} className={f.year?.includes(y) ? 'on' : ''} onClick={() => toggle('year', String(y))} title={`${n} PYQs`}>{y}</button>
                ))}
              </div>
            </div>
          )}
          <div className="f-sec">
            <h3 className="h4">Format</h3>
            <div className="toggles">
              {(Object.keys(FORMAT_NAMES) as Format[]).map((k) => (
                <button key={k} className={f.format?.includes(k) ? 'on' : ''} onClick={() => toggle('format', k)}>{FORMAT_NAMES[k]}</button>
              ))}
            </div>
          </div>
          <div className="f-sec">
            <h3 className="h4">Difficulty</h3>
            <div className="toggles">
              {[1, 2, 3].map((d) => (
                <button key={d} className={f.difficulty?.includes(d as 1) ? 'on' : ''} onClick={() => toggle('difficulty', String(d))}>
                  <Pips n={d} /> {['', 'Easy', 'Moderate', 'Hard'][d]}
                </button>
              ))}
            </div>
          </div>
        </aside>
        {open && <div className="scrim" style={{ zIndex: 35 }} onClick={() => setOpen(false)} />}

        <section>
          <div className="list-head">
            <form className="search-box" onSubmit={(e) => { e.preventDefault(); setOne('search', search.trim() || undefined); }}>
              <Icon name="search" size={18} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} onBlur={() => setOne('search', search.trim() || undefined)} placeholder="Search within these" aria-label="Search within these questions" />
            </form>
            <button className="btn btn-line btn-sm filter-toggle" onClick={() => setOpen(true)}><Icon name="filter" size={15} />Filters{active ? ` (${active})` : ''}</button>
          </div>
          <div className="card q-list">
            {set.questions.length === 0 && (
              <Empty art={bookmarks ? 'search' : 'filter'} title={bookmarks ? 'Nothing saved yet' : filterQuestions({}).length ? 'No questions match' : 'The bank is empty'}
                action={active > 0 && <button className="btn btn-line" onClick={clear}>Clear filters</button>}>
                {bookmarks ? 'Bookmark a question or write a note on it while practising, and it is kept here.' : 'Try removing a filter.'}
              </Empty>
            )}
            {set.questions.slice(0, shown).map((q) => {
              const st = statusOf(s, q.id);
              return (
                <div key={q.id} className="q-row">
                  <span className="qn">{qCode(q)}</span>
                  <Link to={play(q.id)}>
                    <p className="q-t">{q.text}{formatOf(q) === 'assertion' && q.statements ? ` Assertion: ${q.statements[0]}` : ''}</p>
                    <div className="q-meta">
                      <span className="tag">{scoped.length === 1 ? chapterName(q.subject, q.chapter) : `${subjectById.get(q.subject)?.short} · ${chapterName(q.subject, q.chapter)}`}</span>
                      {q.source === 'pyq' && <span className="tag pyq">{pyqTag(q)}</span>}
                      {q.ncert && <span className="tag ncert" title={ncertById.get(q.ncert.book)?.title}>{ncertTag(q)}</span>}
                      {formatOf(q) !== 'single' && <span className="tag fmt">{FORMAT_NAMES[formatOf(q)]}</span>}
                      {q.difficulty && <span className="tag diff"><Pips n={q.difficulty} /></span>}
                      {testsOf.get(q.id)?.filter((p) => p.id !== f.test).map((p) => <span key={p.id} className="tag set" title={`In ${p.title}`}><Icon name="layers" size={12} />{testLabel(p)}</span>)}
                    </div>
                  </Link>
                  <div className="end">
                    {s.notes[q.id] && <span title={s.notes[q.id]} style={{ color: 'var(--fg-3)' }}><Icon name="note" size={17} /></span>}
                    <button className={`icon-btn plain${s.bookmarks[q.id] ? ' on' : ''}`} style={{ width: 32, height: 32 }} aria-label={s.bookmarks[q.id] ? 'Remove bookmark' : 'Bookmark'} onClick={() => actions.toggleBookmark(q.id)}>
                      <Icon name="bookmark" size={16} filled={!!s.bookmarks[q.id]} />
                    </button>
                    <span className={`bub ${st}`} title={st === 'new' ? 'Not attempted' : st === 'correct' ? 'Answered right' : 'Answered wrong'}>
                      {st === 'correct' && <Icon name="check" size={12} stroke={3} />}
                      {st === 'wrong' && <Icon name="x" size={12} stroke={3} />}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          {shown < set.questions.length && (
            <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}>
              <button className="btn btn-line" onClick={() => setShown((n) => n + PAGE)}>Show {Math.min(PAGE, set.questions.length - shown)} more</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
