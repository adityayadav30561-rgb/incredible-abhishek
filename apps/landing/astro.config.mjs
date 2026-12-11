import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://incredibleabhishek.com',
  build: { inlineStylesheets: 'auto' },
  compressHTML: true,
  // In `npm run dev`, /practice/ is passed to the practice app's dev server
  // (`npm run dev:embedded` in apps/practice).
  vite: { server: { proxy: { '/practice': 'http://localhost:5174' }, fs: { allow: ['../..'] } } },
});
