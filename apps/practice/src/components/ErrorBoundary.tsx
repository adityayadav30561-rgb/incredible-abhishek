import { Component, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Spot } from './Empty';
import { actions, today } from '../lib/store';

/**
 * If a page fails, show a way out instead of a blank screen. Progress is untouched, and the
 * student can save a backup before trying again.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('Page failed:', error);
  }

  backup = () => {
    const blob = new Blob([actions.exportData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `capf-practice-backup-${today()}.json`;
    a.click();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page" style={{ maxWidth: 640 }}>
        <div className="card pad empty empty-spot">
          <Spot art="alert" />
          <b className="empty-title">This page could not open</b>
          <p>Your progress is safe. Try again, or save a backup first if you want to be sure.</p>
          <div className="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={() => location.reload()}>Try again</button>
            <Link className="btn btn-line" to="/" onClick={() => this.setState({ error: null })}>Command centre</Link>
            <button className="btn btn-ghost" onClick={this.backup}>Download a backup</button>
          </div>
          <p className="dim small" style={{ marginTop: 12 }}>If it keeps happening, tell us on Telegram at <a className="link" href="https://t.me/AceDefenceHelp" target="_blank" rel="noreferrer">@AceDefenceHelp</a>: {this.state.error.message.slice(0, 120)}</p>
        </div>
      </div>
    );
  }
}
