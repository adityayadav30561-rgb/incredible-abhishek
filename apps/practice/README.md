# Practice platform

practice.incredibleabhishek.com: a single-page React app (Vite, React Router).

```bash
npm install
npm run dev       # http://localhost:5174
npm run build     # type-checks, then builds to dist/
```

During development it is also built into the main site at `/practice/` (see the root README).
There it uses hash URLs (`/practice/#/tests`) so reloading works on any static host.

On its own subdomain it is a single-page app, so the host must send every path to `index.html`.
`public/_redirects` (Netlify, Cloudflare Pages) and `vercel.json` already do that.

## What works now

- **Dashboard**: rank and insignia, XP, streak, daily target, countdown to the exam, what to do next.
- **Question bank**: browse by subject and chapter, by PYQ year, by format and difficulty, with
  attempted / wrong / saved filters. Practice mode shows the answer and explanation after each question.
- **Daily ten** and **revision**: wrong answers come back on a Leitner schedule (1, 3, 7, 14, 30 days).
- **Test centre** (`/tests`): full papers, sectional tests (10/25/50 per subject), a custom test builder
  (subjects, chapters, years, format, difficulty, new/wrong/saved, timing, negative marking) and history.
  The exam hall has a timer, palette or an OMR sheet, confidence tags, strike-out and keyboard keys
  (A–D answer, Shift+letter strike, 1–3 confidence, M mark, X clear, arrows to move).
- **Results**: score, marks lost to negatives, guessing break-even, time per question, confidence grid,
  review filters, "retake the missed ones", and a shareable result card (PNG).
- **Analytics**: accuracy over time, calendar, subjects, chapter mastery, calibration, test scores.
- **Paper II writing desk**: essay, report, argument, précis and comprehension prompts, or your own topic.
  Timer, autosave, word target, read-back stats and an examiner's checklist; download as .txt.
- **Ranks and medals**: the 13 CAPF ranks and insignia from the appdevelopment repo.
- **Duels**: send a challenge link (the questions and your score travel in the link, no server needed)
  or play two players on one phone.
- **Settings**: name, state, exam date, daily target, dark theme, backup and restore, reset.
- **Works offline** once opened (service worker, `public/sw.js`) and can be installed to the home screen.
- Leaderboard has its page; it goes live with accounts.

## Saved where

Progress is kept in the browser's localStorage (`src/lib/store.ts`). When accounts are added, a
server-backed `ProgressRepo` goes in its place, and the local progress is uploaded on sign-up, so
nothing done before signing up is lost. Progress is keyed by question id: **never change or reuse
a question's id** once it is live.

## Adding questions

The bank is `src/content/questions.json`. It holds 62 sample questions for now
(`source: "sample"`); a notice says so on every page until they are replaced.

Fill in `scripts/questions-template.csv` (one row per question) and import it:

```bash
npm run import:csv -- path/to/questions.csv --drop-samples
```

| column | |
|---|---|
| id | optional; made from the question text when empty |
| exam | `capf-ac` |
| paper | `p1` (default) or `p2` |
| subject, chapter | ids from `src/content/taxonomy.ts`, e.g. `polity`, `parliament` |
| topic | optional, free text |
| source | `pyq` or `mcq` |
| year | required for PYQs |
| difficulty | `1`–`3` or `easy` / `moderate` / `hard` |
| format | `single`, `statements` or `match`; guessed from the other columns when empty |
| question | the stem |
| statements | for statement questions: the statements, separated by `\|` |
| list1_title, list1, list2_title, list2 | for match-the-following: titles and items separated by `\|` |
| ask | the closing line, e.g. "Which of the statements given above is/are correct?" |
| a, b, c, d | the options (e, f too, if needed) |
| answer | the letter of the correct option |
| explanation | optional |

Nothing is written if any row has a problem; the importer lists every problem with its row number.
Importing a sheet again replaces questions with the same id, so corrections are just a re-import.

Every year of PYQs becomes a full-length paper on its own. Mock papers are listed in
`src/content/papers.json` by question id. New subjects or chapters go in `src/content/taxonomy.ts`.

## Writing prompts

`src/content/prompts.json`: one entry per prompt, with `id`, `kind` (`essay`, `report`, `argument`, `precis`,
`comprehension`), `title`, optional `brief`, `words` and `minutes`.
Remove `"sample": true` from real ones.
