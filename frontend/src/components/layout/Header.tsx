import { Swords, LogOut, User, Menu, X } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router";
import { useState, useEffect } from "react";
import { ROUTES } from "../../app/config";
import { getArenaStats, logout } from "../../services/api";
import { getStoredAccessToken, clearStoredAccessToken, AUTH_CHANGED_EVENT } from "../../store";
import { RoastLogo } from "../RoastLogo/RoastLogo";
import { RA_COLORS, RA_FONTS, withAlpha } from "../../app/theme";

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
  // The desktop nav is `hidden md:flex`, so on a phone Live and Leaderboard
  // had no entry point at all. This drawer is that entry point.
  const [menuOpen, setMenuOpen] = useState(false);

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

  // Navigating always dismisses the drawer, including on a tap that lands on
  // the page you're already on.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // While the drawer is open it owns the screen: Escape closes it, and the
  // page behind it must not scroll under the backdrop.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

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
        className="max-w-[1440px] mx-auto flex items-center justify-between gap-3 md:gap-5"
        style={{ padding: "12px clamp(14px, 4vw, 40px)" }}
      >
        {/* Wrapped rather than given a responsive class directly: RoastLogo
            sets display:flex inline, which would beat Tailwind's md:hidden. */}
        <Link to={ROUTES.HOME} className="shrink-0">
          <span className="block md:hidden"><RoastLogo size={36} wordmarkSize={16} /></span>
          <span className="hidden md:block"><RoastLogo size={44} wordmarkSize={19} /></span>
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

        <div className="flex items-center gap-2 md:gap-3.5">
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
              {/* Battle stays one tap on mobile, but icon-only — the full
                  pill plus the menu trigger overflows a 360px header. */}
              <Link
                to={ROUTES.MATCHMAKING}
                title="Battle"
                className="flex items-center justify-center gap-1.5 shrink-0"
                style={{
                  padding: "10px 12px",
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
                <Swords size={15} /> <span className="hidden md:inline">Battle</span>
              </Link>
              {/* Profile and log out live in the drawer on phones — five
                  controls plus the logo don't fit across a 360px header. */}
              <Link
                to="/dashboard"
                title="Profile"
                className="hidden md:flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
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
                className="hidden md:flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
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
              className="flex items-center gap-1.5 shrink-0"
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                border: `3px solid ${RA_COLORS.cream}`,
                fontFamily: RA_FONTS.body,
                fontWeight: 700,
                fontSize: 14.5,
                color: RA_COLORS.bg,
                background: RA_COLORS.lime,
                boxShadow: `4px 4px 0 ${RA_COLORS.pink}`,
                whiteSpace: "nowrap",
              }}
            >
              ⚔<span className="hidden md:inline"> Battle</span>
            </Link>
          )}

          {/* Mobile menu trigger */}
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className="md:hidden flex items-center justify-center shrink-0 active:scale-95 transition-transform"
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              border: `3px solid ${withAlpha(RA_COLORS.cream, 0.35)}`,
              background: RA_COLORS.bgCardAlt,
              color: RA_COLORS.cream,
              cursor: "pointer",
            }}
          >
            <Menu size={18} />
          </button>
        </div>
      </div>

      {/* ── Mobile drawer ── */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-[70] flex justify-end">
          <div
            className="absolute inset-0"
            style={{ background: "oklch(0 0 0 / 0.6)", animation: "ra-fade-in .18s ease both" }}
            onClick={() => setMenuOpen(false)}
          />

          <div
            className="relative flex flex-col"
            style={{
              width: "min(80vw, 300px)",
              height: "100dvh",
              background: RA_COLORS.bgDark,
              borderLeft: `3px solid ${withAlpha(RA_COLORS.cream, 0.2)}`,
              animation: "ra-drawer-in .22s cubic-bezier(0.16,1,0.3,1) both",
              paddingBottom: "env(safe-area-inset-bottom, 0px)",
            }}
          >
            <div className="flex items-center justify-between" style={{ padding: "14px 16px", borderBottom: `1px solid ${withAlpha(RA_COLORS.cream, 0.12)}` }}>
              <span style={{ fontFamily: RA_FONTS.mono, fontSize: 11, letterSpacing: "0.14em", color: RA_COLORS.creamFaint, fontWeight: 700 }}>
                MENU
              </span>
              <button
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="flex items-center justify-center"
                style={{ width: 32, height: 32, borderRadius: 10, background: "oklch(0.97 0.015 90 / 0.07)", color: RA_COLORS.creamDim, border: "none", cursor: "pointer" }}
              >
                <X size={16} />
              </button>
            </div>

            <nav className="flex flex-col gap-2" style={{ padding: 16 }}>
              {NAV_LINKS.map((link) => {
                const isActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMenuOpen(false)}
                    style={{
                      padding: "13px 16px",
                      borderRadius: 12,
                      border: `3px solid ${isActive ? RA_COLORS.cream : "oklch(0.97 0.015 90 / 0.25)"}`,
                      background: isActive ? RA_COLORS.cream : "transparent",
                      color: isActive ? RA_COLORS.bg : "oklch(0.85 0.02 90)",
                      fontWeight: 700,
                      fontSize: 15,
                    }}
                  >
                    {link.label}
                  </Link>
                );
              })}

              {isLoggedIn && (
                <Link
                  to="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2"
                  style={{
                    padding: "13px 16px",
                    borderRadius: 12,
                    border: `3px solid ${location.pathname === "/dashboard" ? RA_COLORS.cream : "oklch(0.97 0.015 90 / 0.25)"}`,
                    background: location.pathname === "/dashboard" ? RA_COLORS.cream : "transparent",
                    color: location.pathname === "/dashboard" ? RA_COLORS.bg : "oklch(0.85 0.02 90)",
                    fontWeight: 700,
                    fontSize: 15,
                  }}
                >
                  <User size={16} /> Profile
                </Link>
              )}

              <Link
                to={isLoggedIn ? ROUTES.MATCHMAKING : `${ROUTES.HOME}?auth=1`}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-center gap-1.5"
                style={{
                  marginTop: 6,
                  padding: "14px 16px",
                  borderRadius: 12,
                  border: `3px solid ${RA_COLORS.cream}`,
                  fontWeight: 700,
                  fontSize: 15,
                  color: RA_COLORS.bg,
                  background: RA_COLORS.lime,
                  boxShadow: `4px 4px 0 ${RA_COLORS.pink}`,
                }}
              >
                <Swords size={16} /> {isLoggedIn ? "Battle" : "Sign in to battle"}
              </Link>
            </nav>

            <div className="mt-auto flex flex-col gap-3" style={{ padding: 16, borderTop: `1px solid ${withAlpha(RA_COLORS.cream, 0.12)}` }}>
              <div className="flex items-center gap-1.5" style={{ fontSize: 12.5, fontWeight: 700, color: RA_COLORS.creamDim }}>
                <span
                  className="animate-pulse"
                  style={{ width: 8, height: 8, borderRadius: "50%", background: RA_COLORS.pink, display: "inline-block" }}
                />
                LIVE · {spectators.toLocaleString()} watching
              </div>

              {isLoggedIn && (
                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2"
                  style={{
                    padding: "12px 16px",
                    borderRadius: 12,
                    border: `3px solid ${withAlpha(RA_COLORS.cream, 0.25)}`,
                    background: "transparent",
                    color: RA_COLORS.creamDim,
                    fontWeight: 700,
                    fontSize: 14,
                    cursor: "pointer",
                  }}
                >
                  <LogOut size={15} /> Log out
                </button>
              )}
            </div>
          </div>

          <style>{`
            @keyframes ra-fade-in { from { opacity: 0 } to { opacity: 1 } }
            @keyframes ra-drawer-in { from { transform: translateX(100%) } to { transform: translateX(0) } }
          `}</style>
        </div>
      )}
    </header>
  );
}
