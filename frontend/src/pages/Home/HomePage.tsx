import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Header } from "../../components/layout/Header";
import AuthPage from "../Auth/AuthPage";
import { persistAccessToken, getStoredAccessToken } from "../../store";
import { getArenaStats, getLiveBattles, type ArenaStats, type LiveBattle } from "../../services/api";
import { ROUTES } from "../../app/config";
import { RA_COLORS, RA_FONTS, RA_DOT_BG, withAlpha } from "../../app/theme";

const STEPS = [
  { n: "01", icon: "⚔️", title: "CLASH", body: "Trade bars with a real opponent. Timer runs, no takebacks.", chip: RA_COLORS.lime, rot: -1 },
  { n: "02", icon: "⚖️", title: "JUDGE", body: "The AI Judge scores the transcript for wit, timing and pure heat. Zero bias.", chip: RA_COLORS.purple, rot: 1.2 },
  { n: "03", icon: "👑", title: "CROWN", body: "Sharpest tongue takes the ELO, the clout, and a leaderboard spot.", chip: RA_COLORS.pink, rot: -0.8 },
];

const SAMPLE_BARS = [
  { align: "flex-start" as const, side: "opp" as const, line: "\"your GPA has more L's than your rap sheet.\"", stats: "💀 x312  🔥 x89" },
  { align: "flex-end" as const, side: "you" as const, line: "\"bold words from someone still buffering.\"", stats: "💀 x504  🔥 x201" },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showAuth, setShowAuth] = useState(false);
  const [arenaStats, setArenaStats] = useState<ArenaStats | null>(null);
  const [liveBattles, setLiveBattles] = useState<LiveBattle[]>([]);

  useEffect(() => {
    getArenaStats().then(setArenaStats).catch(() => {});
    getLiveBattles().then((res) => setLiveBattles(res.battles ?? [])).catch(() => {});
  }, []);

  // Consume the OAuth redirect via react-router's own search-param/navigate
  // APIs rather than raw window.history.replaceState — mutating the URL bar
  // directly leaves the router's internal location out of sync with the real
  // URL until the next full reload, which is what made the post-login state
  // (e.g. Header's logged-in view, or navigating onward) unreliable without
  // a manual refresh. Runs once on mount since this only ever matters right
  // after the backend redirects back here.
  useEffect(() => {
    const tokenFromQuery = searchParams.get("accessToken") ?? searchParams.get("token");
    const authError = searchParams.get("error");
    const authProvider = searchParams.get("auth_provider");
    const next = searchParams.get("next");

    if (tokenFromQuery) {
      persistAccessToken(tokenFromQuery);
      if (next && next.startsWith("/") && !next.startsWith("//")) {
        navigate(next, { replace: true });
        return;
      }
      const remaining = new URLSearchParams(searchParams);
      remaining.delete("accessToken");
      remaining.delete("token");
      remaining.delete("auth_provider");
      remaining.delete("next");
      setSearchParams(remaining, { replace: true });
      return;
    }
    if (authError && authProvider === "google") {
      const remaining = new URLSearchParams(searchParams);
      remaining.delete("error");
      remaining.delete("auth_provider");
      remaining.delete("next");
      setSearchParams(remaining, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Bounced here by RequireAuth (or the header's Battle button) while logged
  // out — open the login modal straight away so the redirect explains itself
  // instead of silently dropping them on the landing page. Driven off
  // searchParams (not a mount-only effect) so it also fires when the user is
  // already sitting on this page and clicks Battle.
  useEffect(() => {
    if (searchParams.get("auth") !== "1") return;
    setShowAuth(true);
    const next = new URLSearchParams(searchParams);
    next.delete("auth");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const handleThrowRoast = () => {
    if (getStoredAccessToken()) {
      navigate(ROUTES.MATCHMAKING);
    } else {
      setShowAuth(true);
    }
  };

  const featuredBattle = liveBattles[0];

  const statStubs = [
    { value: arenaStats ? String(arenaStats.live_battles) : "—", label: "BATTLES LIVE NOW", color: RA_COLORS.pink, rot: -1.2 },
    { value: arenaStats ? arenaStats.online_users.toLocaleString() : "—", label: "ROASTERS ONLINE", color: RA_COLORS.purple, rot: 0.8 },
    { value: arenaStats ? arenaStats.total_spectators.toLocaleString() : "—", label: "LIVE SPECTATORS", color: RA_COLORS.lime, rot: -0.6 },
  ];

  return (
    <div style={{ minHeight: "100vh", background: RA_COLORS.bg, position: "relative", overflow: "hidden", color: RA_COLORS.cream, fontFamily: RA_FONTS.body }}>
      <AuthPage isOpen={showAuth} onClose={() => setShowAuth(false)} next={ROUTES.MATCHMAKING} />

      <div style={RA_DOT_BG} />
      <div style={{ position: "absolute", top: "-10%", right: "-8%", width: 520, height: 520, borderRadius: "50%", background: `radial-gradient(circle, ${withAlpha(RA_COLORS.purple, 0.35)}, transparent 70%)`, pointerEvents: "none" }} />
      <div style={{ position: "absolute", bottom: "-15%", left: "-10%", width: 600, height: 600, borderRadius: "50%", background: `radial-gradient(circle, ${withAlpha(RA_COLORS.pink, 0.25)}, transparent 70%)`, pointerEvents: "none" }} />

      <Header />

      <main style={{ position: "relative", zIndex: 2, maxWidth: 1200, margin: "0 auto", padding: "132px 40px 20px", textAlign: "center" }}>
        <div
          style={{
            display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 18px", borderRadius: 999,
            border: "3px solid oklch(0.97 0.015 90 / 0.4)", background: RA_COLORS.bgCardAlt,
            fontFamily: RA_FONTS.mono, fontSize: 12.5, fontWeight: 700, color: RA_COLORS.lime,
            transform: "rotate(-2deg)", marginBottom: 28,
          }}
        >
          🔥 SZN 1 · NO CAP, NO MERCY
        </div>

        <h1 style={{ fontFamily: RA_FONTS.display, fontSize: "clamp(46px, 7vw, 96px)", lineHeight: 1.02, letterSpacing: 0.5, margin: "0 0 22px" }}>
          <span style={{ display: "inline-block", color: RA_COLORS.lime, WebkitTextStroke: `3px ${RA_COLORS.cream}`, textShadow: `6px 6px 0 ${RA_COLORS.pink}`, transform: "rotate(-1.5deg)" }}>
            GET COOKED.
          </span>
          <br />
          <span style={{ display: "inline-block", color: RA_COLORS.pink, WebkitTextStroke: `3px ${RA_COLORS.cream}`, textShadow: `6px 6px 0 ${RA_COLORS.purple}`, transform: "rotate(1deg)", marginTop: 6 }}>
            OR COOK BACK.
          </span>
        </h1>

        <p style={{ fontSize: 18, lineHeight: 1.55, color: RA_COLORS.creamDim, maxWidth: 560, margin: "0 auto 34px", fontWeight: 500 }}>
          Real opponent. Bars in real time. An AI Judge that does not know you and does not care about your feelings.
        </p>

        <div style={{ display: "flex", gap: 16, justifyContent: "center", marginBottom: 20, flexWrap: "wrap" }}>
          <button
            onClick={handleThrowRoast}
            style={{
              padding: "18px 30px", borderRadius: 14, border: `4px solid ${RA_COLORS.cream}`, cursor: "pointer",
              fontFamily: RA_FONTS.display, fontSize: 15, whiteSpace: "nowrap", color: RA_COLORS.cream,
              background: RA_COLORS.pink, boxShadow: `7px 7px 0 ${RA_COLORS.purple}`,
            }}
          >
            🔥 THROW A ROAST
          </button>
          <button
            onClick={() => navigate(ROUTES.LIVE)}
            style={{
              padding: "18px 30px", borderRadius: 14, border: `4px solid ${RA_COLORS.cream}`, cursor: "pointer",
              fontFamily: RA_FONTS.display, fontSize: 15, whiteSpace: "nowrap", color: RA_COLORS.cream,
              background: RA_COLORS.purple, boxShadow: `7px 7px 0 ${RA_COLORS.pink}`,
            }}
          >
            👀 WATCH LIVE
          </button>
        </div>
      </main>

      {/* marquee */}
      <div
        style={{
          position: "relative", zIndex: 2, background: RA_COLORS.bgDark, borderTop: "4px solid oklch(0.97 0.015 90 / 0.25)",
          borderBottom: "4px solid oklch(0.97 0.015 90 / 0.25)", padding: "12px 0", overflow: "hidden",
          transform: "rotate(-1deg)", margin: "24px 0 44px",
        }}
      >
        <div className="ra-marquee" style={{ display: "flex", width: "max-content" }}>
          {[0, 1].map((i) => (
            <span key={i} style={{ fontFamily: RA_FONTS.mono, fontWeight: 700, fontSize: 15, color: RA_COLORS.lime, paddingRight: 40, whiteSpace: "nowrap" }}>
              💀 YOU GOT COOKED &nbsp;•&nbsp; 🔥 RATIO'D &nbsp;•&nbsp; ⚖ AI JUDGE HAS SPOKEN &nbsp;•&nbsp; 🩹 SEND HELP &nbsp;•&nbsp; 👑 CROWNED &nbsp;•&nbsp;
              💀 YOU GOT COOKED &nbsp;•&nbsp; 🔥 RATIO'D &nbsp;•&nbsp; ⚖ AI JUDGE HAS SPOKEN &nbsp;•&nbsp; 🩹 SEND HELP &nbsp;•&nbsp; 👑 CROWNED &nbsp;•&nbsp;
            </span>
          ))}
        </div>
      </div>

      {/* live battle ticket — real data, honest fallback when nothing is live */}
      <section style={{ position: "relative", zIndex: 2, maxWidth: 640, margin: "0 auto 56px", padding: "0 24px" }}>
        <div style={{ position: "relative", border: `4px solid ${RA_COLORS.cream}`, borderRadius: 20, background: RA_COLORS.bgCard, boxShadow: `9px 9px 0 ${RA_COLORS.pink}`, transform: "rotate(-1deg)", overflow: "hidden" }}>
          <div style={{ background: RA_COLORS.purple, borderBottom: `4px solid ${RA_COLORS.cream}`, padding: "12px 22px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontFamily: RA_FONTS.mono, fontWeight: 700, fontSize: 13, color: RA_COLORS.cream }}>
              🔥 {arenaStats ? `${arenaStats.live_battles} BATTLES LIVE` : "ARENA STATUS"}
            </span>
            {featuredBattle && (
              <span style={{ fontFamily: RA_FONTS.display, fontSize: 12, color: RA_COLORS.cream, WebkitTextStroke: `1px ${RA_COLORS.bg}` }}>LIVE NOW</span>
            )}
          </div>

          <div style={{ padding: "26px 26px 22px" }}>
            {featuredBattle ? (
              <>
                <p style={{ fontSize: 14.5, color: RA_COLORS.creamDim, marginBottom: 18, fontWeight: 500 }}>
                  A battle is underway right now, with{" "}
                  <span style={{ color: RA_COLORS.lime, fontWeight: 700 }}>{featuredBattle.spectators.toLocaleString()}</span>{" "}
                  {featuredBattle.spectators === 1 ? "spectator" : "spectators"} already watching.
                </p>
                <button
                  onClick={() => navigate(`${ROUTES.BATTLE}?battle_id=${featuredBattle.battle_id}&spectate=true`)}
                  style={{
                    display: "block", boxSizing: "border-box", textAlign: "center", width: "100%", padding: 16,
                    border: `4px solid ${RA_COLORS.cream}`, borderRadius: 12, cursor: "pointer", fontFamily: RA_FONTS.display,
                    fontSize: 15, color: RA_COLORS.cream, background: RA_COLORS.pink, boxShadow: `5px 5px 0 ${RA_COLORS.lime}`,
                  }}
                >
                  JOIN AS SPECTATOR →
                </button>
              </>
            ) : (
              <>
                <p style={{ fontSize: 14.5, color: RA_COLORS.creamDim, marginBottom: 18, fontWeight: 500 }}>
                  No battles live right now — be the one that starts the next one.
                </p>
                <button
                  onClick={handleThrowRoast}
                  style={{
                    display: "block", boxSizing: "border-box", textAlign: "center", width: "100%", padding: 16,
                    border: `4px solid ${RA_COLORS.cream}`, borderRadius: 12, cursor: "pointer", fontFamily: RA_FONTS.display,
                    fontSize: 15, color: RA_COLORS.cream, background: RA_COLORS.pink, boxShadow: `5px 5px 0 ${RA_COLORS.lime}`,
                  }}
                >
                  START THE NEXT BATTLE →
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* what went down: illustrative sample bars */}
      <section style={{ position: "relative", zIndex: 2, maxWidth: 900, margin: "0 auto 60px", padding: "0 24px" }}>
        <div style={{ fontFamily: RA_FONTS.display, fontSize: 26, textAlign: "center", marginBottom: 30, transform: "rotate(-1deg)", color: RA_COLORS.cream }}>
          WHAT WENT DOWN 👇
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {SAMPLE_BARS.map((bar, i) => (
            <div key={i} style={{ alignSelf: bar.align, maxWidth: "70%" }}>
              <div
                style={{
                  border: "3px solid oklch(0.97 0.015 90 / 0.5)",
                  borderRadius: bar.side === "you" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                  background: bar.side === "you" ? RA_COLORS.pink : RA_COLORS.bgCard,
                  color: bar.side === "you" ? RA_COLORS.bg : "oklch(0.95 0.01 90)",
                  padding: "14px 20px",
                  boxShadow: `5px 5px 0 ${withAlpha(bar.side === "you" ? RA_COLORS.purple : RA_COLORS.lime, 0.6)}`,
                  transform: `rotate(${i % 2 === 0 ? -0.6 : 0.6}deg)`,
                  fontWeight: 600, fontSize: 15.5,
                }}
              >
                {bar.line}
              </div>
              <div style={{ marginTop: 6, marginLeft: bar.side === "you" ? 0 : 12, marginRight: bar.side === "you" ? 12 : 0, textAlign: bar.align === "flex-end" ? "right" : "left", fontFamily: RA_FONTS.mono, fontSize: 12.5, fontWeight: 700, color: RA_COLORS.creamFaint }}>
                {bar.stats}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section style={{ position: "relative", zIndex: 2, maxWidth: 1200, margin: "0 auto", padding: "0 40px 60px" }}>
        <div style={{ fontFamily: RA_FONTS.display, fontSize: 30, textAlign: "center", marginBottom: 34, color: RA_COLORS.cream }}>
          HOW THE ARENA WORKS
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 22 }}>
          {STEPS.map((step) => (
            <div
              key={step.n}
              style={{
                border: "3px solid oklch(0.97 0.015 90 / 0.35)", borderRadius: 16, background: RA_COLORS.bgCard,
                padding: 24, boxShadow: `6px 6px 0 ${withAlpha(step.chip, 0.7)}`, transform: `rotate(${step.rot}deg)`,
              }}
            >
              <div style={{ width: 50, height: 50, borderRadius: 12, border: `3px solid ${RA_COLORS.cream}`, background: step.chip, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, marginBottom: 16 }}>
                {step.icon}
              </div>
              <div style={{ fontFamily: RA_FONTS.display, fontSize: 18, marginBottom: 8, color: RA_COLORS.cream }}>{step.n}. {step.title}</div>
              <div style={{ fontSize: 14.5, lineHeight: 1.55, fontWeight: 500, color: RA_COLORS.creamDim }}>{step.body}</div>
            </div>
          ))}
        </div>
      </section>

      {/* real stat stubs */}
      <section style={{ position: "relative", zIndex: 2, maxWidth: 1000, margin: "0 auto", padding: "0 40px 80px", display: "flex", gap: 20, flexWrap: "wrap", justifyContent: "center" }}>
        {statStubs.map((s) => (
          <div key={s.label} style={{ flex: 1, minWidth: 200, border: "3px solid oklch(0.97 0.015 90 / 0.35)", borderRadius: 14, background: RA_COLORS.bgCard, boxShadow: `6px 6px 0 ${withAlpha(s.color, 0.7)}`, overflow: "hidden", transform: `rotate(${s.rot}deg)` }}>
            <div style={{ padding: 18, textAlign: "center" }}>
              <div style={{ fontFamily: RA_FONTS.display, fontSize: 28, color: s.color }}>{s.value}</div>
            </div>
            <div style={{ borderTop: "3px dashed oklch(0.97 0.015 90 / 0.35)", padding: 10, textAlign: "center", fontFamily: RA_FONTS.mono, fontWeight: 700, fontSize: 11.5, letterSpacing: 0.3, color: RA_COLORS.creamDim }}>
              {s.label}
            </div>
          </div>
        ))}
      </section>

      <style>{`
        @keyframes ra-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .ra-marquee { animation: ra-marquee 18s linear infinite; }
      `}</style>
    </div>
  );
}
