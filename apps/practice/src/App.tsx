import { useEffect } from 'react';
import { BrowserRouter, HashRouter, Route, Routes, useLocation } from 'react-router';
import { Shell } from './components/Shell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useStore } from './lib/store';
import { Account } from './pages/Account';
import { Analytics } from './pages/Analytics';
import { Chat } from './pages/Chat';
import { Bank } from './pages/Bank';
import { Subject } from './pages/Subject';
import { YearPaper } from './pages/YearPaper';
import { TopicPyqs } from './pages/TopicPyqs';
import { BankList } from './pages/BankList';
import { Daily } from './pages/Daily';
import { Dashboard } from './pages/Dashboard';
import { Duels } from './pages/Duels';
import { Leaderboard } from './pages/Leaderboard';
import { NotFound } from './pages/NotFound';
import { Player } from './pages/Player';
import { Ranks } from './pages/Ranks';
import { Revision } from './pages/Revision';
import { Settings } from './pages/Settings';
import { TestResult } from './pages/TestResult';
import { TestRun } from './pages/TestRun';
import { Tests } from './pages/Tests';
import { Writer } from './pages/Writer';
import { Writing } from './pages/Writing';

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
      <Routes>
        <Route path="/tests/run/:id" element={<ErrorBoundary><TestRun /></ErrorBoundary>} />
        <Route element={<Shell />}>
          <Route index element={<Dashboard />} />
          <Route path="bank" element={<Bank />} />
          <Route path="bank/s/:id" element={<Subject />} />
          <Route path="bank/s/:id/pyqs" element={<TopicPyqs />} />
          <Route path="bank/y/:year" element={<YearPaper />} />
          <Route path="bank/list" element={<BankList />} />
          <Route path="bookmarks" element={<BankList bookmarks />} />
          <Route path="play" element={<Player />} />
          <Route path="daily" element={<Daily />} />
          <Route path="revision" element={<Revision />} />
          <Route path="tests" element={<Tests />} />
          <Route path="tests/result/:id" element={<TestResult />} />
          <Route path="writing" element={<Writing />} />
          <Route path="writing/:id" element={<Writer />} />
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
