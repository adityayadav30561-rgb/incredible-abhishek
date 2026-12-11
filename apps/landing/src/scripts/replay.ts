import { gsap } from 'gsap';

/**
 * Replays the hero's class pages: each page is uncovered in horizontal bands, left to right,
 * with the pen following, and the view scrolls as the writing moves down the page.
 * Pauses while the player is off-screen or the tab is hidden.
 */
export function playReplay(root: HTMLElement) {
  const screen = root.querySelector<HTMLElement>('.screen');
  const pen = root.querySelector<SVGSVGElement>('[data-pen]');
  const titleEl = root.querySelector<HTMLElement>('[data-replay-title]');
  const pageNo = root.querySelector<HTMLElement>('[data-page-no]');
  const progress = root.querySelector<HTMLElement>('[data-progress]');
  const pages = Array.from(root.querySelectorAll<HTMLElement>('[data-page]'));
  if (!screen || !pen || !pages.length) return;

  const BANDS = 18;
  const BAND_TIME = 0.42;

  let onScreen = false;
  let wake: (() => void) | null = null;
  const visible = () => (onScreen && !document.hidden ? Promise.resolve() : new Promise<void>((r) => (wake = r)));
  const check = () => {
    if (onScreen && !document.hidden && wake) {
      wake();
      wake = null;
    }
  };
  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    check();
  }).observe(root);
  document.addEventListener('visibilitychange', check);

  const wait = (s: number) => new Promise((r) => gsap.delayedCall(s, r));
  const clip = (y0: number, x: number, y1: number) =>
    `polygon(0% 0%, 100% 0%, 100% ${y0}%, ${x}% ${y0}%, ${x}% ${y1}%, 0% ${y1}%)`;

  async function playPage(page: HTMLElement, index: number) {
    const img = page.querySelector('img')!;
    if (!img.complete) await new Promise((r) => img.addEventListener('load', r, { once: true }));
    const viewH = screen!.clientHeight;
    const pageH = page.clientHeight;
    const penH = pen!.getBoundingClientRect().height;

    if (titleEl) titleEl.textContent = page.dataset.title ?? '';
    if (pageNo) pageNo.textContent = `${index + 1} / ${pages.length}`;
    gsap.set(page, { y: 0, opacity: 1, clipPath: clip(0, 0, 0) });
    await gsap.fromTo(page, { opacity: 0 }, { opacity: 1, duration: 0.3 });
    gsap.set(pen, { opacity: 1 });

    for (let b = 0; b < BANDS; b++) {
      await visible();
      const y0 = (b / BANDS) * 100;
      const y1 = ((b + 1) / BANDS) * 100;
      const lineY = (y1 / 100) * pageH;
      // Keep the line being written in the lower part of the view, like a teacher scrolling down.
      const scroll = -Math.min(Math.max(0, lineY - viewH * 0.72), pageH - viewH);
      gsap.to(page, { y: scroll, duration: 0.6, ease: 'power2.out' });
      const state = { x: 0 };
      await gsap.to(state, {
        x: 100,
        duration: BAND_TIME,
        ease: 'none',
        onUpdate: () => {
          page.style.clipPath = clip(y0, state.x, y1);
          const y = lineY + (gsap.getProperty(page, 'y') as number);
          gsap.set(pen, { x: (state.x / 100) * page.clientWidth, y: y - penH + Math.sin(state.x * 0.9) * 2 });
        },
      });
      if (progress) progress.style.width = `${((index + (b + 1) / BANDS) / pages.length) * 100}%`;
    }
    page.style.clipPath = 'none';
    gsap.to(pen, { opacity: 0, duration: 0.2 });
    await wait(1.6);
  }

  async function loop() {
    for (;;) {
      for (let i = 0; i < pages.length; i++) {
        await visible();
        const prev = pages[(i + pages.length - 1) % pages.length];
        if (prev !== pages[i]) gsap.to(prev, { opacity: 0, y: '-=40', duration: 0.4 });
        await playPage(pages[i], i);
      }
    }
  }

  pages.forEach((p, i) => gsap.set(p, { opacity: i === 0 ? 1 : 0 }));
  loop();
}
