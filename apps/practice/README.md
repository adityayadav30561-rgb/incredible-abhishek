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
- **Accounts** (`/account`): sign in with a six-digit code sent by email, then a name and a state.
  The state decides the student's regional chat room and can change once every 30 days.
- **Chat** (`/chat`): a global room for everyone and one room per state, live. Replies, delete your own
  message, report (spam, abusive, off-topic), block someone on your device. Mentors and admins can
  delete any message. Limits: 500 characters, one message every 3 seconds, 15 a minute.
- Leaderboard has its page; it goes live with accounts.

## Accounts and chat: connecting the server

Accounts and chat run on a [Supabase](https://supabase.com) project. The free plan is enough to start.

1. Create a project. In **SQL Editor**, run `supabase/migrations/0001_accounts_and_chat.sql` once.
   It creates the tables and every rule: who can read a state room, the 30-day state lock, message
   limits, reports and bans. The rules are in the database, so they hold even against a modified app.
2. **Authentication → Providers → Email**: keep it on. **Authentication → Email Templates → Magic Link**:
   put `{{ .Token }}` in the message, so the email carries the six-digit code the app asks for.
   **Authentication → URL Configuration**: add the site's address (for example
   `https://practice.incredibleabhishek.com`) to the redirect URLs.
3. For real email volume, set a custom SMTP sender under **Project Settings → Authentication**;
   Supabase's built-in sender is limited to a few emails an hour.
4. Set two variables where the app is built (Vercel: Project → Settings → Environment Variables):
   ```
   VITE_SUPABASE_URL=https://<project>.supabase.co
   VITE_SUPABASE_ANON_KEY=<the anon public key from Project Settings → API>
   ```
   The anon key is meant to be public; the database rules are what protect the data.
5. **Realtime → Settings**: leave "Allow public access" on (the default). Live messages come through the
   database rules either way; the public channel only carries a moderator's "read this message again"
   signal, which hides nothing by itself.

Without the variables, `npm run dev` runs accounts and chat in a **local test mode**: everything stays in
the browser, the sign-in code is shown on screen, and each tab can be a different student. A production
build without the variables shows chat as not open yet.

**Moderation.** Make Abhishek sir or a team member a moderator, and ban or unban, in the SQL editor:

```sql
update profiles set role = 'mentor' where id = (select id from auth.users where email = 'name@example.com');
update profiles set banned_until = now() + interval '7 days' where name = 'Someone';
select m.body, r.reason, count(*) from reports r join messages m on m.id = r.message_id group by 1, 2 order by 3 desc;
update messages set hidden_at = null where id = 123;   -- show a message that reports hid
```

Three reports from different students hide a message until a moderator looks at it. In the chat, a
moderator's message menu has **Hide from students**, **Show to everyone again** and **Delete for everyone**;
an open chat updates for everyone at once.

## Saved where

Progress is kept in the browser's localStorage (`src/lib/store.ts`). When accounts are added, a
server-backed `ProgressRepo` goes in its place, and the local progress is uploaded on sign-up, so
nothing done before signing up is lost. Progress is keyed by question id: **never change or reuse
a question's id** once it is live.

## Adding questions

The bank is `src/content/questions.json`. It holds the CAPF AC 2025 and 2026 papers (250
questions, transcribed from UPSC's question papers). Full mocks and sectionals appear once
questions tagged for them are imported.

Fill in `scripts/questions-template.csv` (one row per question) and import it:

```bash
npm run import:csv -- path/to/questions.csv
```

| column | |
|---|---|
| id | optional; made from the question text when empty |
| exam | `capf-ac`, or for PYQs of other exams `cse` (CSE Prelims), `cds`, `nda`, `cisf-ac` (CISF AC LDCE), `geo` (Combined Geo-Scientist), `uppcs` |
| sitting | optional; `I` or `II` for exams held twice a year |
| number | optional; the question's number in the printed paper |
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
| mock | optional; a number: the row goes into Full Mock *n*, in sheet order |
| sectional | optional; a number: the row goes into "*Subject* Sectional *n*" |
| mock_title, mock_minutes, mock_video | optional, once per mock: its title, time limit and discussion video link |
| sectional_title, sectional_topic, sectional_minutes, sectional_video | optional, once per sectional: the same, plus `yes` in sectional_topic if it covers only that row's chapter |
| topic_test | optional; a number: the row goes into "*Topic* Test *n*", a fixed test on that row's chapter (Topic tests in the Test centre) |
| topic_test_title, topic_test_minutes, topic_test_video | optional, once per topic test |
| ncert_book | optional, for NCERT practice (source `mcq`): a book id from `ncertBooks` in `src/content/taxonomy.ts`, e.g. `11-polity-constitution` |
| ncert_chapter, ncert_chapter_title | the chapter number in that book and its title as printed; the same title on every row of a chapter |

Nothing is written if any row has a problem; the importer lists every problem with its row number.
Importing a sheet again replaces questions with the same id, so corrections are just a re-import.

Every year of CAPF AC PYQs becomes a full-length paper on its own (PYQ papers in the Test centre,
and By year in the bank). PYQs of other exams never become papers: they appear topic by topic,
tagged with the exam they were asked in, under Other exams in the bank, and on each topic's
"PYQs year by year" page.

NCERT questions (Classes 9 to 12) also carry their subject and chapter like any question, so they
count in topic practice too. Under NCERT in the bank each book lists its chapters, in order, as
their questions are added.

Full mocks (`kind: "mock"`, numbered) and set sectionals (`kind: "sectional"`, numbered within a
`subject`, optionally one `chapter`) live in `src/content/papers.json`, listed by question id; the
`mock` and `sectional` columns above build them from a sheet. Give one a `video` link and its
discussion shows next to it. New subjects or chapters go in `src/content/taxonomy.ts`.

UPSC's CAPF AC cut-offs (2013 onwards) are in `src/content/cutoffs.ts`; add each year's from its
cut-off notice on upsc.gov.in when the final result is out.

## Writing prompts

`src/content/prompts.json`: one entry per prompt, with `id`, `kind` (`essay`, `report`, `argument`, `precis`,
`comprehension`), `title`, optional `brief`, `words` and `minutes`.
Remove `"sample": true` from real ones.
