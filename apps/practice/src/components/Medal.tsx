import { useId } from 'react';
import type { Metal } from '../lib/medals';

const METAL: Record<Metal, { light: string; mid: string; dark: string; edge: string }> = {
  bronze: { light: '#EDC092', mid: '#C27F45', dark: '#82502A', edge: '#55331A' },
  silver: { light: '#FAFBFC', mid: '#C9CED4', dark: '#858E97', edge: '#59616A' },
  gold: { light: '#FCE9A6', mid: '#E2B94C', dark: '#A27821', edge: '#6E4E10' },
};
const RIBBON: Record<Metal, [string, string, string]> = {
  bronze: ['#6E2B22', '#C8A15A', '#6E2B22'],
  silver: ['#1E3163', '#E6E1D2', '#1E3163'],
  gold: ['#4B5A33', '#C9A24A', '#B4362B'],
};

/** A service medal: striped ribbon and a struck disc with its number or letters. */
export function Medal({ metal, glyph, size = 76 }: { metal: Metal; glyph: string; size?: number }) {
  const id = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const m = METAL[metal];
  const [a, b, c] = RIBBON[metal];
  const fs = glyph.length > 2 ? 15 : glyph.length > 1 ? 19 : 24;
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 80 100" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={m.light} />
          <stop offset=".5" stopColor={m.mid} />
          <stop offset="1" stopColor={m.dark} />
        </linearGradient>
      </defs>
      <path d="M22 2h36v32L40 46 22 34z" fill={a} />
      <path d="M30 2h20v38l-10 6-10-6z" fill={b} />
      <path d="M37 2h6v42l-3 2-3-2z" fill={c} />
      <path d="M22 2h36v32L40 46 22 34z" fill="none" stroke="rgba(0,0,0,.25)" />
      <rect x="31" y="40" width="18" height="8" rx="2" fill={m.mid} stroke={m.edge} strokeWidth="1" />
      <circle cx="40" cy="70" r="27" fill={m.edge} />
      <circle cx="40" cy="70" r="25.5" fill={`url(#${id}d)`} />
      <circle cx="40" cy="70" r="20" fill="none" stroke={m.dark} strokeWidth="1" strokeDasharray="1.5 2" opacity=".7" />
      {Array.from({ length: 12 }).map((_, i) => {
        const ang = (i * 30 * Math.PI) / 180;
        return <circle key={i} cx={40 + Math.cos(ang) * 22.8} cy={70 + Math.sin(ang) * 22.8} r=".9" fill={m.dark} opacity=".6" />;
      })}
      <text x="40" y={70 + fs * 0.36} textAnchor="middle" fontFamily="'Big Shoulders Stencil Display Variable', sans-serif" fontWeight="800" fontSize={fs} fill={m.edge}>{glyph}</text>
    </svg>
  );
}
