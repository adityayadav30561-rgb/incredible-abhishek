import { NavLink, Outlet } from 'react-router';
import logo from '../assets/logo.png';
import { useStore } from '../lib/store';
import { fmt, rankProgress } from '../lib/ranks';
import { Icon, type IconName } from './Icon';
import { Insignia } from './Insignia';

// Inside the main site (during development) the way back is '/'; on its own subdomain, the full address.
export const LANDING = import.meta.env.BASE_URL === '/' ? 'https://incredibleabhishek.com' : '/';

const nav: { to: string; label: string; icon: IconName; later?: boolean; tab?: string }[] = [
  { to: '/', label: 'Dashboard', icon: 'home', tab: 'Home' },
  { to: '/practice', label: 'Practice', icon: 'book', tab: 'Practice' },
  { to: '/tests', label: 'Tests', icon: 'clock', tab: 'Tests' },
  { to: '/bookmarks', label: 'Bookmarks', icon: 'bookmark', tab: 'Saved' },
  { to: '/ranks', label: 'Ranks', icon: 'shield', tab: 'Rank' },
  { to: '/leaderboard', label: 'Leaderboard', icon: 'trophy', later: true },
  { to: '/duels', label: 'Duels', icon: 'swords', later: true },
];

function Brand() {
  return (
    <a className="brand" href={LANDING}>
      <img src={logo} alt="" width={36} height={32} />
      <span>
        <b>Incredible Abhishek</b>
        <small>Practice</small>
      </span>
    </a>
  );
}

export function Shell() {
  const s = useStore();
  const { cur, next, pct } = rankProgress(s.xp);
  return (
    <div className="shell">
      <aside className="side">
        <Brand />
        <nav>
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'}>
              <Icon name={n.icon} />
              {n.label}
              {n.later && <span className="later">Soon</span>}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/ranks" className="side-rank">
          <Insignia rank={cur.id} size={30} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{cur.name}</b>
            <span className="num">{fmt(s.xp)} XP{next ? ` · ${fmt(next.xp - s.xp)} to ${next.abbr}` : ''}</span>
            <div className="bar yellow"><i style={{ width: `${pct * 100}%` }} /></div>
          </div>
        </NavLink>
        <div className="side-foot">
          <a href={LANDING}>← Back to the main site</a>
        </div>
      </aside>

      <header className="topbar">
        <Brand />
        <NavLink to="/ranks" className="xp">
          <span className="num">{fmt(s.xp)} XP</span>
          <Insignia rank={cur.id} size={18} />
        </NavLink>
      </header>

      <main className="main">
        <Outlet />
      </main>

      <nav className="tabbar">
        {nav.filter((n) => n.tab).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'}>
            <Icon name={n.icon} size={22} />
            {n.tab}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
