import { Link } from 'react-router';

export function NotFound() {
  return (
    <div className="page card empty">
      <h3>Page not found</h3>
      <p>That link does not lead anywhere.</p>
      <Link className="btn btn-primary" to="/">Go to the dashboard</Link>
    </div>
  );
}
