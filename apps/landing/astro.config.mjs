import { defineConfig } from 'astro/config';

// The address in canonical links and link-preview images. On Vercel it follows the production
// domain (the vercel.app address until the custom domain is connected); SITE_URL overrides it.
const site = process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
  || 'https://incredibleabhishek.com';

export default defineConfig({
  site,
  build: { inlineStylesheets: 'auto' },
  compressHTML: true,
  // In `npm run dev`, /practice/ is passed to the practice app's dev server
  // (`npm run dev:embedded` in apps/practice).
  vite: { server: { proxy: { '/practice': 'http://localhost:5174' }, fs: { allow: ['../..'] } } },
});
