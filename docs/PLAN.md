# Rebuild plan: practice platform and main site

The goal: a practice platform that feels like a serious exam tool built for CAPF AC, and a main
site with its own identity, not a template. Everything here is free to run: no AI APIs, no paid
services. Content stays real; anything that is a placeholder says so.

## 1. Identity: the "field manual" look

One design language for both the site and the platform, drawn from the force itself rather than
from generic SaaS: briefing boards, topographic maps, rank pips, stencilled numbers, olive cloth
and brass.

| | |
|---|---|
| Display type | **Big Shoulders Display**, tall and condensed, built for signage |
| Numbers | **Big Shoulders Stencil**, used sparingly for scores, counters and ranks |
| Text | **IBM Plex Sans**, plain and very readable |
| Labels, codes, timers | **IBM Plex Mono** (Q-numbers, timers, coordinates) |
| Colours | Command navy `#0b1530`, olive drab `#4b5a33` (from the insignia cloth), brass `#c9a24a` (from the crest), parchment `#f3efe4`, signal red and signal green |
| Motifs | Generated topographic contour maps (SVG), grid coordinates, card corner brackets, stitched dashed borders like the shoulder boards, chevron dividers, difficulty shown as one to three rank stars |

Rules: no eyebrow labels, no stacks of pill tags, no gradients for decoration, no stock icons
where a purpose-made SVG would say more. Sharp 6px corners, real hierarchy, dense where useful.

Shared assets live in `packages/brand`: tokens, fonts, crest, topo maps and the insignia,
exported to static SVG for the main site.

## 2. Practice platform

### Question bank, properly sorted
- Each question gets: exam, paper, subject, chapter, optional topic, year (for PYQs),
  difficulty (1 to 3), format (single answer, statements, match the lists, assertion and reason).
- Statement and match questions render as real statement lists and two-column tables,
  not a block of text.
- The full CAPF AC Paper 1 syllabus as subjects and chapters, and the year archive from 2013
  onwards, shown even before a year's paper is loaded.
- The CSV importer gains the new columns.

### Screens
1. **Command centre (dashboard).** Exam countdown, today's target, rank and insignia,
   revision due, daily challenge, streak calendar, strongest and weakest chapters, continue
   where you left off.
2. **Question bank.** One place to filter by subject and chapter, year, format, difficulty and
   status (new, right, wrong, bookmarked, with notes). Three views:
   - *Subjects*: each subject's chapters with mastery.
   - *Years*: the archive, one card per year with completion and best score.
   - *Trends*: a subject-by-year weightage map of the PYQs, to see what UPSC asks most.
3. **Question player.** Strike out options you've ruled out, mark how sure you are before
   answering (sure, likely, guess), a personal note on any question, report an error,
   time taken, and where else the question appears.
4. **Test centre.** Full papers by year, mocks, sectional tests, and a custom test builder
   (any mix of subjects, chapters, years, difficulty and status; any length; timed or untimed).
   The test runs in an exam-hall screen with an optional OMR answer sheet, as in the real exam.
5. **Results.** Score with negative marking; time per question; accuracy by confidence
   (how often a "guess" was right, and whether guessing pays under −1/3 marking); subject
   breakdown; full review; retake only the wrong ones; a result card image to share.
6. **Revision.** Every wrong answer goes into a mistakes notebook and a spaced-repetition queue
   (Leitner boxes: due after 1, 3, 7, 14 and 30 days). "Due today" is a session of its own.
7. **Analytics.** Accuracy over time, mastery by chapter, speed, confidence calibration and
   marks lost to negative marking.
8. **Daily challenge.** Ten questions picked by the date, so everyone gets the same set
   (ready for comparison once accounts exist).
9. **Paper 2 writing lab.** Essay, report, argument and précis prompts with an exam-length
   timer, live word count, autosave and a self-check rubric. No AI marking. Prompts are
   placeholders until the real PYQ topics are supplied.
10. **Ranks and medals.** The rank ladder, plus a medal cabinet of purpose-drawn SVG medals
    (first hundred, 7-day streak, subject mastery, full paper finished and others).
11. **Leaderboard and duels.** Designed, and marked as opening with accounts.
12. **Settings.** Profile and state, daily target, exam date, light or dark, backup and restore
    of progress as a file (important until accounts exist), reset.
13. **Everywhere.** Search across the bank (Ctrl+K), keyboard shortcuts, installable as an app
    and usable offline.

### Under the hood
- Store version 2 with an automatic upgrade from version 1, so nobody loses progress.
- Still local-first, behind one interface that accounts will replace.

## 3. Main site

- New identity throughout: topographic hero, briefing-board layout, stencil counters.
- Hero keeps the real class pages being written, set into a better composition, with a
  countdown to CAPF AC 2027.
- **The exam, in one view**: Paper 1, Paper 2, physical tests, medical, interview, with marks
  and time, as a timeline.
- **The five forces**: BSF, CRPF, CISF, ITBP and SSB, what each one guards, drawn as our own
  SVG cards (no official emblems).
- **Rank ladder**: the insignia from Assistant Commandant upward, linking to the platform.
- **Practice platform showcase** using real screenshots of the rebuilt platform.
- Courses as dossier cards, the Arjuna batch as a "classified, announcing soon" file,
  the mentor, results, students' words, free classes and FAQ, all redesigned.

## 4. Order of work

1. `packages/brand`: tokens, fonts, topo map generator, insignia export.
2. Practice platform: data model and store v2, then every screen above.
3. Main site: rebuilt on the new identity, with real screenshots of the platform.
4. Check every screen on desktop and phone, fix, commit and push after each stage.

## Notes
- The State Emblem of India is restricted from commercial use by law. It appears only inside
  the higher rank insignia, as in the appdevelopment repo, and nowhere else on the site.
- Exam facts on the site come from the UPSC CAPF AC notice pattern; the date 4 July 2027 is
  from the site's earlier research and should be checked against UPSC's calendar.
