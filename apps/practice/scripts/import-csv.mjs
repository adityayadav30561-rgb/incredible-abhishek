#!/usr/bin/env node
/*
 * Adds questions from CSV files to src/content/questions.json.
 *
 *   npm run import:csv -- path/to/file.csv [more.csv] [--drop-samples]
 *
 * Columns (header row required, order free, case-insensitive):
 *   id          optional; made from exam, source, year and the question text when empty
 *   exam        e.g. capf-ac
 *   subject     a subject id from src/content/taxonomy.ts, e.g. polity
 *   chapter     a chapter id of that subject, e.g. parliament
 *   source      pyq or mcq
 *   year        required for pyq
 *   question
 *   a, b, c, d  the options (e and f too, if a question has more)
 *   answer      the correct option letter, A to F
 *   explanation optional
 *
 * A row whose id already exists replaces that question, so a corrected sheet can be
 * imported again. Nothing is written if any row has an error.
 * --drop-samples removes the placeholder questions and the sample paper.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exams, subjects } from '../src/content/taxonomy.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const QFILE = join(root, 'src/content/questions.json');
const PFILE = join(root, 'src/content/papers.json');

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f.trim() !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== '')) rows.push(row);
  return rows;
}

const args = process.argv.slice(2);
const dropSamples = args.includes('--drop-samples');
const files = args.filter((a) => !a.startsWith('--'));
if (!files.length) {
  console.error('Usage: npm run import:csv -- file.csv [more.csv] [--drop-samples]');
  process.exit(1);
}

const examIds = new Set(exams.map((e) => e.id));
const chaptersOf = new Map(subjects.map((s) => [s.id, new Set(s.chapters.map((c) => c.id))]));
const LETTERS = ['a', 'b', 'c', 'd', 'e', 'f'];

let bank = JSON.parse(readFileSync(QFILE, 'utf8'));
let papers = JSON.parse(readFileSync(PFILE, 'utf8'));
if (dropSamples) {
  const samples = new Set(bank.filter((q) => q.source === 'sample').map((q) => q.id));
  bank = bank.filter((q) => !samples.has(q.id));
  papers = papers.filter((p) => !p.questions.some((id) => samples.has(id)));
}
const index = new Map(bank.map((q, i) => [q.id, i]));

const errors = [];
let added = 0, replaced = 0;
const seenThisRun = new Set();

for (const file of files) {
  const [head, ...rows] = parseCsv(readFileSync(file, 'utf8'));
  const col = Object.fromEntries(head.map((h, i) => [h.trim().toLowerCase(), i]));
  for (const need of ['exam', 'subject', 'chapter', 'source', 'question', 'a', 'b', 'answer'])
    if (!(need in col)) errors.push(`${file}: missing column "${need}"`);
  if (errors.length) break;

  rows.forEach((r, n) => {
    const get = (k) => (k in col ? (r[col[k]] ?? '').trim() : '');
    const where = `${file} row ${n + 2}`;
    const exam = get('exam').toLowerCase();
    const subject = get('subject').toLowerCase();
    const chapter = get('chapter').toLowerCase();
    const source = get('source').toLowerCase();
    const year = get('year') ? Number(get('year')) : undefined;
    const options = LETTERS.map(get).filter((o, i, all) => o !== '' || all.slice(i).some((x) => x !== ''));
    const letter = get('answer').toLowerCase();
    const answer = LETTERS.indexOf(letter);
    const hash = createHash('sha1').update(get('question').toLowerCase().replace(/\s+/g, ' ')).digest('hex').slice(0, 8);
    const id = get('id') || `${exam}-${source}${year ? `-${year}` : ''}-${hash}`;

    if (!examIds.has(exam)) errors.push(`${where}: unknown exam "${exam}"`);
    if (!chaptersOf.has(subject)) errors.push(`${where}: unknown subject "${subject}"`);
    else if (!chaptersOf.get(subject).has(chapter)) errors.push(`${where}: unknown chapter "${chapter}" for ${subject}`);
    if (source !== 'pyq' && source !== 'mcq') errors.push(`${where}: source must be pyq or mcq`);
    if (source === 'pyq' && !(year > 1990 && year < 2100)) errors.push(`${where}: a PYQ needs a year`);
    if (!get('question')) errors.push(`${where}: empty question`);
    if (options.length < 2 || options.some((o) => !o)) errors.push(`${where}: options must be filled in order from A`);
    if (answer < 0 || answer >= options.length) errors.push(`${where}: answer "${get('answer')}" is not one of the options`);
    if (seenThisRun.has(id)) errors.push(`${where}: id "${id}" appears twice`);
    seenThisRun.add(id);

    const q = { id, exam, subject, chapter, source, ...(year ? { year } : {}), text: get('question'), options, answer };
    if (get('explanation')) q.explanation = get('explanation');
    if (index.has(id)) { bank[index.get(id)] = q; replaced++; }
    else { index.set(id, bank.length); bank.push(q); added++; }
  });
}

if (errors.length) {
  console.error(`Nothing imported. ${errors.length} problem(s):\n` + errors.slice(0, 50).map((e) => `  ${e}`).join('\n'));
  process.exit(1);
}
writeFileSync(QFILE, JSON.stringify(bank, null, 1) + '\n');
writeFileSync(PFILE, JSON.stringify(papers, null, 1) + '\n');
console.log(`Imported: ${added} added, ${replaced} replaced. The bank now has ${bank.length} questions.`);
