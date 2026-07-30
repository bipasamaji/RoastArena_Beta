import { Swords, LogOut, User } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router";
import { useState, useEffect } from "react";
import { ROUTES } from "../../app/config";
import { getArenaStats, logout } from "../../services/api";
import { getStoredAccessToken, clearStoredAccessToken, AUTH_CHANGED_EVENT } from "../../store";
import { RoastLogo } from "../RoastLogo/RoastLogo";
import { RA_COLORS, RA_FONTS } from "../../app/theme";

const NAV_LINKS = [
  { label: "Home", to: ROUTES.HOME },
  { label: "Live", to: ROUTES.LIVE },
  { label: "Leaderboard", to: ROUTES.LEADERBOARD },
];

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const [spectators, setSpectators] = useState<number>(0);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => Boolean(getStoredAccessToken()));

  useEffect(() => {
    getArenaStats()
      .then((stats) => setSpectators(stats.total_spectators))
      .catch(() => {});
  }, []);

  // Re-check on explicit token changes (e.g. persistAccessToken firing after
  // the OAuth redirect lands, well after this component's first render) and
  // on the native storage event (keeps other tabs in sync too).
  useEffect(() => {
    const sync = () => setIsLoggedIn(Boolean(getStoredAccessToken()));
    window.addEventListener(AUTH_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      // Ignore errors on logout
    }
    clearStoredAccessToken();
    navigate(ROUTES.HOME);
    window.location.reload();
  };

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50"
      style={{ fontFamily: RA_FONTS.body }}
    >
      <div
        className="max-w-[1440px] mx-auto flex items-center justify-between gap-5 flex-wrap"
        style={{ padding: "16px 40px" }}
      >
        <Link to={ROUTES.HOME}>
          <RoastLogo size={44} wordmarkSize={19} />
        </Link>

        <nav className="hidden md:flex items-center gap-2">
          {NAV_LINKS.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                style={{
                  padding: "9px 18px",
                  borderRadius: 999,
                  border: `3px solid ${
                    isActive ? RA_COLORS.cream : "oklch(0.97 0.015 90 / 0.35)"
                  }`,
                  background: isActive ? RA_COLORS.cream : "transparent",
                  color: isActive ? RA_COLORS.bg : "oklch(0.85 0.02 90)",
                  fontWeight: 700,
                  fontSize: 14,
                }}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3.5">
          <div
            className="hidden sm:flex items-center gap-1.5"
            style={{
              padding: "8px 14px",
              borderRadius: 999,
              border: `3px solid oklch(0.97 0.015 90 / 0.35)`,
              background: RA_COLORS.bgCardAlt,
              fontSize: 12.5,
              fontWeight: 700,
              color: RA_COLORS.cream,
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: RA_COLORS.pink,
                display: "inline-block",
              }}
              className="animate-pulse"
            />
            LIVE · {spectators.toLocaleString()} watching
          </div>

          {isLoggedIn ? (
            <>
              <Link
                to={ROUTES.MATCHMAKING}
                className="flex items-center gap-1.5"
                style={{
                  padding: "11px 20px",
                  borderRadius: 12,
                  border: `3px solid ${RA_COLORS.cream}`,
                  fontFamily: RA_FONTS.body,
                  fontWeight: 700,
                  fontSize: 14.5,
                  color: RA_COLORS.bg,
                  background: RA_COLORS.lime,
                  boxShadow: `4px 4px 0 ${RA_COLORS.pink}`,
                }}
              >
                <Swords size={15} /> Battle
              </Link>
              <Link
                to="/dashboard"
                title="Profile"
                className="flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  border: `2.5px solid ${RA_COLORS.cream}`,
                  background: RA_COLORS.purple,
                }}
              >
                <User strokeWidth={2.5} size={18} color={RA_COLORS.cream} />
              </Link>
              <button
                onClick={handleLogout}
                title="Log out"
                className="flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  border: `2.5px solid oklch(0.97 0.015 90 / 0.3)`,
                  background: "transparent",
                  color: "oklch(0.78 0.02 90)",
                  cursor: "pointer",
                }}
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            // Logged out — route through home with ?auth=1 so the login modal
            // opens, instead of dropping an unauthenticated user straight into
            // the matchmaking queue (RequireAuth would bounce them anyway,
            // this just avoids the pointless round trip).
            <Link
              to={`${ROUTES.HOME}?auth=1`}
              className="flex items-center gap-1.5"
              style={{
                padding: "11px 20px",
                borderRadius: 12,
                border: `3px solid ${RA_COLORS.cream}`,
                fontFamily: RA_FONTS.body,
                fontWeight: 700,
                fontSize: 14.5,
                color: RA_COLORS.bg,
                background: RA_COLORS.lime,
                boxShadow: `4px 4px 0 ${RA_COLORS.pink}`,
              }}
            >
              ⚔ Battle
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
