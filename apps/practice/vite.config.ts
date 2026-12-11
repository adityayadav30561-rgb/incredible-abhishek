import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development the app is also served inside the main site at /practice/
// (see apps/landing/package.json). PRACTICE_BASE and PRACTICE_OUT set that up;
// left unset, it builds for its own subdomain.
export default defineConfig({
  base: process.env.PRACTICE_BASE || '/',
  build: process.env.PRACTICE_OUT ? { outDir: process.env.PRACTICE_OUT, emptyOutDir: true } : {},
  plugins: [react()],
  server: { port: 5174, fs: { allow: ['../..'] } },
  preview: { port: 5174 },
});
