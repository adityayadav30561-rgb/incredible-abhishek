import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Empty } from '../components/Empty';
import { Icon } from '../components/Icon';
import { account, nextStateChange, STATE_COOLDOWN_DAYS, useAccount, type Account as Acc } from '../lib/account';
import { backendMode, fmtDate } from '../lib/backend';
import { STATES } from '../lib/format';
import { useStore } from '../lib/store';
import { toast } from '../lib/toast';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Only paths inside the app, so a link cannot send someone elsewhere after sign-in. */
const safeNext = (n: string | null) => (n && /^\/[a-z0-9/_-]*$/i.test(n) ? n : null);

export function Account() {
  const st = useAccount();
  const [q] = useSearchParams();
  const next = safeNext(q.get('next'));
  const nav = useNavigate();

  useEffect(() => {
    if (st.kind === 'ready' && next) nav(next, { replace: true });
  }, [st.kind, next, nav]);

  return (
    <div className="page" style={{ maxWidth: 620 }}>
      <div className="page-head">
        <div>
          <h1>{st.kind === 'ready' ? 'Your account' : st.kind === 'needs-profile' ? 'Create your account' : 'Sign in'}</h1>
          <p>{st.kind === 'ready'
            ? 'Your name and state as other students see them in chat.'
            : 'One account for chat and, soon, the leaderboard. Sign in with your email; there is no password to remember.'}</p>
        </div>
      </div>
      {backendMode === 'local' && (
        <div className="notice"><Icon name="info" size={18} /><div><b>Local test mode.</b> No server is connected, so accounts and chat stay in this browser. Each tab can be a different student.</div></div>
      )}
      {st.kind === 'off' && (
        <Empty card art="dispatch" title="Accounts open soon" action={<Link className="btn btn-primary" to="/">Back to practice</Link>}>Practice works without one. Your progress on this device will carry over when you sign up.</Empty>
      )}
      {st.kind === 'loading' && <div className="card pad"><p className="dim">Checking your sign-in…</p></div>}
      {st.kind === 'signed-out' && <SignIn />}
      {st.kind === 'needs-profile' && <CreateProfile email={st.email} />}
      {st.kind === 'ready' && <Profile a={st.account} />}
    </div>
  );
}

function SignIn() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string>();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const v = email.trim().toLowerCase();
    if (!EMAIL.test(v)) { setErr('Enter a valid email address.'); return; }
    setBusy(true); setErr('');
    try {
      const r = await account.sendCode(v);
      setSent(v); setDevCode(r.devCode); setCode(''); setWait(60);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  const verify = async (e?: FormEvent, c = code) => {
    e?.preventDefault();
    if (!/^\d{6}$/.test(c)) { setErr('The code is six digits.'); return; }
    setBusy(true); setErr('');
    try { await account.verify(sent!, c); } catch (x) { setErr((x as Error).message); setBusy(false); }
  };
  // The sixth digit, typed or pasted, signs in without a further tap.
  const typeCode = (v: string) => {
    const c = v.replace(/\D/g, '').slice(0, 6);
    setCode(c);
    if (c.length === 6 && c !== code && !busy) verify(undefined, c);
  };

  if (!sent) {
    return (
      <form className="card pad auth" onSubmit={send} noValidate>
        <label className="field">Email
          <input type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoFocus />
        </label>
        {err && <p className="form-err" role="alert">{err}</p>}
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Sending…' : 'Send me a code'}</button>
        <p className="dim small">New here? The same step creates your account.</p>
      </form>
    );
  }
  return (
    <form className="card pad auth" onSubmit={verify} noValidate>
      <p>We sent a six-digit code to <b>{sent}</b>. It can take a minute; check spam too.</p>
      {devCode && <p className="chips"><span className="tag set">Test code {devCode}</span></p>}
      <label className="field">Code
        <input value={code} onChange={(e) => typeCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" placeholder="123456" autoFocus className="code-input" />
      </label>
      {err && <p className="form-err" role="alert">{err}</p>}
      <button className="btn btn-primary btn-lg" disabled={busy || code.length !== 6}>{busy ? 'Checking…' : 'Sign in'}</button>
      <div className="row wrap" style={{ gap: 8 }}>
        <button type="button" className="btn btn-ghost btn-sm" disabled={wait > 0 || busy} onClick={() => send()}>{wait > 0 ? `Send again in ${wait}s` : 'Send again'}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSent(null); setErr(''); }}>Use another email</button>
      </div>
    </form>
  );
}

function CreateProfile({ email }: { email: string }) {
  const local = useStore().profile;
  const [name, setName] = useState(local.name);
  const [state, setState] = useState(local.state);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) { setErr('Your name needs at least two letters.'); return; }
    if (!state) { setErr('Choose your state.'); return; }
    if (!ok) { setErr('Agree to the chat rules to continue.'); return; }
    setBusy(true); setErr('');
    try { await account.createProfile(name, state); toast('Account created'); } catch (x) { setErr((x as Error).message); setBusy(false); }
  };

  return (
    <form className="card pad auth" onSubmit={submit} noValidate>
      <p className="dim small">Signed in as {email}</p>
      <label className="field">Name
        <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="As other students will see it" autoFocus autoComplete="name" />
      </label>
      <label className="field">State
        <select value={state} onChange={(e) => setState(e.target.value)}>
          <option value="">Choose your state</option>
          {STATES.map((x) => <option key={x}>{x}</option>)}
        </select>
        <span className="hint">Your state decides your regional chat room. It can be changed once every {STATE_COOLDOWN_DAYS} days.</span>
      </label>
      <Rules />
      <label className="check">
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        <span>I will follow the chat rules. Breaking them can get me banned from chat.</span>
      </label>
      {err && <p className="form-err" role="alert">{err}</p>}
      <div className="row wrap" style={{ gap: 8 }}>
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Saving…' : 'Create account'}</button>
        <button type="button" className="btn btn-ghost" onClick={() => account.signOut()}>Cancel</button>
      </div>
    </form>
  );
}

export function Rules() {
  return (
    <div className="rules">
      <b>Chat rules</b>
      <ul>
        <li>Be respectful. No abuse, threats or hate.</li>
        <li>No selling, ads or links to paid material, and no sharing of course content.</li>
        <li>Keep phone numbers and addresses to yourself.</li>
        <li>Stay on preparation, the exam and the forces.</li>
      </ul>
    </div>
  );
}

function Profile({ a }: { a: Acc }) {
  const [name, setName] = useState(a.name);
  const [state, setState] = useState(a.state);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const locked = nextStateChange(a);
  const dirty = name.trim() !== a.name || state !== a.state;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) { setErr('Your name needs at least two letters.'); return; }
    if (state !== a.state && !confirm(`Move to the ${state} room? You can change your state again after ${STATE_COOLDOWN_DAYS} days.`)) return;
    setBusy(true); setErr('');
    try {
      await account.update({ ...(name.trim() !== a.name ? { name: name.trim() } : {}), ...(state !== a.state ? { state } : {}) });
      toast('Saved');
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };

  return (
    <>
      <form className="card pad auth" onSubmit={save} noValidate>
        <div className="chips">
          <span className="tag">{a.email}</span>
          {a.role !== 'student' && <span className="tag set">{a.role === 'admin' ? 'Admin' : 'Mentor'}</span>}
          {a.bannedUntil && a.bannedUntil > Date.now() && <span className="tag miss">Chat paused until {fmtDate(a.bannedUntil)}</span>}
        </div>
        <label className="field">Name
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">State
          <select value={state} onChange={(e) => setState(e.target.value)} disabled={!!locked}>
            {STATES.map((x) => <option key={x}>{x}</option>)}
          </select>
          <span className="hint">{locked ? `You can change your state from ${fmtDate(locked)}.` : `Changing it moves you to that state's room. After a change, it stays for ${STATE_COOLDOWN_DAYS} days.`}</span>
        </label>
        {err && <p className="form-err" role="alert">{err}</p>}
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn btn-primary" disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save'}</button>
          <Link className="btn btn-line" to="/chat"><Icon name="chat" size={17} />Open chat</Link>
        </div>
      </form>
      <div className="row" style={{ marginTop: 14, justifyContent: 'flex-end' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => account.signOut().then(() => toast('Signed out'))}><Icon name="logout" size={16} />Sign out</button>
      </div>
    </>
  );
}
