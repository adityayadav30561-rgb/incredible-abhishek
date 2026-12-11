import { useState } from 'react';
import { actions, useStore } from '../lib/store';
import { STATES } from '../lib/format';

export function ProfileDialog({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const [name, setName] = useState(s.profile.name);
  const [state, setState] = useState(s.profile.state);
  return (
    <div className="modal-back" onClick={onClose}>
      <form
        className="card modal form"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          actions.setProfile({ name: name.trim(), state });
          onClose();
        }}
      >
        <div>
          <h2>Your profile</h2>
          <p>Your state decides which regional leaderboard you appear on.</p>
        </div>
        <label className="field">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoFocus placeholder="Your name" />
        </label>
        <label className="field">
          State or union territory
          <select value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">Choose one</option>
            {STATES.map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary">Save</button>
        </div>
      </form>
    </div>
  );
}
