// Generates topographic contour maps as SVG: fractal noise, contoured with d3-contour.
// Seeded, so the same files come out every run.
import { writeFileSync } from 'node:fs';
import { contours } from 'd3-contour';
import { createNoise2D } from 'simplex-noise';

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function map({ file, w, h, seed, scale, levels, major = 5, cell = 4 }) {
  const noise = createNoise2D(rng(seed));
  const gw = Math.ceil(w / cell) + 1, gh = Math.ceil(h / cell) + 1;
  const values = new Float64Array(gw * gh);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      let v = 0, amp = 1, f = scale;
      for (let o = 0; o < 4; o++) { v += amp * noise(x * cell * f, y * cell * f); amp *= 0.5; f *= 2; }
      values[y * gw + x] = v;
    }
  let min = Infinity, max = -Infinity;
  for (const v of values) { if (v < min) min = v; if (v > max) max = v; }
  const step = (max - min) / levels;
  const th = Array.from({ length: levels - 1 }, (_, i) => min + step * (i + 1));
  const polys = contours().size([gw, gh]).smooth(true).thresholds(th)(values);
  const r = (n) => Math.round(n * cell);
  const paths = polys.map((p, i) => {
    const d = p.coordinates.map((poly) => poly.map((ring) => 'M' + ring.filter((_, k) => k % 2 === 0).map(([x, y]) => `${r(x)} ${r(y)}`).join('L') + 'Z').join('')).join('');
    return d ? `<path class="${(i + 1) % major === 0 ? 'mj' : 'mn'}" d="${d}"/>` : '';
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor"><style>.mn{stroke-width:.8;opacity:.55}.mj{stroke-width:1.4}</style>${paths}</svg>`;
  writeFileSync(new URL(`../topo/${file}`, import.meta.url), svg);
  console.log(file, (svg.length / 1024).toFixed(0) + ' KB');
}

map({ file: 'hero.svg', w: 1600, h: 900, seed: 17, scale: 0.0016, levels: 26, cell: 10 });
map({ file: 'band.svg', w: 1600, h: 520, seed: 41, scale: 0.0022, levels: 20, cell: 10 });
map({ file: 'card.svg', w: 600, h: 400, seed: 7, scale: 0.004, levels: 14, cell: 7 });
