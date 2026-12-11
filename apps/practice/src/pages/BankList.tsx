import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { archive, chapterName, filterQuestions, formatOf, paramsToSet, qCode, questions, subjectById } from '../content/bank';
import { FORMAT_NAMES, subjects } from '../content/taxonomy';
import type { Format } from '../content/types';
import { Icon, Pips } from '../components/Icon';
import { SampleNotice } from '../components/SampleNotice';
import { resolveSet, type Status } from '../lib/sets';
import { actions, statusOf, useStore } from '../lib/store';

const STATUSES: [Status, string][] = [['new', 'Not attempted'], ['correct', 'Right'], ['wrong', 'Wrong'], ['saved', 'Bookmarked'], ['noted', 'With notes']];
const PAGE = 40;

export function BankList({ bookmarks = false }: { bookmarks?: boolean }) {
  const s = useStore();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [expanded, setExpanded] = useState<string | null>(params.get('subject')?.split(',')[0] ?? null);
  const [search, setSearch] = useState(params.get('search') ?? '');

  const effective = useMemo(() => {
    const p = new URLSearchParams(params);
    if (bookmarks) p.set('bookmarks', '1');
    return p;
  }, [params, bookmarks]);
  const set = useMemo(() => resolveSet(effective, s), [effective, s]);
  const f = paramsToSet(params);
  const status = (params.get('status')?.split(',') ?? []) as Status[];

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

  const play = (id: string) => `/play?${set.query}&q=${id}`;
  const firstNew = set.questions.find((q) => statusOf(s, q.id) === 'new') ?? set.questions[0];
  const testLink = `/tests?tab=custom&${new URLSearchParams([...params].filter(([k]) => ['subject', 'chapter', 'year', 'format', 'difficulty', 'source'].includes(k))).toString()}`;

  return (
    <div className="page">
      <div className="crumbs" style={{ marginBottom: 10 }}>
        {bookmarks ? <span>Practice</span> : <Link to="/bank">Question bank</Link>}<span>/</span><span>{set.title}</span>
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
      {!bookmarks && <SampleNotice />}

      <div className="bank-layout">
        <aside className={`card filters${open ? ' open' : ''}`} aria-label="Filters">
          <div className="f-sec row between">
            <h4 style={{ margin: 0 }}>Filters</h4>
            <div className="row" style={{ gap: 4 }}>
              {active > 0 && <button className="btn btn-ghost btn-sm" onClick={clear}>Clear</button>}
              <button className="icon-btn plain filter-toggle" onClick={() => setOpen(false)} aria-label="Close filters"><Icon name="x" size={18} /></button>
            </div>
          </div>
          <div className="f-sec">
            <h4>Status</h4>
            <div className="toggles">
              {STATUSES.map(([v, label]) => (
                <button key={v} className={status.includes(v) ? 'on' : ''} onClick={() => toggle('status', v)}>{label}</button>
              ))}
            </div>
          </div>
          <div className="f-sec">
            <h4>Source</h4>
            <div className="seg" style={{ display: 'flex' }}>
              {[['', 'All'], ['pyq', 'PYQs'], ['mcq', 'Practice MCQs']].map(([v, label]) => (
                <button key={v} className={(params.get('source') ?? '') === v ? 'on' : ''} style={{ flex: 1, padding: '6px 8px' }} onClick={() => setOne('source', v || undefined)}>{label}</button>
              ))}
            </div>
          </div>
          <div className="f-sec tree">
            <h4>Subject and chapter</h4>
            {subjects.map((sub) => {
              const on = f.subject?.includes(sub.id);
              const isOpen = expanded === sub.id;
              return (
                <div key={sub.id}>
                  <div className="row" style={{ gap: 0 }}>
                    <button className="caret" style={{ width: 22, padding: 0 }} onClick={() => setExpanded(isOpen ? null : sub.id)} aria-label={`${isOpen ? 'Hide' : 'Show'} ${sub.short} chapters`}>
                      <span style={{ transform: isOpen ? 'rotate(90deg)' : 'none', display: 'inline-flex', transition: 'transform .15s' }}><Icon name="chevronRight" size={14} /></span>
                    </button>
                    <button className={on ? 'on' : ''} onClick={() => toggle('subject', sub.id)}>
                      <span className="box">{on && <Icon name="check" size={12} stroke={3} />}</span>
                      {sub.short}
                      <span className="n">{counts.bySub.get(sub.id) ?? 0}</span>
                    </button>
                  </div>
                  {isOpen && (
                    <div className="kids">
                      {sub.chapters.map((c) => {
                        const n = counts.byChap.get(`${sub.id}/${c.id}`) ?? 0;
                        const con = f.chapter?.includes(c.id);
                        return (
                          <button key={c.id} className={con ? 'on' : ''} disabled={!n} style={!n ? { opacity: 0.45 } : undefined}
                            onClick={() => {
                              const p = new URLSearchParams(params);
                              const subs = p.get('subject')?.split(',').filter(Boolean) ?? [];
                              if (!subs.includes(sub.id)) p.set('subject', [...subs, sub.id].join(','));
                              const ch = p.get('chapter')?.split(',').filter(Boolean) ?? [];
                              const next = ch.includes(c.id) ? ch.filter((x) => x !== c.id) : [...ch, c.id];
                              if (next.length) p.set('chapter', next.join(','));
                              else p.delete('chapter');
                              setParams(p, { replace: true });
                            }}>
                            <span className="box">{con && <Icon name="check" size={12} stroke={3} />}</span>
                            {c.name}
                            <span className="n">{n}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="f-sec">
            <h4>Year</h4>
            <div className="toggles">
              {archive.map((a) => (
                <button key={a.year} className={f.year?.includes(a.year) ? 'on' : ''} disabled={!a.questions.length} style={!a.questions.length ? { opacity: 0.4 } : undefined}
                  onClick={() => toggle('year', String(a.year))} title={a.questions.length ? `${a.questions.length} PYQs` : 'Not loaded yet'}>
                  {a.year}
                </button>
              ))}
            </div>
          </div>
          <div className="f-sec">
            <h4>Format</h4>
            <div className="toggles">
              {(Object.keys(FORMAT_NAMES) as Format[]).map((k) => (
                <button key={k} className={f.format?.includes(k) ? 'on' : ''} onClick={() => toggle('format', k)}>{FORMAT_NAMES[k]}</button>
              ))}
            </div>
          </div>
          <div className="f-sec">
            <h4>Difficulty</h4>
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
              <div className="empty">
                <h3>{bookmarks ? 'Nothing saved yet' : filterQuestions({}).length ? 'No questions match' : 'The bank is empty'}</h3>
                <p>{bookmarks ? 'Bookmark a question or write a note on it while practising, and it is kept here.' : 'Try removing a filter.'}</p>
                {active > 0 && <button className="btn btn-line" onClick={clear}>Clear filters</button>}
              </div>
            )}
            {set.questions.slice(0, shown).map((q) => {
              const st = statusOf(s, q.id);
              return (
                <div key={q.id} className="q-row">
                  <span className="qn">{qCode(q)}</span>
                  <Link to={play(q.id)}>
                    <p className="q-t">{q.text}{q.statements && formatOf(q) !== 'assertion' ? ` ${q.statements.map((x, i) => `${i + 1}. ${x}`).join(' ')}` : ''}{formatOf(q) === 'assertion' && q.statements ? ` A: ${q.statements[0]}` : ''}</p>
                    <div className="q-meta">
                      <span className="tag">{subjectById.get(q.subject)?.short} · {chapterName(q.subject, q.chapter)}</span>
                      {q.source === 'pyq' && <span className="tag pyq">PYQ {q.year}</span>}
                      {formatOf(q) !== 'single' && <span className="tag">{FORMAT_NAMES[formatOf(q)]}</span>}
                      <Pips n={q.difficulty} />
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
