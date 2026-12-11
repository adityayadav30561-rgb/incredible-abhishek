import { Link } from 'react-router';

export function NotFound() {
  return (
    <div className="page">
      <div className="card empty topo lost">
        <span className="stencil" style={{ fontSize: 96, lineHeight: 1 }}>404</span>
        <h3>Off the map</h3>
        <p>That grid reference does not lead anywhere.</p>
        <Link className="btn btn-primary" to="/">Back to the command centre</Link>
      </div>
    </div>
  );
}
