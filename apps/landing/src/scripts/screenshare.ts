import { gsap } from 'gsap';

/**
 * Plays the hero screen share like a recording: each [data-step] in a page appears in DOM order
 * (typed slide content fades in, handwriting is inked left to right with the pen following,
 * strokes are drawn along their path), then the page scrolls to the next one. Loops forever,
 * and pauses while the screen is off-screen or the tab is hidden.
 */
export function playScreenShare(root: HTMLElement) {
  const paper = root.querySelector<HTMLElement>('.ss-paper');
  const scroller = root.querySelector<HTMLElement>('[data-scroll]');
  const pen = root.querySelector<SVGSVGElement>('[data-pen]');
  const pageNo = root.querySelector<HTMLElement>('[data-page-no]');
  const progress = root.querySelector<HTMLElement>('[data-progress]');
  if (!paper || !scroller || !pen) return;

  const pages = Array.from(root.querySelectorAll<HTMLElement>('[data-page]'));
  const stepsByPage = pages.map((p) => Array.from(p.querySelectorAll<HTMLElement | SVGPathElement>('[data-step]')));
  const all = stepsByPage.flat();
  const total = all.length;

  // Visibility gate: the loop waits here while the screen can't be seen.
  let onScreen = false;
  let wake: (() => void) | null = null;
  const visible = () =>
    onScreen && !document.hidden ? Promise.resolve() : new Promise<void>((r) => (wake = r));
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

  // Positions are measured live, so the loop keeps working after a resize or scroll.
  const box = (el: Element) => {
    const r = el.getBoundingClientRect();
    const p = paper.getBoundingClientRect();
    return { x: r.left - p.left, y: r.top - p.top, w: r.width, h: r.height };
  };
  // The pen's nib is at its bottom-left corner.
  const penTo = (x: number, y: number, duration = 0) => {
    const h = pen.getBoundingClientRect().height;
    const vars = { x, y: y - h, opacity: 1 };
    return duration ? gsap.to(pen, { ...vars, duration, ease: 'power2.inOut' }) : gsap.set(pen, vars);
  };

  const screenLength = (path: SVGPathElement) => {
    const m = path.getScreenCTM();
    const len = path.getTotalLength();
    if (!m) return len;
    let total = 0;
    let prev: DOMPoint | null = null;
    for (let i = 0; i <= 40; i++) {
      const pt = path.getPointAtLength((len * i) / 40);
      const sp = new DOMPoint(pt.x, pt.y).matrixTransform(m);
      if (prev) total += Math.hypot(sp.x - prev.x, sp.y - prev.y);
      prev = sp;
    }
    return total;
  };

  function hideAll() {
    for (const el of all) {
      const kind = el.dataset.step;
      if (kind === 'type') gsap.set(el, { opacity: 0, y: 8 });
      else if (kind === 'write') gsap.set(el, { clipPath: 'inset(-20% 100% -20% 0)' });
      else if (kind === 'hl') gsap.set(el, { scaleX: 0 });
      else if (kind === 'pop') gsap.set(el, { opacity: 0, scale: 0.85, rotate: -8 });
      else if (kind === 'draw') {
        const path = el as SVGPathElement;
        const len = screenLength(path) + 2;
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len, opacity: 0 });
      }
    }
  }

  async function step(el: HTMLElement | SVGPathElement) {
    const kind = el.dataset.step;
    if (kind === 'type') {
      await gsap.to(el, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' });
      await wait(0.12);
      return;
    }
    if (kind === 'pop') {
      await gsap.to(el, { opacity: 1, scale: 1, rotate: -2, duration: 0.45, ease: 'back.out(2)' });
      return;
    }
    if (kind === 'write' || kind === 'hl') {
      const b = box(el);
      const baseline = b.y + b.h * 0.78;
      await penTo(b.x, baseline, 0.35);
      const chars = (el.textContent ?? '').trim().length || 14;
      const duration = Math.min(2.2, Math.max(0.5, chars * 0.055));
      const tween =
        kind === 'write'
          ? { clipPath: 'inset(-20% 0% -20% 0)' }
          : { scaleX: 1 };
      // A small up-and-down wobble while writing reads as handwriting rather than a slide-in.
      const wobble = kind === 'write' ? gsap.to(pen, { y: '-=3', duration: 0.09, yoyo: true, repeat: -1, ease: 'sine.inOut' }) : null;
      await Promise.all([
        gsap.to(el, { ...tween, duration, ease: 'none' }),
        gsap.to(pen, { x: b.x + b.w, duration, ease: 'none' }),
      ]);
      wobble?.kill();
      await wait(0.15);
      return;
    }
    if (kind === 'draw') {
      const path = el as SVGPathElement;
      const len = path.getTotalLength();
      const onScreen = screenLength(path) + 2;
      gsap.set(path, { strokeDasharray: onScreen, strokeDashoffset: onScreen, opacity: 1 });
      const at = (d: number) => {
        const m = path.getScreenCTM();
        const pt = path.getPointAtLength(d);
        const p = paper.getBoundingClientRect();
        if (!m) return { x: 0, y: 0 };
        const sp = new DOMPoint(pt.x, pt.y).matrixTransform(m);
        return { x: sp.x - p.left, y: sp.y - p.top };
      };
      const start = at(0);
      await penTo(start.x, start.y, 0.3);
      const state = { d: 0 };
      const h = pen.getBoundingClientRect().height;
      await gsap.to(state, {
        d: len,
        duration: Math.min(1.4, Math.max(0.5, onScreen / 260)),
        ease: 'power1.inOut',
        onUpdate: () => {
          gsap.set(path, { strokeDashoffset: onScreen * (1 - state.d / len) });
          const p = at(state.d);
          gsap.set(pen, { x: p.x, y: p.y - h });
        },
      });
      await wait(0.1);
    }
  }

  async function loop() {
    let done = 0;
    for (;;) {
      hideAll();
      gsap.set(scroller, { y: 0 });
      gsap.set(pen, { opacity: 0 });
      if (pageNo) pageNo.textContent = `Page 1 of ${pages.length}`;
      done = 0;
      await gsap.to(scroller, { opacity: 1, duration: 0.4 });

      for (let i = 0; i < pages.length; i++) {
        if (i > 0) {
          await visible();
          await gsap.to(pen, { opacity: 0, duration: 0.2 });
          await gsap.to(scroller, { y: -pages[i].offsetTop, duration: 1.1, ease: 'power2.inOut' });
          if (pageNo) pageNo.textContent = `Page ${i + 1} of ${pages.length}`;
        }
        for (const el of stepsByPage[i]) {
          await visible();
          await step(el);
          done++;
          if (progress) gsap.to(progress, { width: `${8 + (done / total) * 90}%`, duration: 0.4 });
        }
        await wait(1.4);
      }
      await wait(1.8);
      await gsap.to([scroller, pen], { opacity: 0, duration: 0.5 });
    }
  }

  hideAll();
  loop();
}
