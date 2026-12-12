import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Empty } from './Empty';

/** Width of the chart's box, so the SVG is drawn at 1:1 and its labels keep their size. */
function useWidth(fallback: number) {
  const [el, ref] = useState<HTMLDivElement | null>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => { ro.disconnect(); };
  }, [el]);
  return [ref, w] as const;
}
import { addDays, today } from '../lib/store';

/** Progress ring for a single proportion. */
export function Ring({ value, size = 88, stroke = 8, color = 'var(--brass)', track = 'rgba(255,255,255,.14)', children }: {
  value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${c * v} ${c}`} style={{ transition: 'stroke-dasharray .6s ease' }} />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  );
}

/** Stacked right / wrong / untouched bar. Wrong carries a hatch so it never relies on colour alone. */
export function StackBar({ correct, wrong, total, title }: { correct: number; wrong: number; total: number; title?: string }) {
  const pc = total ? (correct / total) * 100 : 0;
  const pw = total ? (wrong / total) * 100 : 0;
  return (
    <div className="sbar" role="img" aria-label={title ?? `${correct} right, ${wrong} wrong, ${total - correct - wrong} not attempted`} title={title ?? `${correct} right · ${wrong} wrong · ${total - correct - wrong} not attempted`}>
      {pc > 0 && <i className="c" style={{ width: `${pc}%` }} />}
      {pw > 0 && <i className="w" style={{ width: `${pw}%` }} />}
      <i className="n" />
    </div>
  );
}

/** A GitHub-style calendar of questions answered per day, last `weeks` weeks, one olive ramp. */
export function Calendar({ days, weeks = 18 }: { days: Record<string, number>; weeks?: number }) {
  const [hover, setHover] = useState<{ k: string; n: number; x: number; y: number } | null>(null);
  const cells = useMemo(() => {
    const t = today();
    const [y, m, d] = t.split('-').map(Number);
    const dow = (new Date(y, m - 1, d).getDay() + 6) % 7; // Monday first
    const start = addDays(t, -(weeks - 1) * 7 - dow);
    const out: { k: string; n: number; future: boolean }[] = [];
    for (let i = 0; i < weeks * 7; i++) {
      const k = addDays(start, i);
      out.push({ k, n: days[k] ?? 0, future: k > t });
    }
    return out;
  }, [days, weeks]);
  const level = (n: number) => (n === 0 ? 0 : n < 10 ? 1 : n < 25 ? 2 : n < 50 ? 3 : 4);
  return (
    <div className="chart" onMouseLeave={() => setHover(null)}>
      <div className="cal" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}>
        {cells.map((c) => (
          <i key={c.k} data-l={level(c.n)} className={c.future ? 'future' : undefined}
            onMouseEnter={(e) => {
              const box = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
              const r = e.currentTarget.getBoundingClientRect();
              setHover({ k: c.k, n: c.n, x: r.left - box.left + r.width / 2, y: r.top - box.top });
            }} />
        ))}
      </div>
      {hover && (
        <div className="tip" style={{ left: hover.x, top: hover.y }}>
          <b>{hover.n} {hover.n === 1 ? 'question' : 'questions'}</b> <span className="mono">{new Date(hover.k).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
        </div>
      )}
    </div>
  );
}

export function CalendarScale() {
  return (
    <span className="cal-scale">
      Less
      {[0, 1, 2, 3, 4].map((l) => <i key={l} style={{ background: `var(--heat-${l})` }} />)}
      More
    </span>
  );
}

/** Single-series line over time with a crosshair tooltip. Values 0 to 100 (percent). */
export function LineChart({ points, height = 180, unit = '%', label }: { points: { x: string; y: number; n?: number }[]; height?: number; unit?: string; label: string }) {
  const [hi, setHi] = useState<number | null>(null);
  const [ref, W] = useWidth(600);
  const H = height, P = { l: 34, r: 14, t: 14, b: 26 };
  if (points.length < 2)
    return <div ref={ref}><Empty compact art="chart" title="Not enough days yet">Practise on at least two days to see a trend.</Empty></div>;
  const max = 100;
  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / (points.length - 1);
  const y = (v: number) => P.t + (1 - v / max) * (H - P.t - P.b);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)} ${y(p.y)}`).join('');
  const area = `${d}L${x(points.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`;
  const ticks = [0, 25, 50, 75, 100];
  const p = hi !== null ? points[hi] : null;
  return (
    <div className="chart" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const i = Math.round(((px - P.l) / (W - P.l - P.r)) * (points.length - 1));
          setHi(Math.max(0, Math.min(points.length - 1, i)));
        }}
        onMouseLeave={() => setHi(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid" x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} />
            <text className="axis" x={P.l - 8} y={y(t) + 3.5} textAnchor="end">{t}</text>
          </g>
        ))}
        <path d={area} fill="var(--olive-500)" opacity={0.1} />
        <path d={d} fill="none" stroke="var(--olive-500)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {[0, points.length - 1].map((i) => (
          <text key={i} className="axis" x={x(i)} y={H - 6} textAnchor={i ? 'end' : 'start'}>{points[i].x}</text>
        ))}
        <circle cx={x(points.length - 1)} cy={y(points[points.length - 1].y)} r={4.5} fill="var(--olive-500)" stroke="var(--surface)" strokeWidth={2} />
        {p && hi !== null && (
          <g>
            <line x1={x(hi)} x2={x(hi)} y1={P.t} y2={H - P.b} stroke="var(--fg-3)" strokeWidth={1} />
            <circle cx={x(hi)} cy={y(p.y)} r={5} fill="var(--olive-500)" stroke="var(--surface)" strokeWidth={2} />
          </g>
        )}
      </svg>
      {p && hi !== null && (
        <div className="tip" style={{ left: `${(x(hi) / W) * 100}%`, top: `${(y(p.y) / H) * 100}%` }}>
          <b>{Math.round(p.y)}{unit}</b> <span className="mono">{p.x}{p.n !== undefined ? ` · ${p.n} answered` : ''}</span>
        </div>
      )}
    </div>
  );
}

/** Time spent on each question of a test, as columns; wrong ones hatched. */
export function TimeColumns({ items, label }: { items: { n: number; sec: number; status: 'correct' | 'wrong' | 'skipped' }[]; label: string }) {
  const [hi, setHi] = useState<number | null>(null);
  const [ref, W] = useWidth(640);
  const H = 190, P = { l: 34, r: 8, t: 10, b: 22 };
  const max = Math.max(30, ...items.map((i) => i.sec));
  const top = Math.ceil(max / 30) * 30;
  const band = (W - P.l - P.r) / items.length;
  const bw = Math.max(2, Math.min(24, band - 2));
  const y = (v: number) => P.t + (1 - v / top) * (H - P.t - P.b);
  const it = hi !== null ? items[hi] : null;
  return (
    <div className="chart" ref={ref} onMouseLeave={() => setHi(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label}>
        <defs>
          <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="5" height="5" fill="var(--red)" />
            <line x1="0" y1="0" x2="0" y2="5" stroke="rgba(255,255,255,.45)" strokeWidth="2" />
          </pattern>
        </defs>
        {[0, top / 2, top].map((t) => (
          <g key={t}>
            <line className="grid" x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} />
            <text className="axis" x={P.l - 8} y={y(t) + 3.5} textAnchor="end">{t < 60 ? `${t}s` : `${Math.round(t / 60)}m`}</text>
          </g>
        ))}
        {items.map((i, k) => {
          const h = Math.max(1, y(0) - y(i.sec));
          const x = P.l + k * band + (band - bw) / 2;
          const fill = i.status === 'correct' ? 'var(--green)' : i.status === 'wrong' ? 'url(#hatch)' : 'var(--line-2)';
          const r = Math.min(4, bw / 2, h);
          return (
            <g key={k} onMouseEnter={() => setHi(k)}>
              <rect x={P.l + k * band} y={P.t} width={band} height={H - P.t - P.b} fill="transparent" />
              <path d={`M${x} ${y(0)}V${y(0) - h + r}Q${x} ${y(0) - h} ${x + r} ${y(0) - h}H${x + bw - r}Q${x + bw} ${y(0) - h} ${x + bw} ${y(0) - h + r}V${y(0)}Z`} fill={fill} opacity={hi === null || hi === k ? 1 : 0.55} />
            </g>
          );
        })}
        <text className="axis" x={P.l} y={H - 4}>Q1</text>
        <text className="axis" x={W - P.r} y={H - 4} textAnchor="end">Q{items.length}</text>
      </svg>
      {it && hi !== null && (
        <div className="tip" style={{ left: `${((P.l + hi * band + band / 2) / W) * 100}%`, top: `${(y(it.sec) / H) * 100}%` }}>
          <b>Q{it.n}</b> <span className="mono">{it.sec}s · {it.status === 'skipped' ? 'not answered' : it.status === 'correct' ? 'right' : 'wrong'}</span>
        </div>
      )}
    </div>
  );
}
