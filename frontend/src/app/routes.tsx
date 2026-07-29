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
import { RequireAuth } from "./RequireAuth";

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path={ROUTES.LEADERBOARD} element={<LeaderboardPage />} />
        <Route path={ROUTES.LIVE} element={<LivePage />} />
        <Route path={ROUTES.ROAST} element={<RoastPage />} />
        {/* Authenticated-only: all three need a valid token for the
            WebSocket handshake (backend ServeWS rejects otherwise) or for
            the /api/me fetch, so guard them at the route. */}
        <Route path={ROUTES.MATCHMAKING} element={<RequireAuth><MatchmakingPage /></RequireAuth>} />
        <Route path={ROUTES.BATTLE} element={<RequireAuth><BattlePage /></RequireAuth>} />
        <Route path="/dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
        <Route path={ROUTES.NOT_FOUND} element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
