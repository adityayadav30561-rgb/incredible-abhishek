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
 *   paper       optional; p1 for Paper 1 (the default for CAPF AC)
 *   topic       optional; a finer tag inside the chapter, e.g. "Money bills"
 *   difficulty  optional; 1 easy, 2 moderate, 3 hard (or easy / moderate / hard)
 *   format      optional; single, statements, match or assertion (worked out when empty)
 *   statements  for statement and assertion questions: the numbered lines, separated by |
 *               (for assertion, give "Assertion text | Reason text")
 *   list1_title, list1, list2_title, list2
 *               for match-the-list questions: each list's items separated by |
 *   ask         the closing line, e.g. "Which of the statements given above is/are correct?"
 *   sitting     optional; I or II, for exams held twice a year (CDS, NDA)
 *   number      optional; the question's number in the printed paper
 *
 * PYQs of any exam in taxonomy.ts can be added: capf-ac, cse (CSE Prelims), cds, nda,
 * cisf-ac (CISF AC LDCE), geo (Combined Geo-Scientist), uppcs. Only CAPF AC years become
 * full papers; the others are shown subject by subject and topic by topic, tagged with the
 * exam they were asked in.
 *
 * NCERT practice (Class 9 to 12), on an mcq row (columns optional):
 *   ncert_book           a book id from ncertBooks in taxonomy.ts, e.g. 11-polity-constitution
 *   ncert_chapter        the chapter number in that book
 *   ncert_chapter_title  the chapter's title as printed; the same on every row of a chapter
 *
 * Fixed tests, the same for every student (columns optional):
 *   mock        a number: the row goes into Full Mock <number>, in sheet order
 *   sectional   a number: the row goes into "<Subject> Sectional <number>"
 *   mock_title, sectional_title      a title, e.g. "Indian Polity Sectional 2: Parliament"
 *   sectional_topic                  yes, if the sectional covers only this row's chapter
 *   topic_test  a number: the row goes into "<Topic> Test <number>", a fixed test on this
 *               row's topic, numbered within its subject (shown under Topic tests)
 *   topic_test_title, topic_test_minutes, topic_test_video   as for mocks
 *   mock_minutes, sectional_minutes  the time limit; about a minute a question when empty
 *   mock_video, sectional_video      a link to the test's discussion video
 * Each only needs filling in once per test, on any of its rows.
 *
 * A row whose id already exists replaces that question, so a corrected sheet can be
 * imported again. Nothing is written if any row has an error.
 * --drop-samples removes the placeholder questions and the sample paper.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exams, ncertBooks, subjects } from '../src/content/taxonomy.ts';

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
const ncertIds = new Set(ncertBooks.map((b) => b.id));
// A chapter's title, by "book#chapter", so every row of a chapter agrees with the bank and each other.
const chapterTitles = new Map();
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
const tests = new Map();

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
    const sitting = get('sitting').toUpperCase();
    const id = get('id') || `${exam}-${source}${year ? `-${year}` : ''}${sitting ? `-${sitting.toLowerCase()}` : ''}-${hash}`;
    const number = get('number') ? Number(get('number')) : undefined;
    if (number !== undefined && !(number > 0)) errors.push(`${where}: number must be a positive number`);
    if (sitting && !['I', 'II', 'III'].includes(sitting)) errors.push(`${where}: sitting must be I or II`);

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

    const split = (k) => get(k).split('|').map((x) => x.trim()).filter(Boolean);
    const statements = split('statements');
    const list1 = split('list1'), list2 = split('list2');
    const dRaw = get('difficulty').toLowerCase();
    const difficulty = { 1: 1, 2: 2, 3: 3, easy: 1, moderate: 2, medium: 2, hard: 3 }[dRaw];
    let format = get('format').toLowerCase() || (list1.length ? 'match' : statements.length ? 'statements' : 'single');
    if (!['single', 'statements', 'match', 'assertion'].includes(format)) errors.push(`${where}: format "${format}" is not single, statements, match or assertion`);
    if (dRaw && !difficulty) errors.push(`${where}: difficulty must be 1, 2 or 3`);
    if (format === 'match' && (!list1.length || !list2.length)) errors.push(`${where}: a match question needs list1 and list2`);
    if ((format === 'statements' || format === 'assertion') && !statements.length) errors.push(`${where}: a ${format} question needs statements`);
    if (format === 'assertion' && statements.length !== 2) errors.push(`${where}: an assertion question needs exactly two statements, assertion | reason`);

    const q = {
      id, exam, ...(get('paper') ? { paper: get('paper') } : exam === 'capf-ac' ? { paper: 'p1' } : {}),
      subject, chapter, ...(get('topic') ? { topic: get('topic') } : {}), source, ...(year ? { year } : {}),
      ...(sitting ? { sitting } : {}), ...(number ? { number } : {}),
      ...(difficulty ? { difficulty } : {}), format, text: get('question'),
      ...(statements.length ? { statements } : {}),
      ...(list1.length ? { lists: { left: { title: get('list1_title') || 'List I', items: list1 }, right: { title: get('list2_title') || 'List II', items: list2 } } } : {}),
      ...(get('ask') ? { ask: get('ask') } : {}),
      options, answer,
    };
    if (get('explanation')) q.explanation = get('explanation');
    const nBook = get('ncert_book').toLowerCase();
    if (nBook) {
      const nCh = Number(get('ncert_chapter'));
      const nTitle = get('ncert_chapter_title');
      if (!ncertIds.has(nBook)) errors.push(`${where}: unknown ncert_book "${nBook}" (see ncertBooks in taxonomy.ts)`);
      if (!(Number.isInteger(nCh) && nCh > 0)) errors.push(`${where}: ncert_chapter must be a chapter number`);
      if (!nTitle) errors.push(`${where}: ncert_chapter_title is empty`);
      if (source !== 'mcq') errors.push(`${where}: NCERT questions are source mcq`);
      const key = `${nBook}#${nCh}`;
      const known = chapterTitles.get(key) ?? bank.find((x) => x.ncert?.book === nBook && x.ncert.chapter === nCh && x.id !== id)?.ncert.title;
      if (known && nTitle && known !== nTitle) errors.push(`${where}: chapter ${nCh} of ${nBook} is titled "${known}" elsewhere, not "${nTitle}"`);
      if (nTitle) chapterTitles.set(key, known ?? nTitle);
      q.ncert = { book: nBook, chapter: nCh, title: nTitle };
    }
    for (const kind of ['mock', 'sectional', 'topic_test']) {
      const raw = get(kind);
      if (!raw) continue;
      const n = Number(raw);
      if (!(n > 0)) { errors.push(`${where}: ${kind} must be a test number`); continue; }
      const sub = subjects.find((x) => x.id === subject);
      const topic = kind === 'topic_test' || (kind === 'sectional' && /^y(es)?$/i.test(get('sectional_topic'))) ? chapter : undefined;
      const pid = kind === 'mock' ? `mock-${n}` : kind === 'topic_test' ? `topic-${subject}-${n}` : `sec-${subject}-${n}`;
      const chName = sub?.chapters.find((c) => c.id === chapter)?.name ?? chapter;
      let t = tests.get(pid);
      if (!t) {
        t = papers.find((p) => p.id === pid);
        if (t) t.questions = []; // a sheet that names a test rebuilds it
        else {
          t = { id: pid, exam, kind: kind === 'topic_test' ? 'sectional' : kind, number: n, ...(kind !== 'mock' ? { subject } : {}), title: kind === 'mock' ? `Full Mock ${n}` : kind === 'topic_test' ? `${chName} Test ${n}` : `${sub?.name ?? subject} Sectional ${n}`, durationMin: 0, marking: { correct: 2, wrong: -2 / 3 }, questions: [] };
          papers.push(t);
        }
        delete t.sample;
        tests.set(pid, t);
      }
      if (get(`${kind}_title`)) t.title = get(`${kind}_title`);
      if (topic) t.chapter = topic;
      if (get(`${kind}_video`)) t.video = get(`${kind}_video`);
      if (get(`${kind}_minutes`)) t.minutesSet = Number(get(`${kind}_minutes`));
      t.questions.push(id);
    }
    if (index.has(id)) { bank[index.get(id)] = q; replaced++; }
    else { index.set(id, bank.length); bank.push(q); added++; }
  });
}

for (const t of tests.values()) {
  t.durationMin = t.minutesSet || Math.max(1, Math.round((t.questions.length * 120) / 125));
  delete t.minutesSet;
}

if (errors.length) {
  console.error(`Nothing imported. ${errors.length} problem(s):\n` + errors.slice(0, 50).map((e) => `  ${e}`).join('\n'));
  process.exit(1);
}
writeFileSync(QFILE, JSON.stringify(bank, null, 1) + '\n');
writeFileSync(PFILE, JSON.stringify(papers, null, 1) + '\n');
console.log(`Imported: ${added} added, ${replaced} replaced. The bank now has ${bank.length} questions.`);
