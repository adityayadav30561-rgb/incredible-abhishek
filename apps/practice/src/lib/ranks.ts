export type RankId =
  | 'ct' | 'sct' | 'hc' | 'asi' | 'si' | 'insp'
  | 'ac' | 'dc' | 'tic' | 'comdt' | 'dig' | 'ig' | 'dg';

export type Rank = {
  id: RankId;
  n: number;
  name: string;
  abbr: string;
  title: string; // short title shown before the name, e.g. "Insp."
  xp: number;
  gazetted: boolean;
  perk: string;
};

/** Thirteen ranks following the CAPF pattern, Constable to Director General. */
export const RANKS: Rank[] = [
  { id: 'ct', n: 1, name: 'Constable', abbr: 'CT', title: 'Ct.', xp: 0, gazetted: false, perk: 'Quick duels and free courses' },
  { id: 'sct', n: 2, name: 'Senior Constable', abbr: 'SR CT', title: 'Sr Ct.', xp: 500, gazetted: false, perk: 'Challenge friends by code' },
  { id: 'hc', n: 3, name: 'Head Constable', abbr: 'HC', title: 'HC', xp: 1500, gazetted: false, perk: 'One streak shield every week' },
  { id: 'asi', n: 4, name: 'Assistant Sub Inspector', abbr: 'ASI', title: 'ASI', xp: 3000, gazetted: false, perk: 'Topic choice in practice' },
  { id: 'si', n: 5, name: 'Sub Inspector', abbr: 'SI', title: 'SI', xp: 5500, gazetted: false, perk: 'Weekly leaderboard rewards' },
  { id: 'insp', n: 6, name: 'Inspector', abbr: 'INSP', title: 'Insp.', xp: 9000, gazetted: false, perk: 'Ranked duels unlocked' },
  { id: 'ac', n: 7, name: 'Assistant Commandant', abbr: 'AC', title: 'AC', xp: 14000, gazetted: true, perk: 'Gazetted officer badge' },
  { id: 'dc', n: 8, name: 'Deputy Commandant', abbr: 'DC', title: 'DC', xp: 21000, gazetted: true, perk: 'Host private duel rooms' },
  { id: 'tic', n: 9, name: 'Second-in-Command', abbr: '2 I/C', title: '2IC', xp: 30000, gazetted: true, perk: 'Double streak shields' },
  { id: 'comdt', n: 10, name: 'Commandant', abbr: 'COMDT', title: 'Comdt.', xp: 42000, gazetted: true, perk: 'Command a study platoon' },
  { id: 'dig', n: 11, name: 'Deputy Inspector General', abbr: 'DIG', title: 'DIG', xp: 58000, gazetted: true, perk: 'Hall of honour listing' },
  { id: 'ig', n: 12, name: 'Inspector General', abbr: 'IG', title: 'IG', xp: 80000, gazetted: true, perk: 'Mentor badge' },
  { id: 'dg', n: 13, name: 'Director General', abbr: 'DG', title: 'DG', xp: 110000, gazetted: true, perk: 'Top brass. The summit.' },
];

export function rankForXp(xp: number): Rank {
  let r = RANKS[0];
  for (const k of RANKS) if (xp >= k.xp) r = k;
  return r;
}

export function nextRank(rank: Rank): Rank | undefined {
  return RANKS[rank.n];
}

export function rankById(id: RankId): Rank {
  return RANKS.find((r) => r.id === id) ?? RANKS[0];
}

/** Progress (0..1) from the current rank's threshold to the next one. */
export function rankProgress(xp: number) {
  const cur = rankForXp(xp);
  const next = nextRank(cur);
  if (!next) return { cur, next, pct: 1, into: xp - cur.xp, span: 0 };
  const span = next.xp - cur.xp;
  return { cur, next, pct: Math.min(1, (xp - cur.xp) / span), into: xp - cur.xp, span };
}

export const fmt = (n: number) => n.toLocaleString('en-IN');
