import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '../components/Icon';
import { useAccount } from '../lib/account';
import { STATES } from '../lib/format';
import { fmt } from '../lib/ranks';
import { actions, DEFAULT_EXAM_DATE, today, useStore } from '../lib/store';
import { toast } from '../lib/toast';
import { useInstall } from '../lib/install';

export function Settings() {
  const s = useStore();
  const p = s.profile;
  const app = useInstall();
  const acc = useAccount();
  const file = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState('');
  const size = new Blob([JSON.stringify(s)]).size;

  const download = () => {
    const blob = new Blob([actions.exportData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `capf-practice-backup-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Backup downloaded');
  };
  const restore = async (f: File | undefined) => {
    if (!f) return;
    const text = await f.text();
    if (!confirm('Replace the progress on this device with the backup?')) return;
    toast(actions.importData(text) ? 'Progress restored' : 'That file is not a practice backup');
    if (file.current) file.current.value = '';
  };

  return (
    <div className="page" style={{ maxWidth: 820 }}>
      <div className="page-head"><div><h1>Settings</h1><p>Your details, your exam date and your saved progress.</p></div></div>

      <section className="card pad settings-sec">
        <h2 className="h3">Profile</h2>
        {acc.kind === 'ready' ? (
          <div className="row wrap" style={{ gap: 12, justifyContent: 'space-between' }}>
            <p><b>{acc.account.name}</b> <span className="dim">· {acc.account.state}</span></p>
            <Link className="btn btn-line btn-sm" to="/account"><Icon name="user" size={15} />Edit in your account</Link>
          </div>
        ) : (
        <div className="form-row">
          <label className="field">Name
            <input value={p.name} maxLength={40} placeholder="As you want it on the leaderboard" onChange={(e) => actions.setProfile({ name: e.target.value })} />
          </label>
          <label className="field">State
            <select value={p.state} onChange={(e) => actions.setProfile({ state: e.target.value })}>
              <option value="">Choose your state</option>
              {STATES.map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
        </div>
        )}
        {acc.kind === 'signed-out' && <p className="dim small" style={{ marginTop: 10 }}><Link to="/account" className="link">Create an account</Link> to join the global and state chat rooms.</p>}
      </section>

      <section className="card pad settings-sec">
        <h2 className="h3">Target</h2>
        <div className="form-row">
          <label className="field">Exam date
            <input type="date" value={p.examDate} onChange={(e) => actions.setProfile({ examDate: e.target.value || DEFAULT_EXAM_DATE })} />
          </label>
          <label className="field">Questions a day
            <select value={p.target} onChange={(e) => actions.setProfile({ target: Number(e.target.value) })}>
              {[10, 20, 30, 50, 75, 100, 150].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        </div>
        <p className="dim" style={{ fontSize: 13.5, marginTop: 10 }}>The countdown on the command centre counts to this date. Change it when UPSC publishes the calendar.</p>
      </section>

      <section className="card pad settings-sec">
        <h2 className="h3">Appearance</h2>
        <div className="seg">
          <button className={p.theme === 'light' ? 'on' : ''} onClick={() => actions.setProfile({ theme: 'light' })}><Icon name="sun" size={15} /> Day</button>
          <button className={p.theme === 'dark' ? 'on' : ''} onClick={() => actions.setProfile({ theme: 'dark' })}><Icon name="moon" size={15} /> Night</button>
        </div>
      </section>

      {app.kind !== 'installed' && (
        <section className="card pad settings-sec">
          <h2 className="h3">Install the app</h2>
          {app.kind === 'ios' ? (
            <ol className="install-steps">
              <li>Tap <Icon name="share" size={16} /> <b>Share</b> in Safari's toolbar.</li>
              <li>Choose <b>Add to Home Screen</b>.</li>
              <li>Open CAPF Practice from your home screen. It runs full screen, and what you have opened keeps working offline.</li>
            </ol>
          ) : (
            <>
              <p className="dim" style={{ fontSize: 14, marginBottom: 14 }}>Put CAPF Practice on your home screen or desktop. It opens full screen like any app, and what you have opened keeps working offline.</p>
              {app.kind === 'prompt'
                ? <button className="btn btn-primary" onClick={() => app.install().then((ok) => ok && toast('Installed. Find it on your home screen.'))}><Icon name="download" size={17} />Install</button>
                : <p className="dim" style={{ fontSize: 13.5 }}>Your browser has not offered it yet. In Chrome or Edge, use the install icon in the address bar or <b>Add to Home screen</b> in the menu.</p>}
            </>
          )}
        </section>
      )}

      <section className="card pad settings-sec">
        <h2 className="h3">Your progress</h2>
        <p className="dim" style={{ fontSize: 14, marginBottom: 14 }}>
          Progress is saved in this browser ({fmt(Object.keys(s.attempts).length)} questions, {Object.keys(s.tests).length} tests, {Math.ceil(size / 1024)} KB).
          Clearing browser data erases it, so keep a backup, or use one to move to another phone or computer.
        </p>
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn btn-primary" onClick={download}><Icon name="download" size={17} />Download a backup</button>
          <button className="btn btn-line" onClick={() => file.current?.click()}><Icon name="upload" size={17} />Restore from a backup</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => restore(e.target.files?.[0])} />
        </div>
      </section>

      <section className="card pad settings-sec danger">
        <h2 className="h3">Start over</h2>
        <p className="dim" style={{ fontSize: 14, marginBottom: 12 }}>Erases every answer, test, note, draft and all XP on this device. This cannot be undone.</p>
        <div className="row wrap" style={{ gap: 8 }}>
          <input className="select-sm" style={{ width: 200 }} placeholder="Type RESET to confirm" value={confirmReset} onChange={(e) => setConfirmReset(e.target.value)} aria-label="Type RESET to confirm" />
          <button className="btn btn-line" style={{ color: 'var(--red)' }} disabled={confirmReset !== 'RESET'} onClick={() => { actions.reset(); setConfirmReset(''); toast('Progress erased'); }}>Erase everything</button>
        </div>
      </section>
    </div>
  );
}
