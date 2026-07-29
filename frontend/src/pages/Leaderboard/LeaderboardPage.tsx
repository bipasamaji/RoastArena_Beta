import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Header } from "../../components/layout/Header";
import { getLeaderboard, type LeaderboardEntry } from "../../services/api";
import { RA_COLORS, RA_FONTS, RA_DOT_BG, withAlpha } from "../../app/theme";

const MEDALS = ["🥇", "🥈", "🥉"];
const PODIUM_LIFT = [0, 18, 26]; // 1st stands tallest, matching the design's staggered podium
const PODIUM_ROT = [1, -1.5, -0.8];
const PODIUM_COLOR = [RA_COLORS.lime, RA_COLORS.purple, RA_COLORS.pink];

function initial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

export default function LeaderboardPage() {
  const [players, setPlayers] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getLeaderboard(50)
      .then((res) => setPlayers(res.leaderboard ?? []))
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  const podium = players.slice(0, 3);
  const rest = players.slice(3);

  return (
    <div style={{ minHeight: "100vh", background: RA_COLORS.bg, position: "relative", overflow: "hidden", color: RA_COLORS.cream, fontFamily: RA_FONTS.body }}>
      <div style={RA_DOT_BG} />
      <Header />

      <main style={{ position: "relative", zIndex: 2, maxWidth: 820, margin: "0 auto", padding: "132px 32px 80px" }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ fontFamily: RA_FONTS.display, fontSize: "clamp(30px,4vw,42px)", transform: "rotate(-1deg)", display: "inline-block" }}>
            🏆 LEADERBOARD
          </div>
          <p style={{ color: RA_COLORS.creamFaint, fontSize: 15, marginTop: 8 }}>the sharpest tongues in the arena, ranked</p>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin" style={{ color: RA_COLORS.lime }} />
          </div>
        )}

        {error && (
          <div style={{ textAlign: "center", padding: "48px 0", color: RA_COLORS.creamFaint }}>
            <p>Failed to load leaderboard.</p>
            <p style={{ fontSize: 12, marginTop: 4, color: RA_COLORS.creamFainter }}>{error}</p>
          </div>
        )}

        {!loading && !error && players.length === 0 && (
          <div style={{ textAlign: "center", padding: "48px 0", color: RA_COLORS.creamFaint }}>No players yet — be the first!</div>
        )}

        {!loading && !error && podium.length > 0 && (
          <div style={{ display: "flex", gap: 16, justifyContent: "center", alignItems: "flex-end", marginBottom: 44, flexWrap: "wrap" }}>
            {podium.map((p, i) => (
              <div
                key={p.id}
                style={{
                  width: 150, border: `4px solid ${RA_COLORS.cream}`, borderRadius: 16, background: RA_COLORS.bgCard,
                  padding: "18px 14px", textAlign: "center", boxShadow: `6px 6px 0 ${withAlpha(PODIUM_COLOR[i], 0.7)}`,
                  transform: `translateY(${PODIUM_LIFT[i]}px) rotate(${PODIUM_ROT[i]}deg)`,
                }}
              >
                <div style={{ fontSize: 30, marginBottom: 6 }}>{MEDALS[i]}</div>
                <div style={{
                  width: 52, height: 52, margin: "0 auto 10px", borderRadius: "50%", border: `3px solid ${RA_COLORS.cream}`,
                  background: PODIUM_COLOR[i], display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: RA_FONTS.display, fontSize: 18,
                }}>
                  {initial(p.alias)}
                </div>
                <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 2 }}>{p.alias}</div>
                <div style={{ fontFamily: RA_FONTS.mono, fontSize: 10.5, color: RA_COLORS.creamFaint, marginBottom: 8 }}>{p.title || "ROASTER"}</div>
                <div style={{ fontFamily: RA_FONTS.display, fontSize: 16, color: PODIUM_COLOR[i] }}>{p.elo.toLocaleString()}</div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && rest.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {rest.map((p) => (
              <div
                key={p.id}
                className="ra-roast-row"
                style={{
                  display: "flex", alignItems: "center", gap: 16, border: `3px solid ${withAlpha(RA_COLORS.cream, 0.3)}`,
                  borderRadius: 12, background: RA_COLORS.bgCard, padding: "14px 20px", transition: "transform .15s",
                }}
              >
                <div style={{ width: 28, textAlign: "center", fontFamily: RA_FONTS.display, fontSize: 14, color: RA_COLORS.creamFainter }}>
                  {p.rank}
                </div>
                <div style={{
                  width: 38, height: 38, borderRadius: "50%", border: `2.5px solid ${withAlpha(RA_COLORS.cream, 0.5)}`,
                  background: RA_COLORS.bgChip, display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: RA_FONTS.display, fontSize: 13, flexShrink: 0,
                }}>
                  {initial(p.alias)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>{p.alias}</div>
                  <div style={{ fontFamily: RA_FONTS.mono, fontSize: 10.5, color: RA_COLORS.creamFaint }}>
                    {p.title || "ROASTER"} · {p.wins}W·{p.losses}L
                  </div>
                </div>
                <div style={{ fontFamily: RA_FONTS.display, fontSize: 15, color: RA_COLORS.lime, whiteSpace: "nowrap" }}>
                  {p.elo.toLocaleString()} ELO
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <style>{`.ra-roast-row:hover { transform: translateX(4px); }`}</style>
    </div>
  );
}
