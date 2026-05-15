import { BrowserRouter, Routes, Route } from "react-router";
import { ROUTES } from "./config";
import HomePage from "../pages/Home/HomePage";
import LeaderboardPage from "../pages/Leaderboard/LeaderboardPage";
import LivePage from "../pages/Live/LivePage";
import RoastPage from "../pages/Roast/RoastPage";
import MatchmakingPage from "../pages/Matchmaking/MatchmakingPage";
import BattlePage from "../pages/Battle/BattlePage";
import NotFound from "../pages/NotFound";
import DashboardPage from '../pages/Dashboard/DashboardPage';

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path={ROUTES.LEADERBOARD} element={<LeaderboardPage />} />
        <Route path={ROUTES.LIVE} element={<LivePage />} />
        <Route path={ROUTES.ROAST} element={<RoastPage />} />
        <Route path={ROUTES.MATCHMAKING} element={<MatchmakingPage />} />
        <Route path={ROUTES.BATTLE} element={<BattlePage />} />
        <Route path={ROUTES.NOT_FOUND} element={<NotFound />} />
        <Route path="/dashboard" element={<DashboardPage />} />
      </Routes>
    </BrowserRouter>
  );
}
