import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://incredibleabhishek.com',
  build: { inlineStylesheets: 'auto' },
  compressHTML: true,
});
