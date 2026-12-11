import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

/* Live clocks and the countdown run whether or not motion is allowed. */

function startLectureClocks() {
  for (const el of $$('[data-clock]')) {
    let s = 42 * 60 + 18;
    setInterval(() => {
      s++;
      el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }, 1000);
  }
  for (const el of $$('[data-clock-down]')) {
    let s = 72;
    setInterval(() => {
      s = s <= 0 ? 90 : s - 1;
      el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    }, 1000);
  }
}

function startCountdown() {
  const el = $('[data-countdown]');
  if (!el) return;
  const target = new Date(`${el.dataset.countdown}T09:00:00+05:30`).getTime();
  const parts = { d: $('[data-cd="d"]', el)!, h: $('[data-cd="h"]', el)!, m: $('[data-cd="m"]', el)!, s: $('[data-cd="s"]', el)! };
  const tick = () => {
    const left = Math.max(0, target - Date.now());
    const d = Math.floor(left / 864e5);
    const h = Math.floor((left / 36e5) % 24);
    const m = Math.floor((left / 6e4) % 60);
    const s = Math.floor((left / 1e3) % 60);
    parts.d.textContent = String(d);
    parts.h.textContent = String(h).padStart(2, '0');
    parts.m.textContent = String(m).padStart(2, '0');
    parts.s.textContent = String(s).padStart(2, '0');
  };
  tick();
  setInterval(tick, 1000);
}

startLectureClocks();
startCountdown();

/* Motion. Skipped entirely for people who ask for reduced motion. */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reduce) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out', duration: 0.9 });

  heroIntro();
  heroScroll();
  reveals();
  lectures();
  arjunaPlan();
  practicePhone();
}

function heroIntro() {
  const words = $$('[data-word]');
  if (!words.length) return;
  // These start hidden in CSS (see .js-motion rules) so nothing flashes before this runs.
  const tl = gsap.timeline({ delay: 0.1 });
  tl.set('.hero-title', { visibility: 'visible' })
    .fromTo(words, { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: 0.06, ease: 'power4.out' })
    .fromTo('[data-star]', { scale: 0, rotate: -90, autoAlpha: 0 }, { scale: 1, rotate: 0, autoAlpha: 1, duration: 0.6, stagger: 0.12, ease: 'back.out(2.2)' }, 0.25)
    .fromTo('[data-hero-side]', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0 }, 0.5)
    .fromTo('[data-hero-stage]', { autoAlpha: 0, y: 80 }, { autoAlpha: 1, y: 0, duration: 1.2 }, 0.55)
    .fromTo('[data-float]', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.12 }, 1.1);
}

function heroScroll() {
  const tilt = $('[data-hero-tilt]');
  if (!tilt) return;
  // The screen starts tipped back and lays flat as it scrolls into view.
  gsap.fromTo(
    tilt,
    { rotateX: 14, scale: 0.94 },
    {
      rotateX: 0,
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: '[data-hero-stage]', start: 'top 85%', end: 'top 15%', scrub: 0.6 },
    },
  );
  const floats = $$('[data-float]');
  floats.forEach((el, i) =>
    gsap.to(el, {
      yPercent: i % 2 ? -50 : -25,
      ease: 'none',
      scrollTrigger: { trigger: '[data-hero-stage]', start: 'top bottom', end: 'bottom top', scrub: true },
    }),
  );
}

function reveals() {
  const items = $$('[data-reveal]').filter((el) => !el.closest('[data-hero-side]'));
  gsap.set(items, { opacity: 0, y: 28 });
  ScrollTrigger.batch(items, {
    start: 'top 88%',
    once: true,
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, stagger: 0.08, overwrite: true }),
  });
}

function lectures() {
  for (const lec of $$('[data-lecture]')) {
    const lines = $$('[data-chalk]', lec);
    const scribble = $<SVGPathElement>('[data-draw]', lec);
    const pointer = $('[data-pointer]', lec);
    const bars = $$('.poll-bar', lec);
    const chat = $$('[data-chat] li', lec);

    gsap.set(lines, { clipPath: 'inset(0 100% 0 0)' });
    if (scribble) {
      const len = scribble.getTotalLength();
      gsap.set(scribble, { strokeDasharray: len, strokeDashoffset: len });
    }
    gsap.set(bars, { width: 0 });
    gsap.set(chat, { opacity: 0, y: 10 });

    const tl = gsap.timeline({
      scrollTrigger: { trigger: lec, start: 'top 75%', once: true },
      delay: 0.3,
    });
    // Chalk writes each line left to right, with the pointer following.
    lines.forEach((line, i) => {
      tl.to(line, { clipPath: 'inset(0 0% 0 0)', duration: 0.7, ease: 'power1.inOut' }, i === 0 ? 0 : '>-0.1');
    });
    if (scribble) tl.to(scribble, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut' });
    if (pointer) {
      tl.fromTo(pointer, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3 }, 0.2).to(
        pointer,
        { keyframes: { left: ['62%', '48%', '70%', '56%'], top: ['58%', '40%', '66%', '74%'] }, duration: 3, ease: 'sine.inOut' },
        0.3,
      );
    }
    tl.to(bars, { width: (_i, el: HTMLElement) => `${el.dataset.pct}%`, duration: 1.2, stagger: 0.08, ease: 'power2.out' }, 0.6);
    tl.to(chat, { opacity: 1, y: 0, duration: 0.4, stagger: 0.45 }, 0.8);
  }
}

function arjunaPlan() {
  const line = $('[data-plan-line]');
  if (!line) return;
  gsap.fromTo(
    line,
    { scaleY: 0 },
    { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '[data-plan]', start: 'top 75%', end: 'bottom 60%', scrub: 0.5 } },
  );
  for (const item of $$('[data-plan-item]')) {
    gsap.from(item, { opacity: 0, x: 24, scrollTrigger: { trigger: item, start: 'top 82%', once: true } });
  }
}

function practicePhone() {
  const phone = $('.practice-phone');
  if (!phone) return;
  // The answer starts unselected; the timeline picks it, then shows the attempted note and bookmark.
  const right = $('[data-opt="right"]', phone);
  const tick = $('.tick', phone);
  const seen = $('.seen', phone);
  const bm = $('[data-bookmark] path', phone);
  right?.classList.remove('right');
  gsap.set([tick, seen], { autoAlpha: 0 });
  if (bm) gsap.set(bm, { fill: 'rgba(0,0,0,0)' });
  const tl = gsap.timeline({ scrollTrigger: { trigger: phone, start: 'top 70%', once: true } });
  tl.from(phone, { y: 60, rotate: 3, duration: 1.1 })
    .call(() => right?.classList.add('right'), [], '+=0.3')
    .fromTo(right, { scale: 0.97 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' }, '<')
    .to(tick, { autoAlpha: 1, duration: 0.3 }, '<0.1')
    .fromTo(seen, { y: 8 }, { autoAlpha: 1, y: 0, duration: 0.5 }, '+=0.3');
  if (bm) tl.to(bm, { fill: '#d9a948', duration: 0.3 }, '+=0.2');
  gsap.to(phone, {
    y: -40,
    ease: 'none',
    scrollTrigger: { trigger: phone, start: 'top bottom', end: 'bottom top', scrub: true },
  });
}
