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

if (!reduce) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out', duration: 0.8 });
  hero();
  reveals();
  gallery();
  practicePhone();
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
  if (bm) tl.to(bm, { fill: '#ffc531', duration: 0.3 }, '+=0.2');
  gsap.to(phone, {
    y: -40,
    ease: 'none',
    scrollTrigger: { trigger: phone, start: 'top bottom', end: 'bottom top', scrub: true },
  });
}
