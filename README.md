# Incredible Abhishek

Website for Incredible Abhishek, CAPF Assistant Commandant preparation.

```
apps/
  landing/    Phase 1: marketing site (Astro + GSAP), incredibleabhishek.com
  practice/   Phase 2: practice platform (Vite + React), practice.incredibleabhishek.com
```

## Landing site

```bash
cd apps/landing
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/, deploy anywhere (Vercel, Netlify, Cloudflare Pages)
```

All content lives in `apps/landing/src/data/site.ts`: Classplus store links, course details and prices,
reviews, YouTube videos and FAQs. Everything there is taken from Incredible Abhishek's own channels:
the Classplus store (fvbkdj.courses.store), the Ace Defence Telegram channel and the YouTube channel.
The Arjuna batch is `announced: false` until its name, date, price and store link are known.

- `src/pages/index.astro`: the landing page
- `src/pages/courses/[slug].astro`: one page per course, generated from `site.ts`
- `src/components/ClassReplay.astro` + `src/scripts/replay.ts`: the hero, real Articul8 class pages
  written out band by band, as they appear on the shared screen. Pages are in `src/assets/class/`.
- `src/components/PracticeMock.astro`: the practice-platform phone screen
- `src/assets/courses/<course-slug>.png`: the Classplus course covers, converted to WebP at build time
- `src/assets/material/`, `voices/`, `youtube/`: class material, student messages and video thumbnails
- `src/scripts/motion.ts`: all GSAP animation; skipped for visitors with reduced motion turned on

## Practice platform

```bash
cd apps/practice
npm install
npm run dev      # http://localhost:5174
```

See `apps/practice/README.md` for what is built and how to add questions.

While in development, the practice app is also served inside the main site at `/practice/`,
so the Practice tab opens it. `npm run build` in `apps/landing` builds both (install
dependencies in both apps first). For `npm run dev`, also run `npm run dev:embedded` in
`apps/practice`. At launch, set `practiceUrl` in `site.ts` to the subdomain.
