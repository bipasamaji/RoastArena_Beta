import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { Pencil, Check, X } from "lucide-react";
import { Header } from "../../components/layout/Header";
import { getMe, updateAlias, type UserProfile } from "../../services/api";
import { ROUTES } from "../../app/config";
import { RA_COLORS, RA_FONTS, RA_DOT_BG, withAlpha } from "../../app/theme";

function initial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

const ALIAS_PATTERN = /^[A-Za-z0-9_ ]{3,20}$/;

export default function DashboardPage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingAlias, setEditingAlias] = useState(false);
  const [aliasDraft, setAliasDraft] = useState("");
  const [aliasError, setAliasError] = useState("");
  const [savingAlias, setSavingAlias] = useState(false);

  useEffect(() => {
    getMe()
      .then(setProfile)
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  function startEditingAlias() {
    if (!profile) return;
    setAliasDraft(profile.alias);
    setAliasError("");
    setEditingAlias(true);
  }

  function cancelEditingAlias() {
    setEditingAlias(false);
    setAliasError("");
  }

  async function saveAlias() {
    const next = aliasDraft.trim();
    if (!ALIAS_PATTERN.test(next)) {
      setAliasError("3-20 characters: letters, numbers, spaces, underscores.");
      return;
    }
    try {
      setSavingAlias(true);
      setAliasError("");
      const updated = await updateAlias(next);
      setProfile((p) => (p ? { ...p, alias: updated.alias } : p));
      setEditingAlias(false);
    } catch (e) {
      setAliasError((e as Error).message || "Could not update name.");
    } finally {
      setSavingAlias(false);
    }
  }

  const shell = (content: ReactNode) => (
    <div style={{ minHeight: "100vh", background: RA_COLORS.bg, position: "relative", overflow: "hidden", color: RA_COLORS.cream, fontFamily: RA_FONTS.body }}>
      <div style={RA_DOT_BG} />
      <div style={{ position: "absolute", top: "-10%", right: "-8%", width: 520, height: 520, borderRadius: "50%", background: `radial-gradient(circle, ${withAlpha(RA_COLORS.purple, 0.3)}, transparent 70%)`, pointerEvents: "none" }} />
      <Header />
      <main style={{ position: "relative", zIndex: 2, maxWidth: 1000, margin: "0 auto", padding: "148px 40px 80px" }}>{content}</main>
    </div>
  );

  if (loading) {
    return shell(
      <div style={{ textAlign: "center", padding: "48px 0", color: RA_COLORS.creamFaint, fontFamily: RA_FONTS.mono, fontSize: 12, letterSpacing: "0.1em" }}>
        LOADING PROFILE…
      </div>
    );
  }

  if (error || !profile) {
    return shell(
      <div style={{ textAlign: "center", padding: "48px 0", color: RA_COLORS.creamFaint }}>
        <p>Failed to load your profile.</p>
        {error && <p style={{ fontSize: 12, marginTop: 4, color: RA_COLORS.creamFainter }}>{error}</p>}
      </div>
    );
  }

  const winRate = profile.total_battles > 0 ? ((profile.wins / profile.total_battles) * 100).toFixed(1) : "0.0";
  const joinDate = new Date(profile.created_at).toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "numeric" });

  const statCards = [
    { label: "CURRENT ELO", value: profile.elo.toLocaleString(), color: RA_COLORS.lime, shadow: RA_COLORS.lime },
    { label: "WIN STREAK", value: `🔥 ${profile.win_streak}`, color: RA_COLORS.pink, shadow: RA_COLORS.pink },
    { label: "WIN RATE", value: `${winRate}%`, color: RA_COLORS.purple, shadow: RA_COLORS.purple },
    { label: "TOTAL BATTLES", value: String(profile.total_battles), color: RA_COLORS.cream, shadow: RA_COLORS.cream },
  ];

  return shell(
    <>
      {/* Profile header */}
      <div
        style={{
          display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20,
          border: `4px solid ${RA_COLORS.cream}`, borderRadius: 18, background: RA_COLORS.bgCard,
          padding: "22px 28px", boxShadow: `7px 7px 0 ${withAlpha(RA_COLORS.pink, 0.6)}`, marginBottom: 26, flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{
            width: 64, height: 64, borderRadius: "50%", border: `4px solid ${RA_COLORS.cream}`, background: RA_COLORS.lime,
            display: "flex", alignItems: "center", justifyContent: "center", fontFamily: RA_FONTS.display, fontSize: 22,
            color: RA_COLORS.bg, flexShrink: 0,
          }}>
            {initial(profile.alias)}
          </div>
          <div>
            {editingAlias ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    autoFocus
                    value={aliasDraft}
                    onChange={(e) => setAliasDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveAlias();
                      if (e.key === "Escape") cancelEditingAlias();
                    }}
                    maxLength={20}
                    style={{
                      fontFamily: RA_FONTS.display, fontSize: 18, color: RA_COLORS.cream,
                      background: RA_COLORS.bgDark, border: `2px solid ${RA_COLORS.lime}`, borderRadius: 8,
                      padding: "4px 10px", outline: "none", width: 200,
                    }}
                  />
                  <button
                    onClick={saveAlias}
                    disabled={savingAlias}
                    aria-label="Save name"
                    style={{ border: "none", background: RA_COLORS.lime, borderRadius: 8, width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", cursor: savingAlias ? "default" : "pointer", opacity: savingAlias ? 0.6 : 1 }}
                  >
                    <Check className="w-4 h-4" style={{ color: RA_COLORS.bg }} />
                  </button>
                  <button
                    onClick={cancelEditingAlias}
                    aria-label="Cancel"
                    style={{ border: `2px solid ${withAlpha(RA_COLORS.cream, 0.4)}`, background: "transparent", borderRadius: 8, width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                  >
                    <X className="w-4 h-4" style={{ color: RA_COLORS.creamFaint }} />
                  </button>
                </div>
                {aliasError && <p style={{ fontSize: 12, color: RA_COLORS.pink, margin: 0 }}>{aliasError}</p>}
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: RA_FONTS.display, fontSize: 20 }}>
                {profile.alias}
                {profile.verified && <span style={{ color: RA_COLORS.purple, fontSize: 16 }} title="Verified">✔</span>}
                <button
                  onClick={startEditingAlias}
                  aria-label="Edit name"
                  style={{ border: "none", background: "transparent", cursor: "pointer", padding: 4, display: "flex", alignItems: "center" }}
                >
                  <Pencil className="w-3.5 h-3.5" style={{ color: RA_COLORS.creamFaint }} />
                </button>
              </div>
            )}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
              <span style={{
                padding: "5px 12px", borderRadius: 999, border: `2px solid ${RA_COLORS.lime}`, color: RA_COLORS.lime,
                fontFamily: RA_FONTS.mono, fontWeight: 700, fontSize: 11,
              }}>
                🏆 {profile.title || "ROASTER"}
              </span>
              <span style={{ fontSize: 12.5, color: RA_COLORS.creamFaint }}>Member since {joinDate}</span>
            </div>
          </div>
        </div>

        <button
          onClick={() => navigate(ROUTES.MATCHMAKING)}
          style={{
            padding: "14px 24px", borderRadius: 12, border: `3px solid ${RA_COLORS.cream}`, cursor: "pointer",
            fontFamily: RA_FONTS.display, fontSize: 13.5, color: RA_COLORS.cream, background: RA_COLORS.pink,
            boxShadow: `4px 4px 0 ${RA_COLORS.lime}`, flexShrink: 0,
          }}
        >
          FIND MATCH
        </button>
      </div>

      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 16, marginBottom: 26 }}>
        {statCards.map((s) => (
          <div key={s.label} style={{ border: `3px solid ${withAlpha(RA_COLORS.cream, 0.4)}`, borderRadius: 14, background: RA_COLORS.bgCard, padding: 18, boxShadow: `5px 5px 0 ${withAlpha(s.shadow, 0.6)}` }}>
            <div style={{ fontFamily: RA_FONTS.mono, fontSize: 10.5, fontWeight: 700, color: RA_COLORS.creamFaint, letterSpacing: "0.4px", marginBottom: 10 }}>
              {s.label}
            </div>
            <div style={{ fontFamily: RA_FONTS.display, fontSize: 26, color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Battle history */}
      <div style={{ border: `4px solid ${RA_COLORS.cream}`, borderRadius: 18, background: RA_COLORS.bgCard, padding: "24px 26px", boxShadow: `7px 7px 0 ${withAlpha(RA_COLORS.purple, 0.6)}` }}>
        <div style={{ fontFamily: RA_FONTS.display, fontSize: 18, marginBottom: 18 }}>🔥 BATTLE HISTORY</div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 22 }}>
          <div style={{ border: `2.5px solid ${withAlpha(RA_COLORS.lime, 0.5)}`, borderRadius: 12, background: withAlpha(RA_COLORS.lime, 0.1), padding: "16px 18px" }}>
            <div style={{ fontFamily: RA_FONTS.mono, fontSize: 10.5, fontWeight: 700, color: RA_COLORS.lime, marginBottom: 6 }}>TOTAL WINS</div>
            <div style={{ fontFamily: RA_FONTS.display, fontSize: 30, color: RA_COLORS.lime }}>{profile.wins}</div>
          </div>
          <div style={{ border: `2.5px solid ${withAlpha(RA_COLORS.pink, 0.5)}`, borderRadius: 12, background: withAlpha(RA_COLORS.pink, 0.1), padding: "16px 18px" }}>
            <div style={{ fontFamily: RA_FONTS.mono, fontSize: 10.5, fontWeight: 700, color: RA_COLORS.pink, marginBottom: 6 }}>TOTAL LOSSES</div>
            <div style={{ fontFamily: RA_FONTS.display, fontSize: 30, color: RA_COLORS.pink }}>{profile.losses}</div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
          <span style={{ color: RA_COLORS.creamDim }}>Overall win rate</span>
          <span style={{ color: RA_COLORS.lime, fontFamily: RA_FONTS.display, fontSize: 14 }}>{winRate}%</span>
        </div>
        <div style={{ height: 14, borderRadius: 999, border: `2.5px solid ${withAlpha(RA_COLORS.cream, 0.4)}`, background: RA_COLORS.bgDark, overflow: "hidden" }}>
          <div style={{ width: `${winRate}%`, height: "100%", background: `linear-gradient(90deg, ${RA_COLORS.pink}, ${RA_COLORS.lime})` }} />
        </div>
      </div>
    </>
  );
}
