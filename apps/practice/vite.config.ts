import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Link previews (WhatsApp, Telegram) need absolute addresses, the same site as the main site's.
const site = (process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
  || 'https://incredibleabhishek.com').replace(/\/$/, '');
const base = process.env.PRACTICE_BASE || '/';
const preview = () => ({
  name: 'link-preview',
  transformIndexHtml: () => [
    ['og:type', 'website'], ['og:site_name', 'Incredible Abhishek'], ['og:title', 'CAPF AC practice · Incredible Abhishek'],
    ['og:description', 'Real UPSC CAPF AC papers, timed tests, revision, duels and Paper 2 writing practice. Free.'],
    ['og:url', site + base], ['og:image', `${site}/og.jpg`], ['og:image:width', '1200'], ['og:image:height', '630'], ['og:locale', 'en_IN'],
  ].map(([property, content]) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' as const }))
    .concat([{ tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } as Record<string, string>, injectTo: 'head' as const }]),
});

// During development the app is also served inside the main site at /practice/
// (see apps/landing/package.json). PRACTICE_BASE and PRACTICE_OUT set that up;
// left unset, it builds for its own subdomain.
export default defineConfig({
  base,
  build: process.env.PRACTICE_OUT ? { outDir: process.env.PRACTICE_OUT, emptyOutDir: true } : {},
  plugins: [react(), preview()],
  server: { port: 5174, fs: { allow: ['../..'] } },
  preview: { port: 5174 },
});
