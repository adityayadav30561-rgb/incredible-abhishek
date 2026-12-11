import { useId, type ReactNode } from 'react';
import type { RankId } from '../lib/ranks';
import { EMBLEM_H, EMBLEM_LIGHT, EMBLEM_LINES, EMBLEM_SILHOUETTE, EMBLEM_W } from './emblemPaths';

/*
 * CAPF rank insignia, ported from the appdevelopment repo (Insignia.tsx, svgParts.tsx,
 * emblemPaths.ts) from react-native-svg to plain SVG. Drawing is unchanged; the force
 * shoulder title is a prop here instead of coming from the app's game store.
 */

type Metal = { light: string; mid: string; dark: string; edge: string };

/** White-metal devices, as worn on CAPF shoulder boards. */
const S: Metal = { light: '#FFFFFF', mid: '#D5D9DD', dark: '#8E979F', edge: '#4A5258' };

type Device = 'emblem' | 'star' | 'stars2' | 'sword';
type Spec = { kind: 'board' | 'sleeve'; devices?: Device[]; strip?: boolean; chevrons?: number };

/** Gazetted officers and SOs on shoulder boards, HC and below on the sleeve. */
const SPEC: Record<RankId, Spec> = {
  ct: { kind: 'sleeve', chevrons: 0 },
  sct: { kind: 'sleeve', chevrons: 2 },
  hc: { kind: 'sleeve', chevrons: 3 },
  asi: { kind: 'board', devices: ['star'], strip: true },
  si: { kind: 'board', devices: ['star', 'star'], strip: true },
  insp: { kind: 'board', devices: ['star', 'star', 'star'], strip: true },
  ac: { kind: 'board', devices: ['star', 'star', 'star'] },
  dc: { kind: 'board', devices: ['emblem'] },
  tic: { kind: 'board', devices: ['emblem', 'star'] },
  comdt: { kind: 'board', devices: ['emblem', 'star', 'star'] },
  dig: { kind: 'board', devices: ['emblem', 'star', 'stars2'] },
  ig: { kind: 'board', devices: ['star', 'sword'] },
  dg: { kind: 'board', devices: ['emblem', 'sword'] },
};

const H: Record<Device, number> = { emblem: 49, star: 29, stars2: 27, sword: 36 };
const SCALE: Record<Device, number> = { emblem: 1.15, star: 1, stars2: 1, sword: 1.16 };

const BOARD = 'M12 44 L50 8 L88 44 V164 H12 Z';
const PATCH = 'M10 34 H90 V150 H10 Z';

const pt = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
};

/** A cut-metal star: every point split into a lit and a shaded facet. */
function FacetStar({ cx, cy, r, inner = 0.42, points = 5, metal, rotate = -90, strokeWidth = 0.6 }: {
  cx: number; cy: number; r: number; inner?: number; points?: number; metal: Metal; rotate?: number; strokeWidth?: number;
}) {
  const step = 360 / points;
  const facets: ReactNode[] = [];
  const outline: string[] = [];
  for (let k = 0; k < points; k++) {
    const a = rotate + k * step;
    const [ox, oy] = pt(cx, cy, r, a);
    const [ix1, iy1] = pt(cx, cy, r * inner, a - step / 2);
    const [ix2, iy2] = pt(cx, cy, r * inner, a + step / 2);
    const leftLit = Math.cos(((a - step / 4 + 135) * Math.PI) / 180) > 0;
    facets.push(
      <polygon key={`a${k}`} points={`${cx},${cy} ${ix1},${iy1} ${ox},${oy}`} fill={leftLit ? metal.light : metal.mid} />,
      <polygon key={`b${k}`} points={`${cx},${cy} ${ox},${oy} ${ix2},${iy2}`} fill={leftLit ? metal.mid : metal.dark} />,
    );
    outline.push(`${ix1},${iy1}`, `${ox},${oy}`);
  }
  return (
    <g>
      {facets}
      <polygon points={outline.join(' ')} fill="none" stroke={metal.edge} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </g>
  );
}

/** The national emblem (lion capital) in white metal, 40 units tall, centred on (cx, cy). */
function Emblem({ cx, cy }: { cx: number; cy: number }) {
  const h = 40;
  const k = h / EMBLEM_H;
  const w = EMBLEM_W * k;
  return (
    <g transform={`translate(${cx - w / 2} ${cy - h / 2}) scale(${k})`}>
      <path d={EMBLEM_SILHOUETTE} fill="#9AA2AA" fillRule="evenodd" />
      <path d={EMBLEM_LIGHT} fill="#F4F6F8" fillRule="evenodd" />
      <path d={EMBLEM_LINES} fill="#3E454B" fillRule="evenodd" />
    </g>
  );
}

/** Crossed sword and baton. */
function SwordBaton({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <g transform={`rotate(-24 ${cx} ${cy})`}>
        <rect x={cx - 26} y={cy - 2.4} width={50} height={4.8} rx={2.4} fill={S.mid} stroke={S.edge} strokeWidth={0.55} />
        <rect x={cx - 26} y={cy - 2.4} width={50} height={1.6} rx={0.8} fill={S.light} />
        <rect x={cx - 28} y={cy - 3.2} width={5} height={6.4} rx={1.6} fill={S.light} stroke={S.edge} strokeWidth={0.5} />
        <rect x={cx + 22} y={cy - 3.2} width={5} height={6.4} rx={1.6} fill={S.dark} stroke={S.edge} strokeWidth={0.5} />
      </g>
      <g transform={`rotate(24 ${cx} ${cy})`}>
        <path d={`M${cx - 30} ${cy} L${cx - 24} ${cy - 1.8} H${cx + 14} V${cy + 1.8} H${cx - 24} Z`} fill={S.light} stroke={S.edge} strokeWidth={0.55} />
        <line x1={cx - 24} y1={cy} x2={cx + 13} y2={cy} stroke={S.dark} strokeWidth={0.45} />
        <path d={`M${cx + 14} ${cy - 5.5} Q${cx + 16} ${cy} ${cx + 14} ${cy + 5.5} L${cx + 16} ${cy + 5.5} Q${cx + 18} ${cy} ${cx + 16} ${cy - 5.5} Z`} fill={S.mid} stroke={S.edge} strokeWidth={0.5} />
        <rect x={cx + 16} y={cy - 1.6} width={9} height={3.2} rx={1.2} fill={S.dark} stroke={S.edge} strokeWidth={0.45} />
        <path d={`M${cx + 16} ${cy + 3.5} Q${cx + 22} ${cy + 7} ${cx + 26} ${cy + 1.6}`} stroke={S.mid} strokeWidth={1.1} fill="none" />
        <circle cx={cx + 26.5} cy={cy} r={1.9} fill={S.mid} stroke={S.edge} strokeWidth={0.45} />
      </g>
    </g>
  );
}

/** Red worsted chevron, point up, as on CAPF sleeves. */
function Chevron({ y }: { y: number }) {
  const w = 33, h = 15, t = 8;
  return (
    <g>
      <polygon points={`${50 - w},${y + h} 50,${y} ${50 + w},${y + h} ${50 + w},${y + h + t} 50,${y + t} ${50 - w},${y + h + t}`} fill="#D42A22" stroke="#8E1610" strokeWidth={0.6} strokeLinejoin="round" />
      <path d={`M${50 - w + 2} ${y + h + 0.6} L50 ${y + 1.4} L${50 + w - 2} ${y + h + 0.6}`} stroke="#F06A5B" strokeWidth={0.9} fill="none" strokeLinejoin="round" />
    </g>
  );
}

export function Insignia({ rank, size = 64, dim = false, title = 'CAPF' }: { rank: RankId; size?: number; dim?: boolean; title?: string }) {
  const id = 'ins' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const s = SPEC[rank];

  const devices = s.devices ?? [];
  const top = 36;
  const bottom = s.strip ? 134 : 142;
  const gap = 3;
  const used = devices.reduce((a, d) => a + H[d], 0) + gap * Math.max(0, devices.length - 1);
  const k = Math.min(1, (bottom - top) / used);
  let y = top + Math.max(0, (bottom - top - used * k) / 2);
  const placed = devices.map((d) => {
    const cy = y + (H[d] * k) / 2;
    y += (H[d] + gap) * k;
    return { d, cy, k: k * SCALE[d] };
  });

  const chev = s.chevrons ?? 0;
  const chevTop = 84 - (chev * 19) / 2;
  const textY = s.kind === 'sleeve' ? 141 : s.strip ? 144 : 157;
  const shape = s.kind === 'sleeve' ? PATCH : BOARD;

  return (
    <svg width={size} height={size * 1.7} viewBox="0 0 100 170" style={dim ? { opacity: 0.38 } : undefined} role="img" aria-label={`${rank} insignia`}>
      <defs>
        <linearGradient id={`${id}cloth`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#66784A" />
          <stop offset="0.55" stopColor="#4F5F36" />
          <stop offset="1" stopColor="#3B4828" />
        </linearGradient>
        <pattern id={`${id}twill`} width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="3.2" stroke="#000" strokeOpacity="0.08" strokeWidth="1.2" />
        </pattern>
        <linearGradient id={`${id}sheen`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="0.3" stopColor="#FFFFFF" stopOpacity="0.09" />
          <stop offset="0.55" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      <path d={shape} fill="#000" opacity={0.18} transform="translate(0 3)" />
      <path d={shape} fill={`url(#${id}cloth)`} stroke="#222B16" strokeWidth={1.1} strokeLinejoin="round" />
      <path d={shape} fill={`url(#${id}twill)`} />
      <path d={shape} fill="none" stroke="#1A2110" strokeOpacity={0.45} strokeWidth={0.8} strokeDasharray="2.4 1.8" transform="translate(50 86) scale(0.92) translate(-50 -86)" />
      <path d={shape} fill={`url(#${id}sheen)`} />

      {Array.from({ length: chev }).map((_, i) => (
        <Chevron key={i} y={chevTop + i * 19} />
      ))}

      {placed.map(({ d, cy, k: sc }, i) => (
        <g key={i} transform={`translate(50 ${cy}) scale(${sc}) translate(-50 ${-cy})`}>
          {d === 'emblem' ? <Emblem cx={50} cy={cy} /> :
            d === 'star' ? <FacetStar cx={50} cy={cy} r={14} metal={S} strokeWidth={0.7} /> :
            d === 'stars2' ? (
              <g>
                <FacetStar cx={34} cy={cy} r={13} metal={S} strokeWidth={0.7} />
                <FacetStar cx={66} cy={cy} r={13} metal={S} strokeWidth={0.7} />
              </g>
            ) : <SwordBaton cx={50} cy={cy} />}
        </g>
      ))}

      {s.strip && (
        <g>
          <rect x={12} y={149} width={76} height={7.5} fill="#C0272D" />
          <rect x={12} y={156.5} width={76} height={7.5} fill="#24307A" />
        </g>
      )}

      <text x={50} y={textY} fill={S.mid} stroke={S.edge} strokeWidth={0.3} fontSize={title.length > 3 ? 10.5 : 12} fontWeight="700" letterSpacing={1.6} textAnchor="middle" fontFamily="'Archivo Variable', sans-serif" style={{ fontStretch: '75%' }}>
        {title}
      </text>
    </svg>
  );
}
