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

- Dashboard: rank and insignia, XP, questions attempted, accuracy, streak, tests taken, progress by subject.
- Practice by subject and chapter, by year (PYQs) and by exam. A question answered anywhere is marked
  attempted everywhere it appears, with the date and the answer given; it can be tried again.
- Bookmarks.
- Tests: full-length papers and sectional tests, timed or untimed, with a question palette,
  mark-for-review, auto-submit when time runs out, CAPF AC negative marking and a review afterwards.
  Unfinished tests can be resumed.
- Ranks: the 13 CAPF ranks and insignia, taken from the appdevelopment repo.
  XP is earned once per question, on its first attempt.
- Leaderboard (all India and by state) and Duels have their pages; both go live with accounts.

## Saved where

Progress is kept in the browser's localStorage (`src/lib/store.ts`). When accounts are added, a
server-backed `ProgressRepo` goes in its place, and the local progress is uploaded on sign-up, so
nothing done before signing up is lost. Progress is keyed by question id: **never change or reuse
a question's id** once it is live.

## Adding questions

The bank is `src/content/questions.json`. It holds 44 sample questions for now
(`source: "sample"`); a notice says so on every page until they are replaced.

Fill in `scripts/questions-template.csv` (one row per question) and import it:

```bash
npm run import:csv -- path/to/questions.csv --drop-samples
```

| column | |
|---|---|
| id | optional; made from the question text when empty |
| exam | `capf-ac` |
| subject, chapter | ids from `src/content/taxonomy.ts`, e.g. `polity`, `parliament` |
| source | `pyq` or `mcq` |
| year | required for PYQs |
| question | |
| a, b, c, d | the options (e, f too, if needed) |
| answer | the letter of the correct option |
| explanation | optional |

Nothing is written if any row has a problem; the importer lists every problem with its row number.
Importing a sheet again replaces questions with the same id, so corrections are just a re-import.

Every year of PYQs becomes a full-length paper on its own. Mock papers are listed in
`src/content/papers.json` by question id. New subjects or chapters go in `src/content/taxonomy.ts`.
