import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { Shell } from './components/Shell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useStore } from './lib/store';
import { Dashboard } from './pages/Dashboard';
import { PageSkeleton } from './components/Skeleton';
import { NotFound } from './pages/NotFound';

// Pages other than the command centre load on first visit, and in the background once the app is idle.
const pages = {
  Account: () => import('./pages/Account').then((m) => ({ default: m.Account })),
  Analytics: () => import('./pages/Analytics').then((m) => ({ default: m.Analytics })),
  Chat: () => import('./pages/Chat').then((m) => ({ default: m.Chat })),
  Bank: () => import('./pages/Bank').then((m) => ({ default: m.Bank })),
  Subject: () => import('./pages/Subject').then((m) => ({ default: m.Subject })),
  YearPaper: () => import('./pages/YearPaper').then((m) => ({ default: m.YearPaper })),
  NcertBook: () => import('./pages/NcertBook').then((m) => ({ default: m.NcertBook })),
  TopicPyqs: () => import('./pages/TopicPyqs').then((m) => ({ default: m.TopicPyqs })),
  BankList: () => import('./pages/BankList').then((m) => ({ default: m.BankList })),
  Duels: () => import('./pages/Duels').then((m) => ({ default: m.Duels })),
  Leaderboard: () => import('./pages/Leaderboard').then((m) => ({ default: m.Leaderboard })),
  Player: () => import('./pages/Player').then((m) => ({ default: m.Player })),
  Ranks: () => import('./pages/Ranks').then((m) => ({ default: m.Ranks })),
  Revision: () => import('./pages/Revision').then((m) => ({ default: m.Revision })),
  Settings: () => import('./pages/Settings').then((m) => ({ default: m.Settings })),
  TestResult: () => import('./pages/TestResult').then((m) => ({ default: m.TestResult })),
  TestRun: () => import('./pages/TestRun').then((m) => ({ default: m.TestRun })),
  Tests: () => import('./pages/Tests').then((m) => ({ default: m.Tests })),
};
const Account = lazy(pages.Account);
const Analytics = lazy(pages.Analytics);
const Chat = lazy(pages.Chat);
const Bank = lazy(pages.Bank);
const Subject = lazy(pages.Subject);
const YearPaper = lazy(pages.YearPaper);
const NcertBook = lazy(pages.NcertBook);
const TopicPyqs = lazy(pages.TopicPyqs);
const BankList = lazy(pages.BankList);
const Duels = lazy(pages.Duels);
const Leaderboard = lazy(pages.Leaderboard);
const Player = lazy(pages.Player);
const Ranks = lazy(pages.Ranks);
const Revision = lazy(pages.Revision);
const Settings = lazy(pages.Settings);
const TestResult = lazy(pages.TestResult);
const TestRun = lazy(pages.TestRun);
const Tests = lazy(pages.Tests);

function Preload() {
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1500));
    const id = idle(() => { for (const load of Object.values(pages)) load().catch(() => {}); });
    return () => (window.cancelIdleCallback ?? window.clearTimeout)(id);
  }, []);
  return null;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Theme() {
  const theme = useStore().profile.theme;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#070d1f' : '#0b1530');
  }, [theme]);
  return null;
}

// Inside the main site (during development) the app uses hash URLs, /practice/#/tests, so a
// reload works on any static host. On its own subdomain it uses normal paths.
const embedded = import.meta.env.BASE_URL !== '/';
const Router = embedded ? HashRouter : BrowserRouter;

export function App() {
  return (
    <Router>
      <ScrollTop />
      <Theme />
      <Preload />
      <Routes>
        <Route path="/tests/run/:id" element={<ErrorBoundary><Suspense fallback={<PageSkeleton />}><TestRun /></Suspense></ErrorBoundary>} />
        <Route element={<Shell />}>
          <Route index element={<Dashboard />} />
          <Route path="bank" element={<Bank />} />
          <Route path="bank/s/:id" element={<Subject />} />
          <Route path="bank/s/:id/pyqs" element={<TopicPyqs />} />
          <Route path="bank/y/:year" element={<YearPaper />} />
          <Route path="bank/ncert/:book" element={<NcertBook />} />
          <Route path="bank/list" element={<BankList />} />
          <Route path="bookmarks" element={<BankList bookmarks />} />
          <Route path="play" element={<Player />} />
          {/* The daily challenge is off for now; old links land on the home page. */}
          <Route path="daily" element={<Navigate to="/" replace />} />
          <Route path="revision" element={<Revision />} />
          <Route path="tests" element={<Tests />} />
          <Route path="tests/result/:id" element={<TestResult />} />
          {/* Paper 2 writing is off for now; old links land on the home page. */}
          <Route path="writing/*" element={<Navigate to="/" replace />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="ranks" element={<Ranks />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="duels" element={<Duels />} />
          <Route path="chat" element={<Chat />} />
          <Route path="account" element={<Account />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  );
}
