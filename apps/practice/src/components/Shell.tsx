import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import logo from '../assets/logo.png';
import { useStore, dueReviews, actions } from '../lib/store';
import { ignoreShortcut } from '../lib/keys';
import { useAccount } from '../lib/account';
import { fmt, rankProgress } from '../lib/ranks';
import { useToast } from '../lib/toast';
import { Icon, type IconName } from './Icon';
import { Insignia } from './Insignia';
import { Search } from './Search';
import { PageSkeleton } from './Skeleton';
import { ErrorBoundary } from './ErrorBoundary';

// Inside the main site (during development) the way back is '/'; on its own subdomain, the full address.
export const LANDING = import.meta.env.BASE_URL === '/' ? 'https://incredibleabhishek.com' : '/';

type Item = { to: string; label: string; icon: IconName; soon?: boolean; count?: number };

export function Shell() {
  const s = useStore();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const t = useToast();
  const { cur, next, pct } = rankProgress(s.xp);
  const due = dueReviews(s).length;
  const dark = s.profile.theme === 'dark';
  const acc = useAccount();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching(true); }
      if (e.key === '/' && !ignoreShortcut(e)) { e.preventDefault(); setSearching(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const groups: { label: string; items: Item[] }[] = [
    { label: 'Practice', items: [
      { to: '/bank', label: 'Question bank', icon: 'bank' },
      { to: '/daily', label: 'Daily challenge', icon: 'calendar' },
      { to: '/revision', label: 'Revision', icon: 'repeat', count: due },
      { to: '/bookmarks', label: 'Bookmarks & notes', icon: 'bookmark' },
    ] },
    { label: 'Tests', items: [
      { to: '/tests', label: 'Test centre', icon: 'clock' },
      { to: '/writing', label: 'Paper 2 writing', icon: 'pen' },
    ] },
    { label: 'Progress', items: [
      { to: '/analytics', label: 'Analytics', icon: 'chart' },
      { to: '/ranks', label: 'Ranks & medals', icon: 'medal' },
    ] },
    { label: 'Community', items: [
      { to: '/chat', label: 'Chat', icon: 'chat' },
      { to: '/leaderboard', label: 'Leaderboard', icon: 'trophy', soon: true },
      { to: '/duels', label: 'Duels', icon: 'swords' },
    ] },
  ];

  return (
    <>
      <aside className={`side topo${open ? ' open' : ''}`} aria-label="Main menu">
        <div className="side-in">
          <a className="brand" href={LANDING}>
            <img src={logo} alt="" width={38} height={34} />
            <span><b>Incredible<br />Abhishek</b><small>Practice · CAPF AC</small></span>
          </a>
          <div className="nav-group" style={{ marginTop: 4 }}>
            <NavLink to="/" end><Icon name="home" />Command centre</NavLink>
            <a href="#search" onClick={(e) => { e.preventDefault(); setSearching(true); }}><Icon name="search" />Search<span className="soon">Ctrl K</span></a>
          </div>
          {groups.map((g) => (
            <div key={g.label} className="nav-group">
              <span>{g.label}</span>
              {g.items.map((n) => (
                <NavLink key={n.to} to={n.to}>
                  <Icon name={n.icon} />
                  {n.label}
                  {n.count ? <b className="count">{n.count}</b> : null}
                  {n.soon && <span className="soon">Soon</span>}
                </NavLink>
              ))}
            </div>
          ))}
          <div style={{ height: 18 }} />
          <NavLink to="/ranks" className="side-rank">
            <Insignia rank={cur.id} size={30} />
            <div style={{ minWidth: 0 }}>
              <b>{cur.name}</b>
              <span className="num">{fmt(s.xp)} XP{next ? ` · ${fmt(next.xp - s.xp)} to ${next.abbr}` : ''}</span>
              <div className="bar" style={{ background: 'rgba(255,255,255,.14)' }}><i style={{ width: `${pct * 100}%` }} /></div>
            </div>
          </NavLink>
          <div className="side-foot">
            <a href={LANDING}>← Main site</a>
            <span className="row" style={{ gap: 14 }}>
              <button onClick={() => actions.setProfile({ theme: dark ? 'light' : 'dark' })} aria-label={dark ? 'Light theme' : 'Dark theme'}><Icon name={dark ? 'sun' : 'moon'} size={16} /></button>
              {acc.kind !== 'off' && <NavLink to="/account" aria-label={acc.kind === 'ready' ? `Account: ${acc.account.name}` : 'Sign in'} title={acc.kind === 'ready' ? acc.account.name : 'Sign in'}><Icon name="user" size={16} /></NavLink>}
              <NavLink to="/settings" aria-label="Settings"><Icon name="gear" size={16} /></NavLink>
            </span>
          </div>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <header className="topbar">
        <a className="brand" href={LANDING}>
          <img src={logo} alt="" width={30} height={27} />
          <span><b>Incredible Abhishek</b></span>
        </a>
        <div className="tb-right">
          <button className="tb-btn" onClick={() => setSearching(true)} aria-label="Search"><Icon name="search" /></button>
          <NavLink to="/ranks" className="tb-btn" aria-label={`${cur.name}, ${fmt(s.xp)} XP`}><Insignia rank={cur.id} size={14} /></NavLink>
          <button className="tb-btn" onClick={() => setOpen(true)} aria-label="Menu"><Icon name="menu" /></button>
        </div>
      </header>

      <main className="main">
        <ErrorBoundary key={pathname}><Suspense fallback={<PageSkeleton />}><Outlet /></Suspense></ErrorBoundary>
      </main>

      <nav className="tabbar">
        <NavLink to="/" end><Icon name="home" size={22} />Home</NavLink>
        <NavLink to="/bank"><Icon name="bank" size={22} />Bank</NavLink>
        <NavLink to="/tests"><Icon name="clock" size={22} />Tests</NavLink>
        <NavLink to="/revision"><Icon name="repeat" size={22} />Revise{due > 0 && <span className="dot" />}</NavLink>
        <NavLink to="/analytics"><Icon name="chart" size={22} />Stats</NavLink>
      </nav>

      {searching && <Search onClose={() => setSearching(false)} />}
      {t && <div className="toast" role="status">{t.text}{t.xp ? <b>+{t.xp} XP</b> : null}</div>}
    </>
  );
}
