/*
 * One line glyph per subject, drawn on the same 24px grid and stroke as Icon, so a subject reads
 * at a glance wherever its three-letter code used to stand alone.
 */
const glyphs: Record<string, string> = {
  // A pillared hall: Parliament and the institutions.
  polity: 'M3 21h18M4 18h16M5.5 18v-7M9.8 18v-7M14.2 18v-7M18.5 18v-7M3 11h18L12 4z',
  // The rupee sign.
  economy: 'M7 4h10M7 8.5h10M7 4h3.5a4.25 4.25 0 0 1 0 8.5H7l8.5 8',
  // A stupa: base, dome, the small square harmika and the stacked umbrellas above it.
  'ancient-history': 'M3 21h18M5 21v-3h14v3M5.5 18a6.5 6.5 0 0 1 13 0M10.6 11.5V9.6h2.8v1.9M12 9.6V4M9.2 8h5.6M10 6h4M10.9 4h2.2',
  // A fort wall with battlements and a gate.
  'medieval-history': 'M4 21V9h2.4v2h2.4V9h2.4v2h1.6V9h2.4v2h2.4V9H20v12zM10 21v-3.5a2 2 0 0 1 4 0V21',
  // A flag on its staff.
  'modern-history': 'M5 21V3M5 4h13l-3 4.2L18 12.5H5',
  // A painter's palette.
  'art-culture': 'M12 3c-5 0-9 3.8-9 8.6 0 4 3.2 7.4 7.5 7.4 1.2 0 2-.8 2-1.9 0-.6-.3-1-.6-1.4-.3-.4-.5-.8-.5-1.3 0-1.1.9-1.9 2-1.9h2.1c2.6 0 4.5-2 4.5-4.4C21 6.4 17 3 12 3zM7.5 11.5h.01M9.5 7.5h.01M14.5 7.5h.01',
  // A folded map.
  'indian-geography': 'M9 4 3 6.2v13.8l6-2.2 6 2.2 6-2.2V4l-6 2.2zM9 4v13.8M15 6.2V20',
  // A globe with its meridian and equator.
  'world-geography': 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18',
  // An atom.
  physics: 'M2 12a10 4 0 1 0 20 0 10 4 0 1 0-20 0M7 3.34A10 4 60 1 0 17 20.66 10 4 60 1 0 7 3.34M7 20.66A10 4-60 1 0 17 3.34 10 4-60 1 0 7 20.66M12 12h.01',
  // A conical flask.
  chemistry: 'M9 3h6M10 3v6.2L4.6 18.3A1.8 1.8 0 0 0 6.1 21h11.8a1.8 1.8 0 0 0 1.5-2.7L14 9.2V3M7.2 15h9.6',
  // A twist of DNA.
  biology: 'M7 3c0 4.5 10 4.5 10 9s-10 4.5-10 9M17 3c0 4.5-10 4.5-10 9s10 4.5 10 9M7.6 4.8h8.8M9.4 10.6h5.2M9.4 13.4h5.2M7.6 19.2h8.8',
  // A leaf and its vein.
  environment: 'M5 19C5 10.5 10.5 4.6 20 4c-.6 9.5-6.5 15-15 15zM5 19l8.5-8.5',
  // A chip with its pins.
  'sci-tech': 'M7 7h10v10H7zM10 10h4v4h-4zM9.5 3v4M14.5 3v4M9.5 17v4M14.5 17v4M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4',
  // A bulb: thinking it through.
  reasoning: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9v.2h5v-.2c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3z',
  // The four operations.
  quant: 'M7 4v6M4 7h6M14 7h6M4.8 15.2l4.4 4.4M9.2 15.2l-4.4 4.4M14 17.4h6M17 14.6h.01M17 20.2h.01',
  // A folded newspaper.
  current: 'M4 5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2zM17 9h3v9a2 2 0 0 1-2 2M7 9h7M7 12.5h7M7 16h4',
};

export function SubjectIcon({ id, size = 20, stroke = 1.7 }: { id: string; size?: number; stroke?: number }) {
  const d = glyphs[id];
  if (!d) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
      <path d={d} />
    </svg>
  );
}

export const hasSubjectIcon = (id: string) => id in glyphs;
