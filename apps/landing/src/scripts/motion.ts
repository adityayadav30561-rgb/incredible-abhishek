import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { playReplay } from './replay';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

/* The player's clock ticks whether or not motion is allowed. */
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

/* Motion. Skipped entirely for people who ask for reduced motion. */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Countdown to the exam, in every [data-countdown] block. */
const countdowns = $$('[data-countdown]');
if (countdowns.length) {
  const tick = () => {
    for (const el of countdowns) {
      const left = Math.max(0, new Date(el.dataset.countdown!).getTime() - Date.now());
      const parts: Record<string, number> = {
        d: Math.floor(left / 864e5),
        h: Math.floor(left / 36e5) % 24,
        m: Math.floor(left / 6e4) % 60,
        s: Math.floor(left / 1e3) % 60,
      };
      for (const out of $$('[data-cd]', el)) {
        const k = out.dataset.cd!;
        out.textContent = k === 'd' ? String(parts.d) : String(parts[k]).padStart(2, '0');
      }
    }
  };
  tick();
  setInterval(tick, 1000);
}

/* Platform screens: tabs switch the screenshot. */
const showcase = $('[data-showcase]');
if (showcase) {
  const tabs = $$<HTMLButtonElement>('[data-sc-tab]', showcase);
  const select = (id: string) => {
    for (const t of tabs) t.setAttribute('aria-selected', String(t.dataset.scTab === id));
    for (const shot of $$('[data-sc-shot]', showcase)) {
      const on = shot.dataset.scShot === id;
      shot.hidden = !on;
      if (on && !reduce) gsap.fromTo(shot, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45 });
    }
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t.dataset.scTab!));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const next = tabs[(i + d + tabs.length) % tabs.length];
      next.focus();
      select(next.dataset.scTab!);
    });
  });
}

if (!reduce) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out', duration: 0.8 });
  hero();
  reveals();
  gallery();
  stages();
  arjunaStamp();
  showcaseMotion();
}

/** The dashed line through the exam stages fills in as you scroll past it. */
function stages() {
  const line = $('[data-stage-line]');
  if (!line) return;
  gsap.fromTo(line, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '[data-stages]', start: 'top 75%', end: 'bottom 55%', scrub: 0.5 } });
}

/** The CLASSIFIED stamp lands on the Arjuna file. */
function arjunaStamp() {
  const stamp = $('[data-stamp]');
  if (!stamp) return;
  gsap.fromTo(stamp, { scale: 2.4, opacity: 0, rotate: -2 }, {
    scale: 1, opacity: 0.88, rotate: -9, duration: 0.45, ease: 'power4.in',
    scrollTrigger: { trigger: stamp, start: 'top 80%', once: true },
    onComplete: () => { gsap.fromTo('[data-folder]', { x: -3 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' }); },
  });
}

function showcaseMotion() {
  const phone = $('[data-phone]');
  if (phone) gsap.fromTo(phone, { y: 60 }, { y: -20, ease: 'none', scrollTrigger: { trigger: phone, start: 'top bottom', end: 'bottom top', scrub: true } });
  const ranks = $$('[data-ladder] li');
  if (ranks.length) gsap.from(ranks, { y: 18, opacity: 0, stagger: 0.05, duration: 0.5, scrollTrigger: { trigger: '[data-ladder]', start: 'top 85%', once: true } });
}

function hero() {
  const lines = $$('[data-hero-line]');
  const player = $('.hero-player');
  if (!lines.length && !player) return;
  // [data-hero] blocks start hidden in CSS so nothing flashes before this runs.
  gsap.set('[data-hero]', { visibility: 'visible' });
  const tl = gsap.timeline({ delay: 0.05 });
  tl.fromTo(lines, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, stagger: 0.09, duration: 0.9 });
  if (player) {
    tl.fromTo(player, { autoAlpha: 0, y: 40, scale: 0.97 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.1 }, 0.2);
    const replay = $('[data-replay]', player);
    if (replay) tl.call(() => playReplay(replay), [], 0.9);
  }
}

function reveals() {
  const items = $$('[data-reveal]');
  gsap.set(items, { opacity: 0, y: 24 });
  ScrollTrigger.batch(items, {
    start: 'top 90%',
    once: true,
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, stagger: 0.07, overwrite: true }),
  });
}

/** On wide screens the notes gallery scrolls sideways as the page scrolls down. */
function gallery() {
  const section = $('[data-gallery]');
  const scroller = $('[data-gallery-scroller]');
  const track = $('[data-gallery-track]');
  if (!section || !scroller || !track) return;
  ScrollTrigger.matchMedia({
    '(min-width: 1000px)': () => {
      scroller.style.overflow = 'visible';
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
        },
      });
      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        gsap.set(track, { x: 0 });
        scroller.style.overflow = '';
      };
    },
  });
}

