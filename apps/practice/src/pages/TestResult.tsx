import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { byId, chapterName, qCode, subjectById } from '../content/bank';
import { TimeColumns } from '../components/Charts';
import { Icon } from '../components/Icon';
import { Explanation, Options, Stem } from '../components/QuestionView';
import { clock, day, duration, pct, plural } from '../lib/format';
import { rankForXp } from '../lib/ranks';
import { actions, scoreTest, useStore, type Confidence, type State, type TestSession } from '../lib/store';
import { toast } from '../lib/toast';

type Filter = 'all' | 'wrong' | 'skipped' | 'marked' | 'guess';
const CONF_NAME: Record<Confidence, string> = { sure: 'Sure', likely: 'Fairly sure', guess: 'Guessing' };

export function TestResult() {
  const { id = '' } = useParams();
  const s = useStore();
  const t = s.tests[id];
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>('wrong');
  const [open, setOpen] = useState<string | null>(null);

  const data = useMemo(() => (t ? analyse(t, s) : null), [t, s]);
  if (!t) return <Navigate to="/tests" replace />;
  if (!t.submittedAt) return <Navigate to={`/tests/run/${t.id}`} replace />;
  const { sc, bySubject, conf, items, insights, previous } = data!;

  const retake = (ids: string[], title: string) => {
    const nid = actions.startTest({ kind: 'retake', title, questionIds: ids, durationSec: t.durationSec ? Math.max(60, Math.round((t.durationSec / t.questionIds.length) * ids.length)) : 0, marking: t.marking, omr: t.omr });
    navigate(`/tests/run/${nid}`);
  };
  const missed = t.questionIds.filter((q) => t.answers[q] !== byId.get(q)?.answer);

  const shown = t.questionIds.filter((q) => {
    const a = t.answers[q];
    if (filter === 'wrong') return a !== undefined && a !== byId.get(q)?.answer;
    if (filter === 'skipped') return a === undefined;
    if (filter === 'marked') return t.review[q];
    if (filter === 'guess') return t.conf[q] === 'guess';
    return true;
  });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <Link to="/tests?tab=history" className="code" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="chevronLeft" size={14} />Test history</Link>
          <h1 style={{ marginTop: 8 }}>{t.title}</h1>
          <p>Submitted {day(t.submittedAt)} · {plural(t.questionIds.length, 'question')} · marking +{t.marking.correct} / −{Math.round(Math.abs(t.marking.wrong) * 100) / 100}{t.omr ? ' · OMR sheet' : ''}</p>
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn btn-line" onClick={() => shareCard(t, s).catch(() => toast('Could not make the image'))}><Icon name="share" size={17} />Result card</button>
          {missed.length > 0 && <button className="btn btn-primary" onClick={() => retake(missed, `${t.title} · retake`)}><Icon name="repeat" size={17} />Retake {missed.length} missed</button>}
        </div>
      </div>

      <section className="card score-hero" style={{ marginBottom: 20 }}>
        <div className="score-main topo">
          <span className="mono">Score</span>
          <div className="row" style={{ alignItems: 'baseline', gap: 10, marginTop: 8 }}>
            <span className="stencil">{sc.score}</span>
            <span className="mono" style={{ fontSize: 16 }}>/ {sc.max}</span>
          </div>
          <p>
            {pct(Math.max(0, sc.score), sc.max)}% of the maximum.
            {previous !== null && ` ${sc.score >= previous ? 'Up' : 'Down'} ${Math.abs(Math.round((sc.score - previous) * 100) / 100)} on your last attempt at this paper.`}
          </p>
        </div>
        <div className="score-cells">
          <div><b className="num" style={{ color: 'var(--green)' }}>{sc.correct}</b><span>Right · +{sc.correct * t.marking.correct}</span></div>
          <div><b className="num" style={{ color: 'var(--red)' }}>{sc.wrong}</b><span>Wrong · −{sc.lost}</span></div>
          <div><b className="num">{sc.skipped}</b><span>Left blank</span></div>
          <div><b className="num">{pct(sc.correct, sc.correct + sc.wrong)}%</b><span>Accuracy of attempts</span></div>
          <div><b className="num">{clock(sc.timeSec)}</b><span>Time{t.durationSec ? ` of ${duration(t.durationSec)}` : ''}</span></div>
          <div><b className="num">{sc.correct + sc.wrong ? Math.round(sc.timeSec / (sc.correct + sc.wrong)) : 0}s</b><span>Per attempted question</span></div>
        </div>
      </section>

      <div className="two" style={{ marginBottom: 20 }}>
        <section className="card">
          <div className="card-head"><h3>What this test says</h3></div>
          {insights.map((x, i) => (
            <div key={i} className="insight">
              <span className="ico"><Icon name={x.icon} size={18} /></span>
              <div><b>{x.title}</b><p>{x.body}</p></div>
            </div>
          ))}
        </section>
        <section className="card">
          <div className="card-head"><h3>By subject</h3></div>
          <div style={{ overflowX: 'auto' }}>
            <table className="chap-table">
              <thead><tr><th>Subject</th><th className="r">Qs</th><th className="r">Right</th><th className="r">Wrong</th><th className="r">Marks</th></tr></thead>
              <tbody>
                {bySubject.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 600 }}>{r.name}</td>
                    <td className="r num">{r.n}</td>
                    <td className="r num">{r.correct}</td>
                    <td className="r num">{r.wrong}</td>
                    <td className="r num"><b>{r.marks}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="card" style={{ marginBottom: 20 }}>
        <div className="card-head">
          <h3>How sure you were</h3>
          <span className="code">From the confidence you tagged</span>
        </div>
        <div className="conf-grid">
          {(['sure', 'likely', 'guess'] as Confidence[]).map((c) => {
            const v = conf[c];
            return (
              <div key={c}>
                <span className="code">{CONF_NAME[c]} · {plural(v.n, 'answer')}</span>
                <b className="num">{v.n ? `${pct(v.right, v.n)}%` : '—'}</b>
                <p>{v.n ? `${v.right} right, ${v.n - v.right} wrong. Net ${v.net >= 0 ? '+' : ''}${v.net} marks.` : 'None tagged.'}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card pad" style={{ marginBottom: 20 }}>
        <div className="row between wrap" style={{ marginBottom: 14, gap: 10 }}>
          <h3>Time on each question</h3>
          <div className="legend">
            <span><i className="c" />Right</span>
            <span><i className="w" />Wrong</span>
            <span><i className="n" />Blank</span>
          </div>
        </div>
        <TimeColumns items={items} label={`Seconds spent on each of ${items.length} questions`} />
      </section>

      <section>
        <div className="list-head">
          <h2 style={{ fontSize: 28 }}>Review</h2>
          <div className="seg" style={{ flexWrap: 'wrap' }}>
            {([['wrong', `Wrong ${sc.wrong}`], ['skipped', `Blank ${sc.skipped}`], ['marked', `Marked ${Object.keys(t.review).length}`], ['guess', `Guessed ${conf.guess.n}`], ['all', `All ${t.questionIds.length}`]] as [Filter, string][]).map(([f, l]) => (
              <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{l}</button>
            ))}
          </div>
        </div>
        <div className="card q-list">
          {shown.length === 0 && <div className="empty"><p>Nothing here.</p></div>}
          {shown.map((qid) => {
            const q = byId.get(qid);
            if (!q) return null;
            const i = t.questionIds.indexOf(qid);
            const a = t.answers[qid];
            const st = a === undefined ? 'skipped' : a === q.answer ? 'correct' : 'wrong';
            const isOpen = open === qid;
            return (
              <div key={qid} style={{ borderTop: '1px solid var(--line)' }}>
                <button className="q-row" style={{ width: '100%', textAlign: 'left', border: 0, background: 'none', borderTop: 0 }} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : qid)}>
                  <span className="qn">Q{i + 1}</span>
                  <div>
                    <div className="q-t">{q.text}</div>
                    <div className="q-meta">
                      <span className="code">{qCode(q)} · {chapterName(q.subject, q.chapter)}</span>
                      {t.spent[qid] ? <span className="code">{Math.round(t.spent[qid] / 1000)}s</span> : null}
                      {t.conf[qid] && <span className="code">{CONF_NAME[t.conf[qid]]}</span>}
                    </div>
                  </div>
                  <span className="end">
                    <span className={`bub ${st}`} aria-label={st}>{st === 'correct' ? <Icon name="check" size={12} stroke={3} /> : st === 'wrong' ? <Icon name="x" size={12} stroke={3} /> : null}</span>
                    <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} size={16} />
                  </span>
                </button>
                {isOpen && (
                  <div style={{ padding: '4px 20px 20px' }}>
                    <Stem q={q} />
                    <Options q={q} picked={a} reveal />
                    {a === undefined && <p className="dim" style={{ marginTop: 10, fontSize: 14 }}>You left this blank.</p>}
                    <Explanation q={q} />
                    <div className="row wrap" style={{ gap: 8, marginTop: 14 }}>
                      <button className={`btn btn-sm ${s.bookmarks[qid] ? 'btn-brass' : 'btn-line'}`} onClick={() => actions.toggleBookmark(qid)}><Icon name="bookmark" size={15} filled={!!s.bookmarks[qid]} />{s.bookmarks[qid] ? 'Bookmarked' : 'Bookmark'}</button>
                      <Link className="btn btn-sm btn-ghost" to={`/play?ids=${qid}&title=${encodeURIComponent('Single question')}&back=${encodeURIComponent(`/tests/result/${t.id}`)}`}>Open in practice<Icon name="arrowRight" size={15} /></Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

type Insight = { icon: 'target' | 'alert' | 'clock' | 'bolt' | 'chart' | 'check'; title: string; body: string };

function analyse(t: TestSession, s: State) {
  const sc = scoreTest(t);
  const mark = (right: boolean) => (right ? t.marking.correct : t.marking.wrong);
  const r2 = (n: number) => Math.round(n * 100) / 100;

  const subj = new Map<string, { id: string; name: string; n: number; correct: number; wrong: number; marks: number }>();
  const conf: Record<Confidence, { n: number; right: number; net: number }> = { sure: { n: 0, right: 0, net: 0 }, likely: { n: 0, right: 0, net: 0 }, guess: { n: 0, right: 0, net: 0 } };
  const items = t.questionIds.map((qid, i) => {
    const q = byId.get(qid)!;
    const a = t.answers[qid];
    const row = subj.get(q.subject) ?? { id: q.subject, name: subjectById.get(q.subject)?.name ?? q.subject, n: 0, correct: 0, wrong: 0, marks: 0 };
    row.n++;
    if (a !== undefined) {
      const right = a === q.answer;
      if (right) row.correct++; else row.wrong++;
      row.marks = r2(row.marks + mark(right));
      const c = t.conf[qid];
      if (c) { conf[c].n++; if (right) conf[c].right++; conf[c].net = r2(conf[c].net + mark(right)); }
    }
    subj.set(q.subject, row);
    return { n: i + 1, sec: Math.round((t.spent[qid] ?? 0) / 1000), status: (a === undefined ? 'skipped' : a === q.answer ? 'correct' : 'wrong') as 'correct' | 'wrong' | 'skipped' };
  });
  const bySubject = [...subj.values()].sort((a, b) => b.n - a.n);

  const insights: Insight[] = [];
  const penalty = Math.abs(t.marking.wrong);
  if (penalty > 0 && conf.guess.n >= 2) {
    const p = conf.guess.right / conf.guess.n;
    const breakEven = penalty / (t.marking.correct + penalty);
    insights.push(p > breakEven
      ? { icon: 'check', title: 'Your guesses paid', body: `${pct(conf.guess.right, conf.guess.n)}% of your guesses were right; anything above ${Math.round(breakEven * 100)}% earns marks under this marking. Net ${conf.guess.net >= 0 ? '+' : ''}${conf.guess.net}.` }
      : { icon: 'alert', title: 'Guessing cost you', body: `Only ${pct(conf.guess.right, conf.guess.n)}% of guesses were right, below the ${Math.round(breakEven * 100)}% needed to break even. Guess only after striking out two options.` });
  }
  if (conf.sure.n >= 3 && conf.sure.right / conf.sure.n < 0.8) {
    insights.push({ icon: 'alert', title: 'Overconfident on some', body: `${conf.sure.n - conf.sure.right} of the answers you were sure about were wrong. Those are misconceptions worth a note each; they are already in your revision queue.` });
  }
  if (sc.lost > 0) insights.push({ icon: 'target', title: `${sc.lost} marks lost to negative marking`, body: `Leaving those ${sc.wrong} blank would have scored ${r2(sc.score + sc.lost)}. Wrong answers are queued for revision.` });
  const attemptedTimes = items.filter((x) => x.status !== 'skipped' && x.sec > 0);
  if (attemptedTimes.length >= 4) {
    const avg = (xs: typeof items) => (xs.length ? xs.reduce((a, b) => a + b.sec, 0) / xs.length : 0);
    const r = avg(attemptedTimes.filter((x) => x.status === 'correct'));
    const w = avg(attemptedTimes.filter((x) => x.status === 'wrong'));
    if (w > r * 1.3 && r > 0) insights.push({ icon: 'clock', title: 'Long thinks went wrong', body: `You spent ${Math.round(w)}s on average on wrong answers against ${Math.round(r)}s on right ones. If a question runs past a minute and a half, mark it and move on.` });
  }
  const best = bySubject.filter((x) => x.n >= 3).sort((a, b) => b.correct / b.n - a.correct / a.n);
  if (best.length >= 2) {
    const lo = best[best.length - 1];
    insights.push({ icon: 'chart', title: `${lo.name} needs work`, body: `${lo.correct} of ${lo.n} right, your lowest here. ${best[0].name} was your strongest at ${pct(best[0].correct, best[0].n)}%.` });
  }
  if (!insights.length) insights.push({ icon: 'bolt', title: 'Clean paper', body: sc.wrong === 0 ? 'No wrong answers. Raise the bar with a harder or longer test.' : 'Tag how sure you are on each answer next time to see where marks leak.' });

  const prior = Object.values(s.tests).filter((x) => x.submittedAt && x.id !== t.id && x.paperId && x.paperId === t.paperId && x.submittedAt < t.submittedAt!).sort((a, b) => b.submittedAt! - a.submittedAt!);
  const previous = prior.length ? scoreTest(prior[0]).score : null;
  return { sc, bySubject, conf, items, insights, previous };
}

/** Draws a shareable result card and shares or downloads it. */
async function shareCard(t: TestSession, s: State) {
  await document.fonts.ready;
  const sc = scoreTest(t);
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const display = "'Big Shoulders Display Variable', 'Arial Narrow', sans-serif";
  const stencil = "'Big Shoulders Stencil Display Variable', 'Big Shoulders Display Variable', sans-serif";
  const mono = "'IBM Plex Mono', monospace";
  g.fillStyle = '#0b1530'; g.fillRect(0, 0, W, H);
  // Contour rings, as on the site.
  g.strokeStyle = 'rgba(201,162,74,.10)'; g.lineWidth = 2;
  for (let r = 80; r < 1400; r += 46) { g.beginPath(); g.ellipse(W * 0.82, H * 0.2, r * 1.2, r, -0.4, 0, Math.PI * 2); g.stroke(); }
  g.strokeStyle = '#c9a24a'; g.lineWidth = 4;
  const m = 60, L = 48;
  for (const [x, y, dx, dy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) {
    g.beginPath(); g.moveTo(x, y + dy * L); g.lineTo(x, y); g.lineTo(x + dx * L, y); g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,.6)'; g.font = `500 28px ${mono}`;
  g.fillText('INCREDIBLE ABHISHEK · PRACTICE', 110, 150);
  g.fillStyle = '#fff'; g.font = `800 84px ${display}`;
  wrap(g, t.title.toUpperCase(), 110, 260, W - 220, 88, 2);
  g.fillStyle = '#e0c37c'; g.font = `800 380px ${stencil}`;
  g.fillText(String(sc.score), 100, 720);
  const sw = g.measureText(String(sc.score)).width;
  g.fillStyle = 'rgba(255,255,255,.6)'; g.font = `500 52px ${mono}`;
  g.fillText(`/ ${sc.max}`, 120 + sw, 720);
  const cells: [string, string][] = [['RIGHT', String(sc.correct)], ['WRONG', String(sc.wrong)], ['BLANK', String(sc.skipped)], ['ACCURACY', `${pct(sc.correct, sc.correct + sc.wrong)}%`]];
  cells.forEach(([k, v], i) => {
    const x = 110 + i * 215;
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, 800, 195, 170);
    g.fillStyle = '#fff'; g.font = `800 92px ${stencil}`; g.fillText(v, x + 22, 905);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.font = `500 22px ${mono}`; g.fillText(k, x + 24, 948);
  });
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `500 30px ${mono}`;
  g.fillText(`TIME ${clock(sc.timeSec)}   ·   ${day(t.submittedAt!).toUpperCase()}`, 110, 1050);
  g.fillText(`RANK  ${rankForXp(s.xp).name.toUpperCase()}`, 110, 1100);
  g.fillStyle = '#c9a24a'; g.font = `800 40px ${display}`;
  g.fillText('ACE DEFENCE · CAPF AC', 110, 1240);

  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
  if (!blob) throw new Error('no image');
  const file = new File([blob], 'capf-result.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: t.title }); return; } catch { /* fall through to download */ }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Result card saved');
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number, lines: number) {
  const words = text.split(' ');
  let line = '', n = 0;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > max && line) {
      g.fillText(line, x, y + n * lh);
      line = w; n++;
      if (n >= lines) return;
    } else line = test;
  }
  if (line && n < lines) g.fillText(line, x, y + n * lh);
}
