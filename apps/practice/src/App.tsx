import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router';
import { Shell } from './components/Shell';
import { Dashboard } from './pages/Dashboard';
import { Practice } from './pages/Practice';
import { SetView } from './pages/SetView';
import { Player } from './pages/Player';
import { Tests } from './pages/Tests';
import { TestRun } from './pages/TestRun';
import { TestResult } from './pages/TestResult';
import { Bookmarks } from './pages/SetView';
import { Ranks } from './pages/Ranks';
import { Leaderboard } from './pages/Leaderboard';
import { Duels } from './pages/Duels';
import { NotFound } from './pages/NotFound';

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollTop />
      <Routes>
        <Route path="/tests/run/:id" element={<TestRun />} />
        <Route element={<Shell />}>
          <Route index element={<Dashboard />} />
          <Route path="practice" element={<Practice />} />
          <Route path="practice/set" element={<SetView />} />
          <Route path="practice/play" element={<Player />} />
          <Route path="tests" element={<Tests />} />
          <Route path="tests/result/:id" element={<TestResult />} />
          <Route path="bookmarks" element={<Bookmarks />} />
          <Route path="ranks" element={<Ranks />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="duels" element={<Duels />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
