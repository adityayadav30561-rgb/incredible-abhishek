# Incredible Abhishek

Website for Incredible Abhishek, CAPF Assistant Commandant preparation.

```
apps/
  landing/    Phase 1: marketing site (Astro + GSAP), incredibleabhishek.com
  practice/   Phase 2: practice platform, practice.incredibleabhishek.com (not started)
```

## Landing site

```bash
cd apps/landing
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/, deploy anywhere (Vercel, Netlify, Cloudflare Pages)
```

All content lives in `apps/landing/src/data/site.ts`: Classplus links, course details and prices,
the Arjuna batch date and price, testimonials and FAQs. Every placeholder is marked `TODO`.

- `src/pages/index.astro`: the landing page
- `src/pages/courses/[slug].astro`: one page per course, generated from `site.ts`
- `src/components/ScreenShare.astro` + `src/scripts/screenshare.ts`: the hero recording of shared class notes filling up.
  To use a real screen recording instead, put the file in `public/video/` and set `heroVideo` in `site.ts`.
- `src/components/LectureMock.astro`, `PracticeMock.astro`: the course-page board and the practice phone screen
- Course covers: put `<course-slug>.jpg` (or .png/.webp) in `src/assets/courses/`. It is resized and converted to WebP at build time.
- `src/scripts/motion.ts`: all GSAP animation; skipped for visitors with reduced motion turned on
