// Writes every rank's insignia to packages/brand/insignia/<rank>.svg for the main site.
import React from 'react';
(globalThis as { React?: typeof React }).React = React;
import { writeFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { Insignia } from '../src/components/Insignia';
import { RANKS } from '../src/lib/ranks';

for (const r of RANKS) {
  const svg = renderToStaticMarkup(<Insignia rank={r.id} size={100} />).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  writeFileSync(new URL(`../../../packages/brand/insignia/${r.id}.svg`, import.meta.url), svg);
}
console.log(`Exported ${RANKS.length} insignia.`);
