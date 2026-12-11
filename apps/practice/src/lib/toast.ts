import { useEffect, useState } from 'react';

type Toast = { id: number; text: string; xp?: number };
let listeners: ((t: Toast | null, done?: number) => void)[] = [];
let seq = 0;

/** Shows a short message at the bottom of the screen. */
export function toast(text: string, xp?: number) {
  const t = { id: ++seq, text, xp };
  listeners.forEach((l) => l(t));
  // Longer messages stay a little longer. A timer only clears its own toast.
  setTimeout(() => listeners.forEach((l) => l(null, t.id)), Math.min(6000, 2600 + text.length * 25));
}

export function useToast() {
  const [t, setT] = useState<Toast | null>(null);
  useEffect(() => {
    const l = (x: Toast | null, done?: number) => setT((cur) => (x === null ? (cur && cur.id === done ? null : cur) : x));
    listeners.push(l);
    return () => {
      listeners = listeners.filter((f) => f !== l);
    };
  }, []);
  return t;
}
