import { useEffect, useState } from 'react';

type Toast = { id: number; text: string; xp?: number };
let listeners: ((t: Toast | null) => void)[] = [];
let seq = 0;

/** Shows a short message at the bottom of the screen. */
export function toast(text: string, xp?: number) {
  const t = { id: ++seq, text, xp };
  listeners.forEach((l) => l(t));
  setTimeout(() => listeners.forEach((l) => l(null)), 2600);
}

export function useToast() {
  const [t, setT] = useState<Toast | null>(null);
  useEffect(() => {
    const l = (x: Toast | null) => setT((cur) => (x === null && cur && seq !== cur.id ? cur : x));
    listeners.push(l);
    return () => {
      listeners = listeners.filter((f) => f !== l);
    };
  }, []);
  return t;
}
