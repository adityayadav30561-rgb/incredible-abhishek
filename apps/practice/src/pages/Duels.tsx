import { Link } from 'react-router';

export function Duels() {
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Duels</h1>
          <p>Head to head against another aspirant, on the same questions at the same time.</p>
        </div>
      </div>
      <div className="notice"><b>Duels open when accounts launch.</b> They need a second player online, so they arrive with sign-in.</div>
      <div className="duel-steps">
        <div className="card"><b>1</b><h3>Challenge</h3><p>Pick a subject and send a code to a friend, or get matched with someone near your rank.</p></div>
        <div className="card"><b>2</b><h3>Ten questions</h3><p>Both of you get the same ten questions, with a short timer on each. Speed breaks ties.</p></div>
        <div className="card"><b>3</b><h3>Result</h3><p>The winner takes XP. Every duel question counts as attempted in your practice too.</p></div>
      </div>
      <div className="section row">
        <Link className="btn btn-primary" to="/tests#sectional">Take a sectional test meanwhile</Link>
      </div>
    </div>
  );
}
