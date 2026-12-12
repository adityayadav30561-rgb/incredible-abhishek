import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { Empty } from '../components/Empty';
import { Icon } from '../components/Icon';
import { useAccount, type Account } from '../lib/account';
import { backendMode, fmtDate, stateRoom } from '../lib/backend';
import { blocks, chat, MAX_LEN, useBlocked, useRoom, type Message } from '../lib/chat';
import { toast } from '../lib/toast';
import { ChatSkeleton } from '../components/Skeleton';
import { Rules } from './Account';

export function Chat() {
  const st = useAccount();
  return (
    <div className="page chat-page">
      <div className="page-head">
        <div>
          <h1>Chat</h1>
          <p>Talk to other CAPF AC aspirants. Global is open to everyone; your state room is only for students from your state.</p>
        </div>
      </div>
      {backendMode === 'local' && (
        <div className="notice"><Icon name="info" size={18} /><div><b>Local test mode.</b> Messages stay in this browser. Open a second tab, sign in as another student and the two can talk.</div></div>
      )}
      {st.kind === 'off' && <Gate title="Chat opens with accounts" text="Global and state rooms open when sign-in launches. Practice and tests work as they do now." />}
      {st.kind === 'loading' && <div className="card pad"><p className="dim">Checking your sign-in…</p></div>}
      {st.kind === 'signed-out' && <Gate title="Sign in to chat" text="Create a free account with your email, choose your state, and you are in." cta={<Link className="btn btn-primary" to="/account?next=/chat">Sign in or create an account</Link>} />}
      {st.kind === 'needs-profile' && <Gate title="Finish your account" text="Add your name and state to join the rooms." cta={<Link className="btn btn-primary" to="/account?next=/chat">Finish your account</Link>} />}
      {st.kind === 'ready' && <Rooms me={st.account} />}
    </div>
  );
}

function Gate({ title, text, cta }: { title: string; text: string; cta?: React.ReactNode }) {
  return <Empty card art="chat" title={title} action={cta}>{text}</Empty>;
}

const LAST = 'ia-chat-room';

function Rooms({ me }: { me: Account }) {
  const mine = stateRoom(me.state);
  const [room, setRoom] = useState(() => (localStorage.getItem(LAST) === 'state' ? mine : 'global'));
  const [rules, setRules] = useState(false);
  const other = room === 'global' ? mine : 'global';
  const unread = useUnread(other, me.id);
  const r = useRoom(room);

  // Moving to another state (in the account page) moves the state tab with it.
  useEffect(() => { if (room !== 'global' && room !== mine) setRoom(mine); }, [mine, room]);
  const pick = (to: string) => { setRoom(to); localStorage.setItem(LAST, to === 'global' ? 'global' : 'state'); unread.clear(); };

  return (
    <div className="chat card">
      <div className="chat-head">
        <div className="seg" role="tablist" aria-label="Rooms">
          <button role="tab" aria-selected={room === 'global'} className={room === 'global' ? 'on' : ''} onClick={() => pick('global')}>
            Global{room !== 'global' && unread.n > 0 && <b className="count">{unread.n > 99 ? '99+' : unread.n}</b>}
          </button>
          <button role="tab" aria-selected={room === mine} className={room === mine ? 'on' : ''} onClick={() => pick(mine)}>
            {me.state}{room === 'global' && unread.n > 0 && <b className="count">{unread.n > 99 ? '99+' : unread.n}</b>}
          </button>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <span className={`live-dot ${r.live}`}>{r.live === 'live' ? 'Live' : r.live === 'connecting' ? 'Connecting' : 'Reconnecting'}</span>
          <button className="btn btn-ghost btn-sm" onClick={() => setRules((v) => !v)} aria-expanded={rules}>Rules</button>
        </div>
      </div>
      {rules && <div className="chat-rules"><Rules /></div>}
      <Thread key={room} room={room} me={me} r={r} />
    </div>
  );
}

/** Messages that arrive in the room you are not looking at. */
function useUnread(room: string, myId: string) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!chat) return;
    setN(0);
    const seen = new Set<string>();
    return chat.subscribe(room, (m) => {
      if (m.userId === myId || m.deleted || seen.has(m.id)) return;
      seen.add(m.id);
      setN((x) => x + 1);
    }, () => {}, () => {});
  }, [room, myId]);
  return { n, clear: () => setN(0) };
}

const dayLabel = (ts: number) => {
  const d = new Date(ts), now = new Date();
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' });
};
const time = (ts: number) => new Date(ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

function Thread({ room, me, r }: { room: string; me: Account; r: ReturnType<typeof useRoom> }) {
  const list = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const prevHeight = useRef<number | null>(null);
  const [fresh, setFresh] = useState(0);
  const [reply, setReply] = useState<Message | null>(null);
  const blocked = useBlocked();
  const byId = useMemo(() => new Map(r.messages.map((m) => [m.id, m])), [r.messages]);
  const lastCount = useRef(0);

  // Stay at the bottom as messages arrive, unless the student has scrolled up to read.
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    if (prevHeight.current != null) { el.scrollTop += el.scrollHeight - prevHeight.current; prevHeight.current = null; }
    else if (atBottom.current) el.scrollTop = el.scrollHeight;
    else if (r.messages.length > lastCount.current) setFresh((f) => f + r.messages.length - lastCount.current);
    lastCount.current = r.messages.length;
  }, [r.messages]);

  const onScroll = () => {
    const el = list.current!;
    atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    if (atBottom.current) setFresh(0);
  };
  const toBottom = () => { const el = list.current!; el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); setFresh(0); };
  const older = async () => { prevHeight.current = list.current!.scrollHeight; await r.loadOlder().catch((e) => { prevHeight.current = null; toast(e.message); }); };

  const shown = r.messages;
  const isMod = me.role !== 'student';

  return (
    <>
      <div className="chat-list" ref={list} onScroll={onScroll} aria-live="polite" aria-label="Messages">
        {r.more && <div className="chat-older"><button className="btn btn-ghost btn-sm" onClick={older}>Load earlier messages</button></div>}
        {r.loading && <ChatSkeleton />}
        {r.error && <p className="chat-empty form-err">{r.error}</p>}
        {!r.loading && !r.error && !shown.length && (
          <div className="chat-empty"><Icon name="chat" size={26} /><b>No messages yet</b><span className="dim">{room === 'global' ? 'Say hello to everyone preparing for CAPF AC.' : `Be the first from ${me.state} to say hello.`}</span></div>
        )}
        {shown.map((m, i) => {
          const prev = shown[i - 1];
          const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
          const grouped = !newDay && prev && prev.userId === m.userId && !prev.deleted && m.createdAt - prev.createdAt < 5 * 60000 && !m.replyTo;
          return (
            <div key={m.id}>
              {newDay && <div className="chat-day"><span>{dayLabel(m.createdAt)}</span></div>}
              <Bubble m={m} me={me} grouped={!!grouped} global={room === 'global'} isMod={isMod}
                parent={m.replyTo ? byId.get(m.replyTo) : undefined}
                blockedName={blocked[m.userId]}
                onReply={() => setReply(m)} />
            </div>
          );
        })}
      </div>
      {fresh > 0 && <button className="chat-fresh btn btn-primary btn-sm" onClick={toBottom}>{fresh === 1 ? '1 new message' : `${fresh} new messages`} ↓</button>}
      <Composer room={room} me={me} reply={reply} clearReply={() => setReply(null)} onSent={(m) => { r.add(m); atBottom.current = true; }} />
    </>
  );
}

function initials(name = '?') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
}

function Bubble({ m, me, grouped, global, isMod, parent, blockedName, onReply }: {
  m: Message; me: Account; grouped: boolean; global: boolean; isMod: boolean; parent?: Message; blockedName?: string; onReply: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState(false);
  const mine = m.userId === me.id;
  const name = m.author?.name ?? 'Student';
  const role = m.author?.role;

  if (m.deleted) return <div className={`msg gone${grouped ? ' grouped' : ''}`}><span className="avatar ghost" /><p className="dim">Message deleted</p></div>;
  if (blockedName && !open) return <div className="msg gone"><span className="avatar ghost" /><p className="dim">Message from someone you blocked. <button className="link" onClick={() => setOpen(true)}>Show</button></p></div>;

  const remove = async () => {
    setMenu(false);
    if (!confirm(mine ? 'Delete your message for everyone?' : `Delete ${name}'s message for everyone?`)) return;
    try { await chat!.remove(m.id); } catch (e) { toast((e as Error).message); }
  };
  const hide = async (hidden: boolean) => {
    setMenu(false);
    try { await chat!.setHidden(m, hidden); toast(hidden ? 'Hidden from students' : 'Shown to everyone again'); } catch (e) { toast((e as Error).message); }
  };
  const report = async (reason: string) => {
    setMenu(false);
    try { await chat!.report(m.id, reason); toast('Reported. Thank you.'); } catch (e) { toast((e as Error).message); }
  };

  return (
    <div className={`msg${mine ? ' mine' : ''}${grouped ? ' grouped' : ''}${m.hidden ? ' held' : ''}`}>
      <span className={`avatar${role && role !== 'student' ? ' staff' : ''}`} aria-hidden>{grouped ? '' : initials(name)}</span>
      <div className="msg-main">
        {!grouped && (
          <div className="msg-head">
            <b>{mine ? 'You' : name}</b>
            {role && role !== 'student' && <span className="tag set">{role === 'admin' ? 'Admin' : 'Mentor'}</span>}
            {global && m.author?.state && <span className="tag">{m.author.state}</span>}
            <time dateTime={new Date(m.createdAt).toISOString()} title={fmtDate(m.createdAt)}>{time(m.createdAt)}</time>
          </div>
        )}
        {m.replyTo && (
          <div className="msg-quote">{parent ? (parent.deleted ? <i>Message deleted</i> : <><b>{parent.userId === me.id ? 'You' : parent.author?.name ?? 'Student'}</b> {parent.body.slice(0, 120)}</>) : <i>Earlier message</i>}</div>
        )}
        <p className="msg-body">{m.body}</p>
        {m.hidden && <p className="msg-note">{mine ? 'Hidden. Only you and moderators can see it.' : 'Hidden. Students cannot see it.'}</p>}
      </div>
      <div className={`msg-actions${menu ? ' open' : ''}`}>
        <button className="icon-btn" onClick={onReply} aria-label="Reply" title="Reply"><Icon name="reply" size={15} /></button>
        <button className="icon-btn" onClick={() => setMenu((v) => !v)} aria-label="More" aria-expanded={menu} title="More"><Icon name="more" size={15} /></button>
        {menu && (
          <div className="msg-menu" role="menu">
            {(mine || isMod) && <button role="menuitem" onClick={remove}>Delete for everyone</button>}
            {isMod && <button role="menuitem" onClick={() => hide(!m.hidden)}>{m.hidden ? 'Show to everyone again' : 'Hide from students'}</button>}
            {!mine && !isMod && <>
              <button role="menuitem" onClick={() => report('spam')}>Report as spam</button>
              <button role="menuitem" onClick={() => report('abuse')}>Report as abusive</button>
              <button role="menuitem" onClick={() => report('off-topic')}>Report as off-topic</button>
            </>}
            {!mine && <>
              <button role="menuitem" onClick={() => { setMenu(false); blocks.toggle(m.userId, name); toast(blockedName ? `${name} unblocked` : `${name} blocked on this device`); }}>{blockedName ? 'Unblock' : 'Block'} {name}</button>
            </>}
          </div>
        )}
      </div>
    </div>
  );
}

function Composer({ room, me, reply, clearReply, onSent }: { room: string; me: Account; reply: Message | null; clearReply: () => void; onSent: (m: Message) => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const banned = me.bannedUntil && me.bannedUntil > Date.now();
  const left = MAX_LEN - text.length;

  useEffect(() => { if (reply) area.current?.focus(); }, [reply]);
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body || busy || !chat) return;
    setBusy(true);
    try {
      const m = await chat.send(room, body, reply?.id);
      setText(''); clearReply(); onSent(m);
    } catch (x) { toast((x as Error).message); } finally { setBusy(false); area.current?.focus(); }
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); }
    if (e.key === 'Escape' && reply) clearReply();
  };

  if (banned) return <div className="composer banned">You can read the rooms, but posting is paused until {fmtDate(me.bannedUntil)}.</div>;

  return (
    <form className="composer" onSubmit={send}>
      {reply && (
        <div className="reply-bar">
          <span>Replying to <b>{reply.userId === me.id ? 'yourself' : reply.author?.name ?? 'Student'}</b>: {reply.body.slice(0, 80)}</span>
          <button type="button" className="icon-btn" onClick={clearReply} aria-label="Cancel reply"><Icon name="x" size={15} /></button>
        </div>
      )}
      <div className="composer-row">
        <textarea ref={area} rows={1} value={text} maxLength={MAX_LEN} onChange={(e) => setText(e.target.value)} onKeyDown={onKey}
          placeholder={room === 'global' ? 'Message everyone' : `Message ${me.state}`} aria-label="Message" />
        <button className="btn btn-primary" disabled={busy || !text.trim()} aria-label="Send">Send</button>
      </div>
      {left < 100 && <span className={`composer-left${left < 20 ? ' low' : ''}`}>{left} characters left</span>}
    </form>
  );
}
