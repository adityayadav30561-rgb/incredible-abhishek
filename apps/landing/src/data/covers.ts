import type { ImageMetadata } from 'astro';

/**
 * Course cover images. Put a file named after the course slug in src/assets/courses/
 * (for example capf-ac-foundation.jpg) and it appears on the course card and course page,
 * resized and converted to WebP at build time. Courses without a file keep the plain card.
 */
const files = import.meta.glob<{ default: ImageMetadata }>('../assets/courses/*.{jpg,jpeg,png,webp,avif}', {
  eager: true,
});

const bySlug = new Map<string, ImageMetadata>();
for (const [path, mod] of Object.entries(files)) {
  const slug = path.split('/').pop()!.replace(/\.[^.]+$/, '');
  bySlug.set(slug, mod.default);
}

export const coverFor = (slug: string) => bySlug.get(slug);
