import type { SupabaseClient } from '@supabase/supabase-js';

/*
 * The server for accounts and chat is a Supabase project, set with two variables at build time:
 *   VITE_SUPABASE_URL       https://<project>.supabase.co
 *   VITE_SUPABASE_ANON_KEY  the project's anon (public) key
 * The database rules are in supabase/migrations. Without the variables, a development build
 * runs accounts and chat in a local test mode (this browser only), and a production build
 * shows chat as not open yet.
 */

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export type BackendMode = 'server' | 'local' | 'off';
export const backendMode: BackendMode = url && key ? 'server' : import.meta.env.DEV ? 'local' : 'off';

/** The Supabase client, loaded on first use so the library is not in the first download. */
let client: Promise<SupabaseClient> | null = null;
export function getSupabase(): Promise<SupabaseClient> {
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url!, key!, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }));
  return client;
}

/** The room a state's students share, the same as public.state_room() in the database. */
export const stateRoom = (state: string) => `state:${state.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-+|-+$/g, '')}`;

/** Turns a database error into a sentence for the student. */
export function explain(e: unknown): string {
  const err = e as { message?: string; hint?: string; code?: string; status?: number } | null;
  const m = err?.message ?? String(e);
  if (/slow_down/.test(m)) return 'You are sending messages too quickly. Wait a few seconds.';
  if (/empty_message/.test(m)) return 'Write something first.';
  if (/state_cooldown/.test(m)) return `Your state can be changed once every 30 days. Next change from ${fmtDate(err?.hint)}.`;
  if (/row-level security/.test(m)) return 'That is not allowed from your account.';
  if (/messages_body_check|too long/.test(m)) return 'Messages can be up to 500 characters.';
  if (/security purposes|only request this after/i.test(m)) return 'Wait a minute before asking for another code.';
  if (/profiles_name_check/.test(m)) return 'A name is 2 to 40 characters.';
  if (/rate limit|over_email_send_rate_limit|429/i.test(m) || err?.status === 429) return 'Too many attempts. Try again in a minute.';
  if (/Token has expired|invalid|otp/i.test(m)) return 'That code is wrong or has expired. Ask for a new one.';
  if (/fetch|network|Failed to fetch/i.test(m)) return 'No connection. Check your internet and try again.';
  return m;
}

export function fmtDate(iso?: string | number | null) {
  if (!iso) return 'later';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
