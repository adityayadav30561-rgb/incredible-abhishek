import { useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { askedIn, examById, filterQuestions, mainExam, subjectById } from '../content/bank';
import { sections } from '../content/taxonomy';
import type { Question } from '../content/types';
import { Icon } from '../components/Icon';
import { Explanation, Options, Stem } from '../components/QuestionView';

/** Every PYQ of a subject or one of its topics, year by year, to see how the topic is asked. */
export function TopicPyqs() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const sub = subjectById.get(id);
  const topic = params.get('topic') ?? '';
  const exam = params.get('exam') ?? '';
  const newest = params.get('order') === 'new';
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const all = useMemo(() => (sub ? filterQuestions({ subject: [sub.id], source: 'pyq' }).filter((q) => q.year) : []), [sub]);
  if (!sub) return <Navigate to="/bank" replace />;

  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    setParams(p, { replace: true });
  };
  const ch = sub.chapters.find((c) => c.id === topic);
  const inTopic = topic ? all.filter((q) => q.chapter === topic) : all;
  const examsHere = [...new Set(inTopic.map((q) => q.exam))].map((e) => examById.get(e)!).filter(Boolean)
    .sort((a, b) => (a.main ? -1 : b.main ? 1 : a.name.localeCompare(b.name)));
  const shown = exam ? inTopic.filter((q) => q.exam === exam) : inTopic;

  // Years run from the archive's first year (or the earliest PYQ, if older) to the latest.
  const yearsWith = shown.map((q) => q.year!);
  const from = Math.min(mainExam.archiveFrom ?? 2013, ...yearsWith);
  const to = Math.max(mainExam.archiveTo ?? 2026, ...yearsWith);
  const span = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const per = new Map<number, Question[]>();
  for (const q of shown) per.set(q.year!, [...(per.get(q.year!) ?? []), q]);
  for (const qs of per.values()) qs.sort((a, b) => a.exam.localeCompare(b.exam) || (a.sitting ?? '').localeCompare(b.sitting ?? '') || (a.number ?? 0) - (b.number ?? 0));
  const peak = Math.max(1, ...[...per.values()].map((x) => x.length));
  const order = [...per.keys()].sort((a, b) => (newest ? b - a : a - b));
  const asked = span.filter((y) => per.has(y)).length;

  const name = ch ? ch.name : sub.name;
  const section = sections.find((x) => x.id === sub.section);
  const filterQs = `subject=${sub.id}${topic ? `&chapter=${topic}` : ''}&source=pyq${exam ? `&exam=${exam}` : ''}`;

  return (
    <div className="page">
      <div className="crumbs" style={{ marginBottom: 10 }}>
        <Link to="/bank">Question bank</Link><span>/</span><span>{section?.name}</span><span>/</span><Link to={`/bank/s/${sub.id}`}>{sub.name}</Link><span>/</span><span>PYQs</span>
      </div>
      <div className="page-head" style={{ marginBottom: 18 }}>
        <div>
          <h1>{name}: PYQs</h1>
          <p className="num">
            {shown.length
              ? `${shown.length} ${shown.length === 1 ? 'question' : 'questions'}, asked in ${asked} of the ${span.length} years from ${from} to ${to}.`
              : 'No PYQs from this topic in the bank yet.'}
          </p>
        </div>
        {shown.length > 0 && (
          <div className="row wrap">
            <Link className="btn btn-line" to={`/tests?tab=custom&${filterQs}`}><Icon name="clock" size={16} />Test on these</Link>
            <Link className="btn btn-primary" to={`/play?${filterQs}&q=${(newest ? shown : [...shown].sort((a, b) => a.year! - b.year!))[0].id}`}><Icon name="play" size={16} />Practise these</Link>
          </div>
        )}
      </div>

      <div className="pyq-bar">
        <label className="sect-field">
          <span>Topic</span>
          <select className="select-sm" value={topic} onChange={(e) => set('topic', e.target.value)}>
            <option value="">All of {sub.name} ({all.length})</option>
            {sub.chapters.map((c) => {
              const n = all.filter((q) => q.chapter === c.id).length;
              return <option key={c.id} value={c.id} disabled={!n}>{c.name} ({n})</option>;
            })}
          </select>
        </label>
        {examsHere.length > 1 && (
          <div className="sect-field">
            <span>Asked in</span>
            <div className="seg seg-sm">
              <button className={exam ? '' : 'on'} onClick={() => set('exam', '')}>All</button>
              {examsHere.map((e) => <button key={e.id} className={exam === e.id ? 'on' : ''} onClick={() => set('exam', e.id)} title={e.long}>{e.name}</button>)}
            </div>
          </div>
        )}
        <div className="sect-field">
          <span>Order</span>
          <div className="seg seg-sm">
            <button className={newest ? '' : 'on'} onClick={() => set('order', '')}>Oldest first</button>
            <button className={newest ? 'on' : ''} onClick={() => set('order', 'new')}>Newest first</button>
          </div>
        </div>
      </div>

      {shown.length > 0 && (
        <section className="card pad pyq-years" aria-label={`PYQs from ${name}, year by year`}>
          <div className="py-cols" style={{ gridTemplateColumns: `repeat(${span.length}, minmax(0, 1fr))` }}>
            {span.map((y) => {
              const n = per.get(y)?.length ?? 0;
              return (
                <a key={y} href={n ? `#y-${y}` : undefined} className={`py-col${n ? '' : ' none'}`} title={`${y}: ${n} ${n === 1 ? 'question' : 'questions'}`}
                  onClick={(e) => { if (!n) return; e.preventDefault(); document.getElementById(`y-${y}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
                  <span className="py-track"><span className="py-fill" style={{ height: `${(n / peak) * 100}%` }} /></span>
                  <span className="py-n num">{n || '·'}</span>
                  <span className="py-y num">{String(y).slice(2)}</span>
                </a>
              );
            })}
          </div>
          <p className="py-cap">Questions a year, {from} to {to}. Tap a year to jump to it.</p>
        </section>
      )}

      {order.map((y) => (
        <section key={y} id={`y-${y}`} className="pyq-year">
          <div className="sec-label"><h2 className="num">{y}</h2><span className="mono num">{per.get(y)!.length} {per.get(y)!.length === 1 ? 'question' : 'questions'}</span></div>
          <div className="stack" style={{ gap: 12 }}>
            {per.get(y)!.map((q) => {
              const isOpen = !!open[q.id];
              return (
                <article key={q.id} className="card pad pyq-q">
                  <div className="pyq-meta">
                    <span className="tag pyq">{askedIn(q)}{q.number ? ` · Q${q.number}` : ''}</span>
                    {!topic && <span className="code">{sub.chapters.find((c) => c.id === q.chapter)?.name}</span>}
                    {q.disputed && <span className="code" style={{ color: 'var(--brass-700)' }}>Answer open to doubt</span>}
                  </div>
                  <Stem q={q} />
                  <Options q={q} picked={undefined} reveal={isOpen} />
                  <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
                    <button className="btn btn-line btn-sm" aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [q.id]: !isOpen }))}>
                      <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} size={15} />{isOpen ? 'Hide the answer' : 'Show the answer'}
                    </button>
                    <Link className="btn btn-ghost btn-sm" to={`/play?ids=${q.id}&title=${encodeURIComponent(askedIn(q))}&back=${encodeURIComponent(`/bank/s/${sub.id}/pyqs?${params.toString()}`)}`}>Answer it in practice<Icon name="arrowRight" size={15} /></Link>
                  </div>
                  {isOpen && <Explanation q={q} />}
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
