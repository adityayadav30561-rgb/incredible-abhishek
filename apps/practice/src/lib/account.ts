import { useSyncExternalStore } from 'react';
import { backendMode, explain, getSupabase } from './backend';
import { actions, getState } from './store';

/*
 * The signed-in account. Sign-in is by a six-digit code sent to the student's email; the first
 * time, the student fills in a name and a state, which decides their regional chat room.
 */

export type Role = 'student' | 'mentor' | 'admin';
export type Account = {
  id: string;
  email: string;
  name: string;
  state: string;
  role: Role;
  stateChangedAt: number;
  bannedUntil?: number;
};

export type AccountStatus =
  | { kind: 'off' }
  | { kind: 'loading' }
  | { kind: 'signed-out' }
  | { kind: 'needs-profile'; id: string; email: string }
  | { kind: 'ready'; account: Account };

/** A state can be changed once in this many days (the database enforces the same). */
export const STATE_COOLDOWN_DAYS = 30;

let status: AccountStatus = backendMode === 'off' ? { kind: 'off' } : { kind: 'loading' };
const listeners = new Set<() => void>();
function setStatus(next: AccountStatus) {
  status = next;
  if (next.kind === 'ready') {
    // The practice profile (leaderboard name and state) follows the account.
    const p = getState().profile;
    if (p.name !== next.account.name || p.state !== next.account.state) actions.setProfile({ name: next.account.name, state: next.account.state });
  }
  listeners.forEach((l) => l());
}

export function useAccount(): AccountStatus {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
    () => status,
  );
}
export const getAccount = () => (status.kind === 'ready' ? status.account : null);

type Row = { id: string; name: string; state: string; role: Role; state_changed_at: string; banned_until: string | null };
const fromRow = (r: Row, email: string): Account => ({
  id: r.id, email, name: r.name, state: r.state, role: r.role,
  stateChangedAt: Date.parse(r.state_changed_at),
  bannedUntil: r.banned_until ? Date.parse(r.banned_until) : undefined,
});

/** When the state can next be changed, or null if it can be changed now. */
export function nextStateChange(a: Account): number | null {
  const at = a.stateChangedAt + STATE_COOLDOWN_DAYS * 86400000;
  return at > Date.now() ? at : null;
}

interface AccountBackend {
  start(): void;
  sendCode(email: string): Promise<{ devCode?: string }>;
  verify(email: string, code: string): Promise<void>;
  createProfile(name: string, state: string): Promise<void>;
  update(p: { name?: string; state?: string }): Promise<void>;
  signOut(): Promise<void>;
}

// ---------------------------------------------------------------------------------------
// Server: Supabase Auth with email codes, and the profiles table.

const server: AccountBackend = {
  async start() {
    const sb = await getSupabase();
    const load = async (id: string, email: string) => {
      const { data, error } = await sb.from('profiles').select('id,name,state,role,state_changed_at,banned_until').eq('id', id).maybeSingle();
      if (error) { console.warn('profile', error); setStatus({ kind: 'needs-profile', id, email }); return; }
      setStatus(data ? { kind: 'ready', account: fromRow(data as Row, email) } : { kind: 'needs-profile', id, email });
    };
    sb.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (u) load(u.id, u.email ?? ''); else setStatus({ kind: 'signed-out' });
    });
    sb.auth.onAuthStateChange((event, session) => {
      const u = session?.user;
      if (!u) { setStatus({ kind: 'signed-out' }); return; }
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') load(u.id, u.email ?? '');
    });
  },
  async sendCode(email) {
    const redirect = location.origin + location.pathname;
    const { error } = await (await getSupabase()).auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: redirect } });
    if (error) throw new Error(explain(error));
    return {};
  },
  async verify(email, code) {
    const { error } = await (await getSupabase()).auth.verifyOtp({ email, token: code, type: 'email' });
    if (error) throw new Error(explain(error));
  },
  async createProfile(name, state) {
    if (status.kind !== 'needs-profile') return;
    const { id, email } = status;
    const { data, error } = await (await getSupabase()).from('profiles').insert({ id, name: name.trim(), state }).select('id,name,state,role,state_changed_at,banned_until').single();
    if (error) throw new Error(explain(error));
    setStatus({ kind: 'ready', account: fromRow(data as Row, email) });
  },
  async update(p) {
    const a = getAccount();
    if (!a) return;
    const { data, error } = await (await getSupabase()).from('profiles').update(p).eq('id', a.id).select('id,name,state,role,state_changed_at,banned_until').single();
    if (error) throw new Error(explain(error));
    setStatus({ kind: 'ready', account: fromRow(data as Row, a.email) });
  },
  async signOut() {
    await (await getSupabase()).auth.signOut();
    setStatus({ kind: 'signed-out' });
  },
};

// ---------------------------------------------------------------------------------------
// Local test mode, for development without a server. Accounts live in this browser; the
// signed-in account is per tab, so two tabs can be two students talking to each other.

type LocalUser = { id: string; email: string; name?: string; state?: string; role: Role; stateChangedAt?: number };
const LKEY = 'ia-local-users';
const SKEY = 'ia-local-session';
const users = (): Record<string, LocalUser> => { try { return JSON.parse(localStorage.getItem(LKEY) || '{}'); } catch { return {}; } };
const saveUsers = (u: Record<string, LocalUser>) => localStorage.setItem(LKEY, JSON.stringify(u));
let pending: { email: string; code: string } | null = null;

function localLoad() {
  const email = sessionStorage.getItem(SKEY);
  const u = email ? users()[email] : undefined;
  if (!u) return setStatus({ kind: 'signed-out' });
  if (!u.name || !u.state) return setStatus({ kind: 'needs-profile', id: u.id, email: u.email });
  setStatus({ kind: 'ready', account: { id: u.id, email: u.email, name: u.name, state: u.state, role: u.role, stateChangedAt: u.stateChangedAt ?? 0 } });
}

const local: AccountBackend = {
  start() { localLoad(); },
  async sendCode(email) {
    pending = { email, code: String(Math.floor(100000 + Math.random() * 900000)) };
    return { devCode: pending.code };
  },
  async verify(email, code) {
    if (!pending || pending.email !== email || pending.code !== code) throw new Error('That code is wrong or has expired. Ask for a new one.');
    pending = null;
    const all = users();
    all[email] ??= { id: `local-${crypto.randomUUID()}`, email, role: /mentor|abhishek/i.test(email) ? 'mentor' : 'student' };
    saveUsers(all);
    sessionStorage.setItem(SKEY, email);
    localLoad();
  },
  async createProfile(name, state) {
    if (status.kind !== 'needs-profile') return;
    const all = users();
    Object.assign(all[status.email], { name: name.trim(), state, stateChangedAt: Date.now() });
    saveUsers(all);
    localLoad();
  },
  async update(p) {
    const a = getAccount();
    if (!a) return;
    const all = users();
    const u = all[a.email];
    if (p.state && p.state !== u.state) {
      const next = nextStateChange(a);
      if (next) throw new Error(explain({ message: 'state_cooldown', hint: new Date(next).toISOString() }));
      u.state = p.state;
      u.stateChangedAt = Date.now();
    }
    if (p.name) u.name = p.name.trim();
    saveUsers(all);
    localLoad();
  },
  async signOut() {
    sessionStorage.removeItem(SKEY);
    setStatus({ kind: 'signed-out' });
  },
};

const backend: AccountBackend | null = backendMode === 'server' ? server : backendMode === 'local' ? local : null;
backend?.start();

const off = () => Promise.reject(new Error('Accounts are not open yet.'));
export const account = {
  sendCode: (email: string) => backend?.sendCode(email.trim().toLowerCase()) ?? off(),
  verify: (email: string, code: string) => backend?.verify(email.trim().toLowerCase(), code.trim()) ?? off(),
  createProfile: (name: string, state: string) => backend?.createProfile(name, state) ?? off(),
  update: (p: { name?: string; state?: string }) => backend?.update(p) ?? off(),
  signOut: () => backend?.signOut() ?? off(),
};
