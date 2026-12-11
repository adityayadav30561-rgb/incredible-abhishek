import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getAccount, type Role } from './account';
import { backendMode, explain, getSupabase, stateRoom } from './backend';
import type { RealtimeChannel } from '@supabase/supabase-js';

/*
 * Chat rooms: 'global' for everyone, and one room per state ('state:bihar'). Who may read and
 * write each room is decided by the database (supabase/migrations); this file loads history,
 * keeps it live and sends.
 */

export type Author = { name: string; state: string; role: Role };
export type Message = {
  id: string;
  room: string;
  userId: string;
  body: string;
  replyTo?: string;
  createdAt: number;
  deleted: boolean;
  hidden: boolean;
  author?: Author;
};

export const MAX_LEN = 500;
export const PAGE = 50;
export type Live = 'connecting' | 'live' | 'offline';

interface ChatBackend {
  history(room: string, before?: number): Promise<Message[]>;
  /**
   * Calls back with every new or changed message in the room, and with the id of one this
   * student can no longer see (hidden by a moderator); returns the unsubscribe.
   */
  subscribe(room: string, onMessage: (m: Message) => void, onLive: (l: Live) => void, onGone: (id: string) => void): () => void;
  send(room: string, body: string, replyTo?: string): Promise<Message>;
  remove(id: string): Promise<void>;
  report(id: string, reason: string): Promise<void>;
  /** Moderators only: hide a message from students, or bring back one hidden by reports. */
  setHidden(m: Message, hidden: boolean): Promise<void>;
}

// ---------------------------------------------------------------------------------------
// Server

type Row = { id: number; room: string; user_id: string; body: string; reply_to: number | null; created_at: string; deleted_at: string | null; hidden_at: string | null; author?: Author | null };
const fromRow = (r: Row): Message => ({
  id: String(r.id), room: r.room, userId: r.user_id, body: r.body,
  replyTo: r.reply_to ? String(r.reply_to) : undefined,
  createdAt: Date.parse(r.created_at), deleted: !!r.deleted_at, hidden: !!r.hidden_at,
  author: r.author ?? undefined,
});
const COLS = 'id,room,user_id,body,reply_to,created_at,deleted_at,hidden_at,author:profiles(name,state,role)';

const authors = new Map<string, Author>();
async function withAuthor(m: Message): Promise<Message> {
  if (m.author) { authors.set(m.userId, m.author); return m; }
  let a = authors.get(m.userId);
  if (!a) {
    const { data } = await (await getSupabase()).from('profiles').select('name,state,role').eq('id', m.userId).maybeSingle();
    if (data) { a = data as Author; authors.set(m.userId, a); }
  }
  return { ...m, author: a };
}

// One channel per room for the whole visit (a student has at most two rooms), shared by the
// open thread and the other tab's unread count. Channels are never closed and reopened: the
// library keeps a closing channel until the server confirms, and reopening the same room in
// that moment would hand back the closing one.
type Listener = { onMessage: (m: Message) => void; onLive: (l: Live) => void; onGone: (id: string) => void };
type Channel = { ch: RealtimeChannel; live: Live; subs: Set<Listener> };
const channels = new Map<string, Promise<Channel>>();

function join(room: string): Promise<Channel> {
  let c = channels.get(room);
  if (!c) {
    c = getSupabase().then((sb) => {
      const subs = new Set<Listener>();
      const each = (f: (l: Listener) => void) => subs.forEach(f);
      const entry: Channel = { ch: sb.channel(`chat:${room}`), live: 'connecting', subs };
      entry.ch
        .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `room=eq.${room}` }, (p) => {
          if (p.new && 'id' in p.new) withAuthor(fromRow(p.new as Row)).then((m) => each((l) => l.onMessage(m)));
        })
        // A hidden message is no longer sent to students, so a moderator's app asks the room to
        // read it again. The read goes through the database's rules, so a forged ask hides nothing.
        .on('broadcast', { event: 'recheck' }, async ({ payload }) => {
          const id = Number((payload as { id?: unknown })?.id);
          if (!Number.isInteger(id)) return;
          const { data, error } = await sb.from('messages').select(COLS).eq('id', id).maybeSingle();
          if (error) return;
          if (data) withAuthor(fromRow(data as unknown as Row)).then((m) => each((l) => l.onMessage(m)));
          else each((l) => l.onGone(String(id)));
        })
        .subscribe((st) => {
          entry.live = st === 'SUBSCRIBED' ? 'live' : st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED' ? 'offline' : 'connecting';
          each((l) => l.onLive(entry.live));
        });
      return entry;
    });
    c.catch(() => channels.delete(room));
    channels.set(room, c);
  }
  return c;
}

const server: ChatBackend = {
  async history(room, before) {
    let q = (await getSupabase()).from('messages').select(COLS).eq('room', room).order('created_at', { ascending: false }).limit(PAGE);
    if (before) q = q.lt('created_at', new Date(before).toISOString());
    const { data, error } = await q;
    if (error) throw new Error(explain(error));
    const list = (data as unknown as Row[]).map(fromRow).reverse();
    list.forEach((m) => m.author && authors.set(m.userId, m.author));
    return list;
  },
  subscribe(room, onMessage, onLive, onGone) {
    const l: Listener = { onMessage, onLive, onGone };
    let stop = false;
    let off = () => { stop = true; };
    join(room).then((c) => {
      if (stop) return;
      c.subs.add(l);
      onLive(c.live);
      off = () => { c.subs.delete(l); };
    }).catch(() => onLive('offline'));
    return () => off();
  },
  async send(room, body, replyTo) {
    const { data, error } = await (await getSupabase()).from('messages').insert({ room, body, reply_to: replyTo ? Number(replyTo) : null }).select(COLS).single();
    if (error) throw new Error(explain(error));
    return fromRow(data as unknown as Row);
  },
  async remove(id) {
    const { error } = await (await getSupabase()).from('messages').update({ deleted_at: new Date().toISOString() }).eq('id', Number(id));
    if (error) throw new Error(explain(error));
  },
  async report(id, reason) {
    const { error } = await (await getSupabase()).from('reports').insert({ message_id: Number(id), reason });
    if (error && error.code !== '23505') throw new Error(explain(error)); // 23505: already reported
  },
  async setHidden(m, hidden) {
    const { error } = await (await getSupabase()).from('messages').update({ hidden_at: hidden ? new Date().toISOString() : null }).eq('id', Number(m.id));
    if (error) throw new Error(explain(error));
    (await channels.get(m.room))?.ch.send({ type: 'broadcast', event: 'recheck', payload: { id: m.id } });
  },
};

// ---------------------------------------------------------------------------------------
// Local test mode: messages in localStorage, shared between tabs of this browser. The same
// limits as the server apply, so the app behaves the same way.

const MKEY = 'ia-local-chat';
const RKEY = 'ia-local-reports';
const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('ia-local-chat') : null;
const readAll = (): Message[] => { try { return JSON.parse(localStorage.getItem(MKEY) || '[]'); } catch { return []; } };
const writeAll = (l: Message[]) => localStorage.setItem(MKEY, JSON.stringify(l.slice(-2000)));
const canUse = (room: string) => { const a = getAccount(); return !!a && (room === 'global' || room === stateRoom(a.state)); };
const isMod = () => { const r = getAccount()?.role; return r === 'mentor' || r === 'admin'; };
const visible = (m: Message) => { const a = getAccount(); return !m.hidden || m.userId === a?.id || isMod(); };
function change(m: Message) { const all = readAll(); const i = all.findIndex((x) => x.id === m.id); if (i < 0) all.push(m); else all[i] = m; writeAll(all); bc?.postMessage(m); localSubs.forEach((f) => f(m)); }
const localSubs = new Set<(m: Message) => void>();

const local: ChatBackend = {
  async history(room, before) {
    if (!canUse(room)) throw new Error(explain({ message: 'row-level security' }));
    return readAll().filter((m) => m.room === room && (!before || m.createdAt < before) && visible(m)).slice(-PAGE);
  },
  subscribe(room, onMessage, onLive, onGone) {
    const f = (m: Message) => { if (m.room !== room || !canUse(room)) return; if (visible(m)) onMessage(m); else onGone(m.id); };
    const onBc = (e: MessageEvent<Message>) => f(e.data);
    bc?.addEventListener('message', onBc);
    localSubs.add(f);
    setTimeout(() => onLive('live'), 0);
    return () => { bc?.removeEventListener('message', onBc); localSubs.delete(f); };
  },
  async send(room, body, replyTo) {
    const a = getAccount();
    if (!a || !canUse(room)) throw new Error(explain({ message: 'row-level security' }));
    const text = body.trim();
    if (!text) throw new Error(explain({ message: 'empty_message' }));
    if (text.length > MAX_LEN) throw new Error(explain({ message: 'too long' }));
    const mine = readAll().filter((m) => m.userId === a.id);
    const now = Date.now();
    if (mine.some((m) => now - m.createdAt < 3000) || mine.filter((m) => now - m.createdAt < 60000).length >= 15) throw new Error(explain({ message: 'slow_down' }));
    const m: Message = { id: `${now}-${Math.random().toString(36).slice(2, 7)}`, room, userId: a.id, body: text, replyTo, createdAt: now, deleted: false, hidden: false, author: { name: a.name, state: a.state, role: a.role } };
    change(m);
    return m;
  },
  async remove(id) {
    const m = readAll().find((x) => x.id === id);
    if (!m) return;
    if (m.userId !== getAccount()?.id && !isMod()) throw new Error(explain({ message: 'row-level security' }));
    change({ ...m, deleted: true, body: '' });
  },
  async report(id) {
    const a = getAccount();
    const m = readAll().find((x) => x.id === id);
    if (!a || !m || m.userId === a.id) return;
    const r: Record<string, string[]> = JSON.parse(localStorage.getItem(RKEY) || '{}');
    r[id] = [...new Set([...(r[id] ?? []), a.id])];
    localStorage.setItem(RKEY, JSON.stringify(r));
    if (r[id].length >= 3) change({ ...m, hidden: true });
  },
  async setHidden(msg, hidden) {
    const m = readAll().find((x) => x.id === msg.id);
    if (!m) return;
    if (!isMod()) throw new Error(explain({ message: 'row-level security' }));
    change({ ...m, hidden });
  },
};

export const chat: ChatBackend | null = backendMode === 'server' ? server : backendMode === 'local' ? local : null;

// ---------------------------------------------------------------------------------------
// Blocking is personal: a blocked student's messages are folded away on this device only.

const BKEY = 'ia-chat-blocked';
let blocked: Record<string, string> = (() => { try { return JSON.parse(localStorage.getItem(BKEY) || '{}'); } catch { return {}; } })();
const blockSubs = new Set<() => void>();
export const blocks = {
  toggle(userId: string, name: string) {
    const next = { ...blocked };
    if (next[userId]) delete next[userId]; else next[userId] = name;
    blocked = next;
    localStorage.setItem(BKEY, JSON.stringify(blocked));
    blockSubs.forEach((f) => f());
  },
};
export function useBlocked() {
  return useSyncExternalStore((l) => { blockSubs.add(l); return () => { blockSubs.delete(l); }; }, () => blocked);
}

// ---------------------------------------------------------------------------------------
// One room's messages, loaded and kept live.

export function useRoom(room: string | null, onNew?: (m: Message) => void) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [live, setLive] = useState<Live>('connecting');
  const newRef = useRef(onNew);
  newRef.current = onNew;

  useEffect(() => {
    if (!chat || !room) return;
    let alive = true;
    setMessages([]); setLoading(true); setError(''); setLive('connecting');
    const upsert = (m: Message) => {
      if (!alive) return;
      setMessages((list) => {
        const i = list.findIndex((x) => x.id === m.id);
        if (i >= 0) { const copy = list.slice(); copy[i] = { ...m, author: m.author ?? list[i].author }; return copy; }
        newRef.current?.(m);
        return [...list, m].sort((a, b) => a.createdAt - b.createdAt);
      });
    };
    // After a dropped connection (a phone put to sleep, a train tunnel), the newest page is read
    // again so messages sent in the gap are not missing.
    let connected = false;
    const resync = () => chat!.history(room).then((list) => list.forEach(upsert)).catch(() => {});
    const unsub = chat.subscribe(room, upsert, (l) => {
      if (!alive) return;
      setLive(l);
      if (l === 'live') { if (connected) resync(); connected = true; }
    }, (id) => { if (alive) setMessages((list) => list.filter((x) => x.id !== id)); });
    chat.history(room).then((list) => {
      if (!alive) return;
      // Messages that arrived live while history loaded are kept.
      setMessages((cur) => { const ids = new Set(list.map((m) => m.id)); return [...list, ...cur.filter((m) => !ids.has(m.id))].sort((a, b) => a.createdAt - b.createdAt); });
      setMore(list.length >= PAGE);
    }).catch((e) => alive && setError(e.message)).finally(() => alive && setLoading(false));
    return () => { alive = false; unsub(); };
  }, [room]);

  const loadOlder = async () => {
    if (!chat || !room || !messages.length) return;
    const older = await chat.history(room, messages[0].createdAt);
    setMessages((cur) => { const ids = new Set(cur.map((m) => m.id)); return [...older.filter((m) => !ids.has(m.id)), ...cur]; });
    setMore(older.length >= PAGE);
  };
  const add = (m: Message) => setMessages((cur) => (cur.some((x) => x.id === m.id) ? cur : [...cur, m]));

  return { messages, loading, more, error, live, loadOlder, add };
}
