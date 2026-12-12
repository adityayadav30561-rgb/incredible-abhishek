import { useEffect, useRef, type RefObject } from 'react';

/**
 * Horizontal swipe on touch screens, like paging in a native app. The element follows the finger a
 * little; a clear sideways swipe calls next or prev. Vertical scrolls, text fields and anything that
 * scrolls sideways on its own are left alone.
 */
export function useSwipe(ref: RefObject<HTMLElement | null>, handlers: { next?: () => void; prev?: () => void }) {
  // Latest handlers without re-binding: a re-render mid-swipe must not drop the gesture.
  const latest = useRef(handlers);
  latest.current = handlers;
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia('(pointer: coarse)').matches) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let x0 = 0, y0 = 0, t0 = 0, dx = 0, mode: 'idle' | 'maybe' | 'swipe' | 'scroll' = 'idle';

    const sideScroller = (n: EventTarget | null) => {
      for (let e = n as HTMLElement | null; e && e !== el; e = e.parentElement) {
        if (e.matches('input, textarea, select, [contenteditable]')) return true;
        if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible') return true;
      }
      return false;
    };
    const paint = (x: number, animate: boolean) => {
      if (still) return;
      el.style.transition = animate ? 'transform .22s cubic-bezier(.2,.8,.2,1), opacity .22s' : 'none';
      el.style.transform = x ? `translateX(${x}px)` : '';
      el.style.opacity = x ? String(1 - Math.min(0.35, Math.abs(x) / 600)) : '';
    };
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1 || sideScroller(e.target)) { mode = 'idle'; return; }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); dx = 0; mode = 'maybe';
    };
    const move = (e: TouchEvent) => {
      if (mode === 'idle' || mode === 'scroll') return;
      const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
      if (mode === 'maybe') {
        if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
        mode = Math.abs(mx) > Math.abs(my) * 1.3 ? 'swipe' : 'scroll';
        if (mode === 'scroll') return;
      }
      dx = mx;
      // Resist where there is nowhere to go.
      const on = latest.current;
      const can = dx < 0 ? !!on.next : !!on.prev;
      paint(can ? dx * 0.45 : dx * 0.12, false);
    };
    const end = () => {
      if (mode !== 'swipe') { mode = 'idle'; return; }
      mode = 'idle';
      const fast = Math.abs(dx) / Math.max(1, Date.now() - t0) > 0.5;
      const go = Math.abs(dx) > 80 || (fast && Math.abs(dx) > 40);
      const fn = dx < 0 ? latest.current.next : latest.current.prev;
      paint(0, true);
      if (go && fn) {
        if ('vibrate' in navigator) navigator.vibrate?.(8);
        fn();
      }
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: true });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
      el.style.transform = ''; el.style.opacity = ''; el.style.transition = '';
    };
    // Re-bind when the element itself changes (a page can render without it first).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref.current]);
}
