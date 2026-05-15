import { Circle, Swords, LogOut, User } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router";
import { useState, useEffect } from "react";
import { ROUTES } from "../../app/config";
import { getArenaStats, logout } from "../../services/api";
import { getStoredAccessToken, clearStoredAccessToken } from "../../store";

const NAV_LINKS = [
  { label: "Home", to: ROUTES.HOME },
  { label: "Live", to: ROUTES.LIVE },
  { label: "Leaderboard", to: ROUTES.LEADERBOARD },
  { label: "Battle", to: ROUTES.MATCHMAKING },
];

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const [spectators, setSpectators] = useState<number>(0);
  const isLoggedIn = Boolean(getStoredAccessToken());

  useEffect(() => {
    getArenaStats()
      .then(stats => setSpectators(stats.total_spectators))
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Ignore errors on logout
    }
    clearStoredAccessToken();
    navigate(ROUTES.HOME);
    // Force a reload to clear all react state
    window.location.reload();
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <Link to={ROUTES.HOME} className="flex items-center gap-2 group">
          <div className="text-2xl font-bold tracking-wider bg-gradient-to-r from-red-500 via-orange-500 to-red-500 bg-clip-text text-transparent">
            ROAST ARENA
          </div>
        </Link>

        {/* Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((link) => {
            const isActive = location.pathname === link.to;
            const isBattle = link.to === ROUTES.MATCHMAKING;
            if (isBattle) {
              if (isLoggedIn) {
                return (
                  <button
                    key="logout"
                    onClick={handleLogout}
                    className="flex items-center gap-1.5 ml-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-red-500/20 text-white/70 hover:text-red-400 text-sm font-medium transition-colors border border-transparent hover:border-red-500/30"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Logout
                  </button>
                );
              }
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className="flex items-center gap-1.5 ml-2 px-4 py-2 rounded-xl bg-gradient-to-r from-red-500 via-orange-500 to-red-500 text-white text-sm font-bold shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 transition-shadow"
                >
                  <Swords className="w-3.5 h-3.5" />
                  {link.label}
                </Link>
              );
            }
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? "text-white bg-white/10"
                    : "text-white/50 hover:text-white/80 hover:bg-white/5"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Corner Area */}
        <div className="flex items-center gap-4">
          {/* Live Status */}
          <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md border border-red-500/30 rounded-full px-4 py-2">
            <Circle className="w-2 h-2 fill-red-500 text-red-500 animate-pulse" />
            <span className="text-sm text-red-500 font-medium">LIVE</span>
            <div className="w-px h-4 bg-red-500/30 mx-2" />
            <span className="text-sm text-white/80">{spectators.toLocaleString()} watching</span>
          </div>

          {/* Profile Icon added here */}
          {isLoggedIn && (
            <Link 
              to="/dashboard" 
              className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 border border-blue-400/30 shadow-lg transition-transform hover:scale-105 active:scale-95"
              title="Profile"
            >
              <User strokeWidth={2.5} className="w-5 h-5 text-white" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}