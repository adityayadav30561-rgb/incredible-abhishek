import { useToast } from '../lib/toast';

/** Where toasts appear. Mounted by every top-level layout. */
export function ToastHost() {
  const t = useToast();
  return t ? <div className="toast" role="status">{t.text}{t.xp ? <b>+{t.xp} XP</b> : null}</div> : null;
}
