import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router";
import { ensureAccessToken } from "../services/api";
import { RA_COLORS, RA_FONTS } from "./theme";
import { ROUTES } from "./config";

/**
 * RequireAuth — route-level guard for pages that need a logged-in user.
 *
 * Applied at the route rather than at each button, because matchmaking is
 * reachable from several places (header, home CTA, roast page, winner-screen
 * rematch) plus direct URL entry — guarding each entry point individually
 * leaves gaps, which is exactly how a logged-out user could land straight in
 * the matchmaking queue.
 *
 * Uses ensureAccessToken() rather than a bare token-presence check so a user
 * whose access token merely expired is silently refreshed via the HttpOnly
 * refresh cookie instead of being bounced to the login screen.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"checking" | "ok" | "denied">("checking");

  useEffect(() => {
    let active = true;
    ensureAccessToken()
      .then((token) => {
        if (active) setState(token ? "ok" : "denied");
      })
      .catch(() => {
        if (active) setState("denied");
      });
    return () => {
      active = false;
    };
  }, []);

  if (state === "checking") {
    // Brief, and styled to match the arena so it doesn't flash white.
    return (
      <div
        style={{
          minHeight: "100vh",
          background: RA_COLORS.bg,
          color: RA_COLORS.creamFaint,
          fontFamily: RA_FONTS.mono,
          fontSize: 12,
          letterSpacing: "0.15em",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        CHECKING CREDENTIALS…
      </div>
    );
  }

  // Send them home with ?auth=1 so HomePage pops the auth modal immediately,
  // rather than dumping them on the landing page with no explanation.
  if (state === "denied") {
    return <Navigate to={`${ROUTES.HOME}?auth=1`} replace />;
  }

  return <>{children}</>;
}
