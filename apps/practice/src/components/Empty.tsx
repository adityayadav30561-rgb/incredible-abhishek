import type { ReactNode } from 'react';

/*
 * Empty states with a small spot illustration. Every drawing uses the same parts: a soft disc,
 * the object in the ink line colour, and one brass accent, so they follow the theme in dark mode.
 */
const ink = { fill: 'none', stroke: 'var(--fg-2)', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const brass = { ...ink, stroke: 'var(--brass)', strokeWidth: 2.6 } as const;
const dot = (cx: number, cy: number, on = false) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={3.2} {...ink} {...(on ? { fill: 'var(--brass)', stroke: 'var(--brass)' } : {})} />;

const arts = {
  // A shield with a tick: nothing left to do.
  clear: <>
    <path d="M48 20 28 27.5V43c0 13.5 8.6 21.6 20 26 11.4-4.4 20-12.5 20-26V27.5z" {...ink} />
    <path d="m38.5 44.5 7 7 13-14" {...brass} />
    <path d="M20 22l3 3M76 22l-3 3M18 52h4M74 52h4" {...brass} strokeWidth={2} />
  </>,
  // A calendar with the next day ringed.
  calendar: <>
    <rect x="25" y="27" width="46" height="42" rx="4" {...ink} />
    <path d="M25 38h46M36 22v9M60 22v9" {...ink} />
    {[[36, 48], [48, 48], [60, 48], [36, 59], [48, 59]].map(([x, y]) => dot(x, y))}
    <circle cx="60" cy="59" r="5" {...brass} />
  </>,
  // Axes waiting for a line.
  chart: <>
    <path d="M26 24v44h46" {...ink} />
    <path d="M33 60l10-11 9 6 13-17" {...brass} strokeDasharray="1 6" />
    {[[33, 60], [43, 49], [52, 55], [65, 38]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={2.6} fill="var(--brass)" />)}
  </>,
  // An OMR sheet on a clipboard.
  sheet: <>
    <rect x="29" y="22" width="38" height="50" rx="4" {...ink} />
    <rect x="40" y="18" width="16" height="8" rx="2" {...ink} fill="var(--surface)" />
    {[36, 47, 58].flatMap((y, row) => [38, 46, 54, 62].map((x, i) => dot(x - 1, y + 2, i === [1, 3, 0][row])))}
  </>,
  // A lens over a page.
  search: <>
    <rect x="24" y="20" width="34" height="44" rx="3" {...ink} />
    <path d="M31 31h20M31 39h20M31 47h12" {...ink} />
    <circle cx="58" cy="57" r="12" {...brass} fill="var(--surface)" />
    <path d="m66.5 65.5 9 9" {...brass} strokeWidth={3.4} />
  </>,
  // A funnel that let nothing through.
  filter: <>
    <path d="M22 26h52L55 48v17l-14 7V48z" {...ink} />
    <path d="M30 18l2 4M48 15v5M66 18l-2 4" {...brass} strokeWidth={2} />
  </>,
  // Two speech bubbles.
  chat: <>
    <path d="M20 29a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v15a6 6 0 0 1-6 6H38l-10 8v-8a8 8 0 0 1-8-6z" {...ink} />
    <path d="M47 54h19a6 6 0 0 0 6-6V39" {...brass} />
    <path d="M30 34h20M30 41h12" {...ink} />
  </>,
  // A compass whose needle is still swinging.
  compass: <>
    <circle cx="48" cy="46" r="25" {...ink} />
    <path d="M48 23v5M48 64v5M25 46h5M66 46h5" {...ink} />
    <path d="M55 33 50.5 48.5 41 59l4.5-15.5z" {...brass} />
    <circle cx="48" cy="46" r="2.4" fill="var(--brass)" />
  </>,
  // A sealed envelope: on its way.
  dispatch: <>
    <rect x="22" y="30" width="52" height="34" rx="3" {...ink} />
    <path d="m23 33 25 18 25-18" {...ink} />
    <circle cx="66" cy="60" r="8" fill="var(--brass)" />
    <path d="m62.8 60 2.2 2.2 4.2-4.4" fill="none" stroke="var(--surface)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </>,
  // A warning sign.
  alert: <>
    <path d="M48 20 20 68h56z" {...ink} />
    <path d="M48 38v14" {...brass} strokeWidth={3.2} />
    <circle cx="48" cy="59.5" r="2.4" fill="var(--brass)" />
  </>,
  // A podium.
  podium: <>
    <path d="M20 70V52h18v18M38 70V40h20v30M58 70V58h18v12M16 70h64" {...ink} />
    <path d="m48 22 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" {...brass} strokeWidth={2.2} />
  </>,
};
export type SpotArt = keyof typeof arts;

export function Spot({ art, size = 96 }: { art: SpotArt; size?: number }) {
  return (
    <svg className="spot" width={size} height={size} viewBox="0 0 96 96" aria-hidden="true">
      <circle cx="48" cy="48" r="44" fill="var(--sunk)" />
      {arts[art]}
    </svg>
  );
}

/** An empty state: the drawing, one line in bold, an explanation, and what to do next. */
export function Empty({ art, title, children, action, card = false, compact = false }: {
  art: SpotArt; title: string; children?: ReactNode; action?: ReactNode; card?: boolean; compact?: boolean;
}) {
  return (
    <div className={`empty empty-spot${card ? ' card' : ''}${compact ? ' compact' : ''}`}>
      <Spot art={art} size={compact ? 64 : 96} />
      <b className="empty-title">{title}</b>
      {children && <p>{children}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}
