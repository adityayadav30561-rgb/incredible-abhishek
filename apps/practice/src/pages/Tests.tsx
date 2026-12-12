import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Empty } from '../components/Empty';
import { archive, filterQuestions, fixedSectionals, mainExam, mockPapers, ncertById, papers, paramsToSet, pyqExams, pyqPapers } from '../content/bank';
import { FORMAT_NAMES, subjects } from '../content/taxonomy';
import type { Difficulty, Format, Marking, Paper, Question, Subject } from '../content/types';
import { Icon, Pips } from '../components/Icon';
import { SubjectIcon } from '../components/SubjectIcon';
import { day, duration, plural, signed } from '../lib/format';
import { actions, scoreTest, statusOf, useStore } from '../lib/store';

type Tab = 'pyq' | 'mocks' | 'sectional' | 'topic' | 'custom' | 'history';
const exam = { ...mainExam, paper: mainExam.paper! };
const PER_Q = exam.paper.durationMin / exam.paper.questions;
const marks = (m: Marking) => `+${m.correct} / −${Math.round(Math.abs(m.wrong) * 100) / 100}`;

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export function Tests() {
  const s = useStore();
  const [params, setParams] = useSearchParams();
  const highlight = params.get('paper');
  const hp = highlight ? papers.find((p) => p.id === highlight) : undefined;
  const raw = params.get('tab');
  const known = ['pyq', 'mocks', 'sectional', 'topic', 'custom', 'history'].includes(raw ?? '') ? (raw as Tab) : raw === 'papers' ? 'pyq' : raw === 'builder' || raw === 'build' ? 'custom' : null;
  const tab: Tab = known || (hp ? (hp.kind === 'pyq' ? 'pyq' : hp.kind === 'mock' ? 'mocks' : hp.chapter ? 'topic' : 'sectional') : params.get('subject') || params.get('year') || params.get('ncert') ? 'custom' : 'pyq');
  const open = Object.values(s.tests).filter((t) => !t.submittedAt).sort((a, b) => b.startedAt - a.startedAt);
  const done = Object.values(s.tests).filter((t) => t.submittedAt).length;

  const tabs: [Tab, string][] = [['pyq', 'PYQ papers'], ['mocks', 'Full mocks'], ['sectional', 'Sectional'], ['topic', 'Topic tests'], ['custom', 'Build a test'], ['history', `History${done ? ` (${done})` : ''}`]];
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Test centre</h1>
          <p>Every test is marked the way {exam.name} {exam.paper.label} is: {marks(exam.paper.marking)} per question. Answers in a test count as attempts everywhere else too.</p>
        </div>
      </div>

      {open.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          {open.map((t) => (
            <div key={t.id} className="list-row">
              <div>
                <h2 className="h4">{t.title}</h2>
                <div className="chips"><span className="tag fmt">Started {day(t.startedAt)}</span><span className="tag num">{Object.keys(t.answers).length} of {t.questionIds.length} answered</span></div>
              </div>
              <div className="row">
                <button className="btn btn-ghost btn-sm" onClick={() => actions.discardTest(t.id)}>Discard</button>
                <Link className="btn btn-primary btn-sm" to={`/tests/run/${t.id}`}>Resume</Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="seg test-tabs" role="tablist">
        {tabs.map(([t, label]) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setParams({ tab: t })}>{label}</button>
        ))}
      </div>
      <h2 className="sr-only">{tabs.find(([t]) => t === tab)?.[1]}</h2>

      {tab === 'pyq' && <PyqPapers highlight={highlight} />}
      {tab === 'mocks' && <Mocks highlight={highlight} />}
      {tab === 'sectional' && <Sectional highlight={highlight} />}
      {tab === 'topic' && <TopicTests highlight={highlight} />}
      {tab === 'custom' && <Builder />}
      {tab === 'history' && <History />}
    </div>
  );
}

/** Starting a paper: a sheet for that paper asks timed or untimed, screen or OMR, then starts it. */
function useStartPaper() {
  const navigate = useNavigate();
  const [open, setOpen] = useState<Paper | null>(null);
  const [timed, setTimed] = useState(true);
  const [omr, setOmr] = useState(false);
  const begin = (p: Paper) => {
    const id = actions.startTest({ kind: p.kind === 'sectional' ? 'sectional' : 'full', title: p.title, paperId: p.id, questionIds: p.questions, durationSec: timed ? p.durationMin * 60 : 0, marking: p.marking, omr });
    navigate(`/tests/run/${id}`);
  };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const sheet = open && (
    <div className="modal-back" onClick={() => setOpen(null)}>
      <div className="card modal start-sheet" role="dialog" aria-modal="true" aria-labelledby="start-h" onClick={(e) => e.stopPropagation()}>
        <h2 id="start-h">{open.title}</h2>
        <p className="num">{open.questions.length} questions · {open.durationMin} minutes · +{open.marking.correct} / −{Math.abs(Math.round(open.marking.wrong * 100) / 100)} per question</p>
        <div className="ss-opt">
          <span>Clock</span>
          <div className="seg">
            <button className={timed ? 'on' : ''} onClick={() => setTimed(true)}>Timed</button>
            <button className={!timed ? 'on' : ''} onClick={() => setTimed(false)}>Untimed</button>
          </div>
        </div>
        <div className="ss-opt">
          <span>Answer on</span>
          <div className="seg">
            <button className={!omr ? 'on' : ''} onClick={() => setOmr(false)}>Screen</button>
            <button className={omr ? 'on' : ''} onClick={() => setOmr(true)}>OMR sheet</button>
          </div>
        </div>
        <div className="row" style={{ justifyContent: 'flex-end', gap: 8, marginTop: 20 }}>
          <button className="btn btn-ghost" onClick={() => setOpen(null)}>Cancel</button>
          <button className="btn btn-primary" autoFocus onClick={() => begin(open)}>Start{timed ? ` · ${open.durationMin} min` : ''}</button>
        </div>
      </div>
    </div>
  );
  return { start: setOpen, sheet };
}

function useAttempts(p: Paper) {
  const s = useStore();
  const mine = Object.values(s.tests).filter((t) => t.submittedAt && t.paperId === p.id).map(scoreTest);
  const best = mine.length ? mine.reduce((a, b) => (b.score > a.score ? b : a)) : null;
  const seen = p.questions.filter((id) => statusOf(s, id) !== 'new').length;
  return { n: mine.length, best, seen };
}

function useScrollTo(highlight: string | null) {
  useEffect(() => {
    if (highlight) document.getElementById(`paper-${highlight}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [highlight]);
}

function PaperCard({ p, label, highlight, onStart }: { p: Paper; label: string; highlight: string | null; onStart: (p: Paper) => void }) {
  const { n, best, seen } = useAttempts(p);
  return (
    <div id={`paper-${p.id}`} className={`card paper${highlight === p.id ? ' brackets' : ''}`}>
      <div className="chips" style={{ marginTop: 0 }}><span className={`tag${p.kind === 'pyq' ? ' pyq' : ' set'}`}>{label}</span>{p.sample && <span className="tag fmt">Sample</span>}</div>
      <h3>{p.title}</h3>
      <div className="specs">
        <div><b className="num">{p.questions.length}</b><span>Questions</span></div>
        <div><b className="num">{p.durationMin}</b><span>Minutes</span></div>
        <div><b className="num">{p.questions.length * p.marking.correct}</b><span>Marks</span></div>
      </div>
      <div className="chips" style={{ marginTop: 0 }}>
        {best ? <><span className="tag ok num">Best {signed(best.score)} / {best.max}</span><span className="tag fmt num">{plural(n, 'attempt')}</span></> : <span className="tag fmt num">{seen} of {p.questions.length} seen in practice</span>}
      </div>
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn btn-primary" onClick={() => onStart(p)}>{n ? 'Retake' : 'Start'}</button>
        {p.video && <a className="btn btn-line" href={p.video} target="_blank" rel="noreferrer"><Icon name="play" size={15} />Discussion</a>}
        {p.kind !== 'pyq' && <Link className="btn btn-ghost" to={`/bank/list?test=${p.id}`}><Icon name="list" size={15} />Questions</Link>}
      </div>
    </div>
  );
}

function PyqPapers({ highlight }: { highlight: string | null }) {
  const { start, sheet } = useStartPaper();
  useScrollTo(highlight);
  const gaps = archive.filter((a) => !a.questions.length).map((a) => a.year).sort((x, y) => x - y);
  const missing = gaps.length;
  return (
    <>
      <p className="dim" style={{ marginBottom: 14 }}>The real {exam.name} {exam.paper.label} of each year, all {exam.paper.questions} questions in the printed order. Subject by subject, they're in Question bank, By year.</p>
      <div className="paper-grid">
        {pyqPapers.map((p) => <PaperCard key={p.id} p={p} label={`PYQ ${p.year}`} highlight={highlight} onStart={start} />)}
        {missing > 0 && (
          <div className="card paper" style={{ borderStyle: 'dashed', background: 'transparent', boxShadow: 'none' }}>
            <span className="code">Previous year papers</span>
            <h3 className="muted">{missing} to come</h3>
            <p className="dim" style={{ fontSize: 14 }}>{missing === 1 ? `The ${gaps[0]} paper becomes` : gaps[gaps.length - 1] - gaps[0] + 1 === missing ? `Each year from ${gaps[0]} to ${gaps[gaps.length - 1]} becomes` : `${gaps.join(', ')} each become`} a full paper here as it is added to the bank.</p>
          </div>
        )}
      </div>
      {sheet}
    </>
  );
}

function Mocks({ highlight }: { highlight: string | null }) {
  const { start, sheet } = useStartPaper();
  useScrollTo(highlight);
  return (
    <>
      <p className="dim" style={{ marginBottom: 14 }}>Full-length mocks set by Abhishek sir, numbered in the order they come out. Every student gets the same paper, so scores can be compared and each mock has its own discussion.</p>
      <div className="paper-grid">
        {mockPapers.map((p) => <PaperCard key={p.id} p={p} label={`Mock ${p.number ?? ''}`} highlight={highlight} onStart={start} />)}
        {mockPapers.length === 0 && <Empty card art="dispatch" title="The first mock is on its way">Full-length mocks set by Abhishek sir appear here as they are released.</Empty>}
      </div>
      {sheet}
    </>
  );
}

function FixedRow({ p, highlight, onStart }: { p: Paper; highlight: string | null; onStart: (p: Paper) => void }) {
  const { n, best, seen } = useAttempts(p);
  const ch = p.chapter ? subjects.find((x) => x.id === p.subject)?.chapters.find((c) => c.id === p.chapter) : undefined;
  return (
    <div id={`paper-${p.id}`} className={`fs-row${highlight === p.id ? ' on' : ''}`}>
      <span className="fs-n stencil num">{String(p.number ?? 0).padStart(2, '0')}</span>
      <div className="fs-main">
        <b>{p.title}</b>
        <div className="chips">
          <span className="tag num">{p.questions.length} Qs · {p.durationMin} min</span>
          <span className="tag">{ch ? ch.name : 'All topics'}</span>
          {best && <span className="tag ok num">Best {signed(best.score)} / {best.max}{n > 1 ? ` · ${n} attempts` : ''}</span>}
          {!best && seen > 0 && <span className="tag fmt num">{seen} seen in practice</span>}
          {p.sample && <span className="tag fmt">Sample</span>}
        </div>
      </div>
      <div className="fs-act">
        <Link className="icon-btn plain" to={`/bank/list?test=${p.id}`} title="Its questions in the bank" aria-label={`The questions of ${p.title} in the question bank`}><Icon name="list" size={16} /></Link>
        {p.video && <a className="icon-btn plain" href={p.video} target="_blank" rel="noreferrer" title="Discussion video" aria-label={`Discussion video for ${p.title}`}><Icon name="play" size={16} /></a>}
        <button className="btn btn-primary btn-sm" onClick={() => onStart(p)}>{n ? 'Retake' : 'Start'}</button>
      </div>
    </div>
  );
}

/** Fixed tests on one topic of a subject, set by Abhishek sir. */
function TopicTests({ highlight }: { highlight: string | null }) {
  const paper = useStartPaper();
  useScrollTo(highlight);
  const bySub = subjects.map((sub) => ({ sub, list: fixedSectionals.filter((p) => p.subject === sub.id && p.chapter) })).filter((x) => x.list.length);
  return (
    <>
      <p className="dim" style={{ marginBottom: 14 }}>Short tests on a single topic, the same for everyone, numbered within each subject. Take one after finishing a topic to see whether it has stuck.</p>
      {bySub.length ? (
        <div className="card fixed-sect">
          {bySub.map(({ sub, list }) => (
            <div key={sub.id} className="fs-sub">
              <div className="fs-head"><span className="fs-ico"><SubjectIcon id={sub.id} size={18} /></span><div><span className="code">{sub.code}</span><h3>{sub.name}</h3></div></div>
              <div className="fs-list">
                {list.map((p) => <FixedRow key={p.id} p={p} highlight={highlight} onStart={paper.start} />)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty card art="dispatch" title="The first topic tests are on their way" action={<Link className="btn btn-line" to="/tests?tab=custom">Build your own on a topic</Link>}>
          Until then, Build a test makes one on any topic you choose.
        </Empty>
      )}
      {paper.sheet}
    </>
  );
}

type Kind = '' | 'pyq' | 'practice';
const KINDS: [Kind, string][] = [['', 'All'], ['pyq', 'PYQs'], ['practice', 'Practice MCQs']];

/** The sizes offered for a pool of n questions: 10, 25 and 50, cut to what the pool holds, never twice the same. */
const sizesFor = (n: number) => [...new Set([10, 25, 50].map((k) => Math.min(k, n)))].filter((k) => k > 0);

function Sectional({ highlight }: { highlight: string | null }) {
  const s = useStore();
  const navigate = useNavigate();
  const paper = useStartPaper();
  useScrollTo(highlight);
  const start = (title: string, pool: Question[], n: number) => {
    const fresh = pool.filter((q) => statusOf(s, q.id) === 'new');
    const picked = [...shuffle(fresh), ...shuffle(pool.filter((q) => statusOf(s, q.id) !== 'new'))].slice(0, n);
    const id = actions.startTest({ kind: 'sectional', title, questionIds: picked.map((q) => q.id), durationSec: Math.max(1, Math.round(picked.length * PER_Q)) * 60, marking: exam.paper.marking });
    navigate(`/tests/run/${id}`);
  };
  const fixed = subjects.map((sub) => ({ sub, list: fixedSectionals.filter((p) => p.subject === sub.id && !p.chapter) })).filter((x) => x.list.length);
  return (
    <>
      <section style={{ marginBottom: 34 }}>
        <div className="sec-head"><h2>Set sectionals</h2></div>
        <p className="dim" style={{ margin: '-4px 0 14px' }}>Fixed tests set by Abhishek sir, numbered within each subject. Everyone gets the same questions, so you can compare scores and retake one later to see how far you've come.</p>
        {fixed.length ? (
          <div className="card fixed-sect">
            {fixed.map(({ sub, list }) => (
              <div key={sub.id} className="fs-sub">
                <div className="fs-head"><span className="fs-ico"><SubjectIcon id={sub.id} size={18} /></span><div><span className="code">{sub.code}</span><h3>{sub.name}</h3></div></div>
                <div className="fs-list">
                  {list.map((p) => <FixedRow key={p.id} p={p} highlight={highlight} onStart={paper.start} />)}
                </div>
              </div>
            ))}
          </div>
        ) : <Empty card art="dispatch" title="The first set sectionals are on their way" />}
      </section>
      <div className="sec-head"><h2>Make your own</h2></div>
      <p className="dim" style={{ margin: '-4px 0 16px' }}>One subject at exam pace, about a minute a question. Take one topic or all of its topics mixed, and choose PYQs, practice MCQs or both. Questions you haven't attempted come first.</p>
      <div className="paper-grid">
        {subjects.map((sub) => <SectionalCard key={sub.id} sub={sub} onStart={start} />)}
      </div>
      {paper.sheet}
    </>
  );
}

function SectionalCard({ sub, onStart }: { sub: Subject; onStart: (title: string, pool: Question[], n: number) => void }) {
  const [topic, setTopic] = useState('');
  const [kind, setKind] = useState<Kind>('');
  const all = useMemo(() => filterQuestions({ subject: [sub.id] }), [sub.id]);
  const ofKind = (qs: Question[], k: Kind) => (k === 'pyq' ? qs.filter((q) => q.source === 'pyq') : k === 'practice' ? qs.filter((q) => q.source !== 'pyq') : qs);
  const pool = ofKind(topic ? all.filter((q) => q.chapter === topic) : all, kind);
  const ch = sub.chapters.find((c) => c.id === topic);
  const title = `${ch ? ch.name : sub.name}${kind === 'pyq' ? ' PYQ' : ''} sectional`;
  return (
    <div className="card paper sect">
      <div className="chips" style={{ marginTop: 0 }}><span className="tag">{sub.code}</span><span className="tag fmt num">{all.length} in the bank</span></div>
      <h3>{sub.name}</h3>
      <label className="sect-field">
        <span>Topics</span>
        <select className="select-sm" value={topic} onChange={(e) => setTopic(e.target.value)} disabled={!all.length}>
          <option value="">All topics, mixed ({ofKind(all, kind).length})</option>
          {sub.chapters.map((c) => {
            const n = ofKind(all.filter((q) => q.chapter === c.id), kind).length;
            return <option key={c.id} value={c.id} disabled={!n}>{c.name} ({n})</option>;
          })}
        </select>
      </label>
      <div className="seg seg-sm" role="group" aria-label="Kind of question">
        {KINDS.map(([k, label]) => (
          <button key={k} className={kind === k ? 'on' : ''} aria-pressed={kind === k} onClick={() => setKind(k)} disabled={!ofKind(topic ? all.filter((q) => q.chapter === topic) : all, k).length}>{label}</button>
        ))}
      </div>
      <div className="row wrap" style={{ gap: 8 }}>
        {pool.length ? sizesFor(pool.length).map((k) => (
          <button key={k} className="btn btn-line btn-sm" onClick={() => onStart(title, pool, k)}>{k === pool.length && k < 50 ? `All ${k}` : k} Qs · {Math.max(1, Math.round(k * PER_Q))} min</button>
        )) : <span className="dim" style={{ fontSize: 13 }}>No questions here yet.</span>}
      </div>
    </div>
  );
}

function Builder() {
  const s = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const init = paramsToSet(params);
  const [subs, setSubs] = useState<string[]>(init.subject ?? []);
  const [chaps, setChaps] = useState<string[]>(init.chapter ?? []);
  const [years, setYears] = useState<number[]>(init.year ?? []);
  const [formats, setFormats] = useState<Format[]>(init.format ?? []);
  const [diffs, setDiffs] = useState<Difficulty[]>(init.difficulty ?? []);
  const [source, setSource] = useState(init.source ?? '');
  const [examsF, setExamsF] = useState<string[]>(init.exam ?? []);
  // An NCERT book (and chapters) carried in from its page; shown as a chip that can be removed.
  const [ncert, setNcert] = useState(init.ncert ? { book: init.ncert, nch: init.nch } : null);
  const [status, setStatus] = useState<'any' | 'new' | 'wrong' | 'saved'>('any');
  const [count, setCount] = useState(25);
  const [timing, setTiming] = useState<'exam' | 'custom' | 'none'>('exam');
  const [minutes, setMinutes] = useState(30);
  const [negative, setNegative] = useState(true);
  const [omr, setOmr] = useState(false);
  const [title, setTitle] = useState('');

  const flip = <T,>(list: T[], v: T, set: (x: T[]) => void) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const pool = useMemo(() => {
    let qs = filterQuestions({ exam: examsF, subject: subs, chapter: chaps, year: years, format: formats, difficulty: diffs, source: source || undefined, ncert: ncert?.book, nch: ncert?.nch });
    if (status === 'new') qs = qs.filter((q) => statusOf(s, q.id) === 'new');
    if (status === 'wrong') qs = qs.filter((q) => statusOf(s, q.id) === 'wrong');
    if (status === 'saved') qs = qs.filter((q) => s.bookmarks[q.id]);
    return qs;
  }, [examsF, subs, chaps, years, formats, diffs, source, status, s, ncert]);

  const n = Math.min(count, pool.length);
  const mins = timing === 'exam' ? Math.max(1, Math.round(n * PER_Q)) : timing === 'custom' ? minutes : 0;
  const marking: Marking = negative ? exam.paper.marking : { correct: exam.paper.marking.correct, wrong: 0 };
  const ncertBook = ncert ? ncertById.get(ncert.book) : undefined;
  const autoTitle = ncertBook ? `NCERT ${ncertBook.title} test` : subs.length === 1 ? `${subjects.find((x) => x.id === subs[0])?.short} custom test` : years.length === 1 ? `${years[0]} PYQ test` : 'Custom test';

  const start = () => {
    const picked = shuffle(pool).slice(0, n);
    const id = actions.startTest({ kind: 'custom', title: title.trim() || autoTitle, questionIds: picked.map((q) => q.id), durationSec: mins * 60, marking, omr });
    navigate(`/tests/run/${id}`);
  };

  const chapterChoices = subjects.filter((x) => subs.includes(x.id));

  return (
    <div className="builder">
      <div className="card pad opts-panel">
        {ncertBook && (
          <div className="chips" style={{ marginTop: 0 }}>
            <button className="tag scope-chip" onClick={() => setNcert(null)} aria-label={`Remove the NCERT book ${ncertBook.title}`}>
              NCERT Class {ncertBook.cls}: {ncertBook.title}{ncert?.nch?.length ? `, chapter ${ncert.nch.join(', ')}` : ''}<Icon name="x" size={12} />
            </button>
          </div>
        )}
        <div>
          <h3 className="h4" style={{ marginBottom: 10 }}>Subjects</h3>
          <div className="toggles">
            {subjects.map((x) => <button key={x.id} className={subs.includes(x.id) ? 'on' : ''} onClick={() => { flip(subs, x.id, setSubs); setChaps((c) => c.filter((id) => !x.chapters.some((ch) => ch.id === id) || !subs.includes(x.id))); }}>{x.short}</button>)}
          </div>
        </div>
        {chapterChoices.length > 0 && (
          <div>
            <h3 className="h4" style={{ marginBottom: 10 }}>Chapters <span className="muted" style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 400 }}>(none chosen means all)</span></h3>
            {chapterChoices.map((sub) => (
              <div key={sub.id} style={{ marginBottom: 10 }}>
                <span className="code">{sub.short}</span>
                <div className="toggles" style={{ marginTop: 6 }}>
                  {sub.chapters.map((c) => <button key={c.id} className={chaps.includes(c.id) ? 'on' : ''} onClick={() => flip(chaps, c.id, setChaps)}>{c.name}</button>)}
                </div>
              </div>
            ))}
          </div>
        )}
        <div>
          <h3 className="h4" style={{ marginBottom: 10 }}>Source and years</h3>
          <div className="seg" style={{ marginBottom: 10 }}>
            {[['', 'Everything'], ['pyq', 'PYQs only'], ['mcq', 'Practice MCQs'], ['ncert', 'NCERT']].map(([v, l]) => <button key={v} className={source === v ? 'on' : ''} onClick={() => setSource(v)}>{l}</button>)}
          </div>
          {pyqExams.length > 1 && (
            <div className="toggles" style={{ marginBottom: 10 }} aria-label="Asked in">
              {pyqExams.map((e) => <button key={e.id} className={examsF.includes(e.id) ? 'on' : ''} onClick={() => flip(examsF, e.id, setExamsF)}>{e.name}</button>)}
            </div>
          )}
          <div className="toggles">
            {archive.map((a) => <button key={a.year} disabled={!a.questions.length} style={!a.questions.length ? { opacity: 0.4 } : undefined} className={years.includes(a.year) ? 'on' : ''} onClick={() => flip(years, a.year, setYears)}>{a.year}</button>)}
          </div>
        </div>
        <div className="form-row">
          <div>
            <h3 className="h4" style={{ marginBottom: 10 }}>Format</h3>
            <div className="toggles">
              {(Object.keys(FORMAT_NAMES) as Format[]).map((k) => <button key={k} className={formats.includes(k) ? 'on' : ''} onClick={() => flip(formats, k, setFormats)}>{FORMAT_NAMES[k]}</button>)}
            </div>
          </div>
          <div>
            <h3 className="h4" style={{ marginBottom: 10 }}>Difficulty</h3>
            <div className="toggles">
              {([1, 2, 3] as Difficulty[]).map((d) => <button key={d} className={diffs.includes(d) ? 'on' : ''} onClick={() => flip(diffs, d, setDiffs)}><Pips n={d} /></button>)}
            </div>
          </div>
        </div>
        <div>
          <h3 className="h4" style={{ marginBottom: 10 }}>Which questions</h3>
          <div className="seg" style={{ flexWrap: 'wrap' }}>
            {([['any', 'Any'], ['new', 'Not attempted'], ['wrong', 'Got wrong'], ['saved', 'Bookmarked']] as const).map(([v, l]) => <button key={v} className={status === v ? 'on' : ''} onClick={() => setStatus(v)}>{l}</button>)}
          </div>
        </div>
        <div className="form-row">
          <label className="field">Number of questions
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[10, 25, 50, 75, 100, 125].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="field">Timing
            <select value={timing} onChange={(e) => setTiming(e.target.value as typeof timing)}>
              <option value="exam">Exam pace (about 1 min per question)</option>
              <option value="custom">Set my own time</option>
              <option value="none">Untimed</option>
            </select>
          </label>
        </div>
        {timing === 'custom' && (
          <label className="field" style={{ maxWidth: 220 }}>Minutes
            <input type="number" min={1} max={240} value={minutes} onChange={(e) => setMinutes(Math.max(1, Math.min(240, Number(e.target.value) || 1)))} />
          </label>
        )}
        <div className="stack" style={{ gap: 10 }}>
          <label className="check"><input type="checkbox" checked={negative} onChange={(e) => setNegative(e.target.checked)} />Negative marking ({marks(exam.paper.marking)})</label>
          <label className="check"><input type="checkbox" checked={omr} onChange={(e) => setOmr(e.target.checked)} />Mark answers on an OMR sheet</label>
        </div>
        <label className="field">Name (optional)
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={autoTitle} maxLength={60} />
        </label>
      </div>

      <aside className="card pad summary brackets" aria-label="Test summary">
        <span className="code">Your test</span>
        <div className="stencil num" style={{ marginTop: 8 }}>{n}</div>
        <p className="dim">{pool.length === 0 ? 'No questions match. Loosen a filter.' : n < count ? `Only ${plural(pool.length, 'question')} match, so the test has ${n}.` : `${plural(n, 'question')} drawn at random from ${pool.length}.`}</p>
        <hr className="rule" style={{ margin: '16px 0' }} />
        <div className="stack" style={{ gap: 8, fontSize: 14 }}>
          <div className="row between"><span className="dim">Time</span><b>{mins ? duration(mins * 60) : 'Untimed'}</b></div>
          <div className="row between"><span className="dim">Marking</span><b>{negative ? marks(marking) : `+${marking.correct}, no negative`}</b></div>
          <div className="row between"><span className="dim">Maximum</span><b className="num">{n * marking.correct} marks</b></div>
          <div className="row between"><span className="dim">Answer on</span><b>{omr ? 'OMR sheet' : 'Screen'}</b></div>
        </div>
        <button className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 18 }} disabled={n === 0} onClick={start}>Start test<Icon name="arrowRight" size={18} /></button>
      </aside>
    </div>
  );
}

function History() {
  const s = useStore();
  const done = Object.values(s.tests).filter((t) => t.submittedAt).sort((a, b) => b.submittedAt! - a.submittedAt!);
  if (!done.length) return <Empty card art="sheet" title="No tests yet">Finished tests and their scores are kept here.</Empty>;
  return (
    <div className="card" style={{ overflowX: 'auto' }}>
      <table className="chap-table">
        <thead><tr><th>Test</th><th>Date</th><th className="r">Right</th><th className="r">Wrong</th><th className="r">Time</th><th className="r">Score</th></tr></thead>
        <tbody>
          {done.map((t) => {
            const sc = scoreTest(t);
            return (
              <tr key={t.id}>
                <td><Link to={`/tests/result/${t.id}`} style={{ fontWeight: 600 }}>{t.title}</Link></td>
                <td className="mono">{day(t.submittedAt!)}</td>
                <td className="r num">{sc.correct}</td>
                <td className="r num">{sc.wrong}</td>
                <td className="r mono">{duration(sc.timeSec)}</td>
                <td className="r"><b className="num">{signed(sc.score)}</b><span className="muted"> / {sc.max}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
