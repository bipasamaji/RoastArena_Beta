import { useEffect, useState } from "react";
import { Crown, TrendingUp, TrendingDown, Users } from "lucide-react";

interface Combatant {
  name: string;
  avatar: string;
  score: number;
  badge: string;
  type: "user" | "opponent";
  streak: number;
}

interface RoastMeterProps {
  user: Combatant;
  opponent: Combatant;
  spectatorCount: number;
}

const LEADERBOARD = [
  { name: "FlameKing",    avatar: "🔥", score: 2840, trend: "up" as const },
  { name: "NeonSlayer",   avatar: "⚡", score: 2615, trend: "up" as const },
  { name: "ShadowByte",   avatar: "💀", score: 1980, trend: "down" as const },
  { name: "CryptoJester", avatar: "🃏", score: 1450, trend: "up" as const },
  { name: "VoidWalker",   avatar: "🌑", score: 890,  trend: "neutral" as const },
];

const CARD: React.CSSProperties = {
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.07)",
  backdropFilter: "blur(20px)",
};

const SECTION_LABEL: React.CSSProperties = {
  color: "#4b5563",
  fontSize: 10,
  fontFamily: "Orbitron, monospace",
  letterSpacing: "0.12em",
};

export function RoastMeter({ user, opponent, spectatorCount }: RoastMeterProps) {
  const [heat, setHeat] = useState(62);

  const total = user.score + opponent.score || 1;
  const userPct = Math.round((user.score / total) * 100);
  const oppPct = 100 - userPct;
  const leading = user.score >= opponent.score ? user : opponent;
  const leadColor = user.score >= opponent.score ? "#f97316" : "#ef4444";

  const heatColor = heat > 80 ? "#ef4444" : heat > 55 ? "#f97316" : heat > 35 ? "#f59e0b" : "#6b7280";

  useEffect(() => {
    const id = setInterval(() => {
      setHeat((p) => Math.max(20, Math.min(100, p + (Math.random() - 0.42) * 8)));
    }, 2500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col gap-3" style={{ scrollbarWidth: "none" }}>

      {/* ── Battle Score ── */}
      <div className="rounded-2xl p-4 relative overflow-hidden" style={CARD}>
        <div
          className="absolute inset-x-0 top-0 h-px"
          style={{ background: "linear-gradient(90deg, transparent, rgba(239,68,68,0.5), transparent)" }}
        />

        <div style={{ ...SECTION_LABEL, marginBottom: 16 }}>BATTLE SCORE</div>

        {/* Players */}
        <div className="flex items-center justify-between mb-4">
          {/* User */}
          <div className="flex flex-col items-center gap-2">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center text-2xl"
              style={{
                background: "linear-gradient(135deg, #431407, #9a3412)",
                border: "2px solid rgba(249,115,22,0.4)",
                boxShadow: "0 0 20px rgba(249,115,22,0.15)",
              }}
            >
              {user.avatar}
            </div>
            <div style={{ color: "#f97316", fontSize: 10, fontFamily: "Orbitron, monospace", letterSpacing: "0.04em" }}>
              {user.name}
            </div>
            <div className="font-orbitron" style={{ color: "#f1f5f9", fontSize: 18, fontWeight: 800 }}>
              {user.score.toLocaleString()}
            </div>
          </div>

          {/* VS */}
          <div className="flex flex-col items-center gap-1">
            <div
              className="font-orbitron px-3 py-1.5 rounded-xl"
              style={{
                color: "#f59e0b",
                fontSize: 18,
                fontWeight: 900,
                background: "rgba(245,158,11,0.08)",
                border: "1px solid rgba(245,158,11,0.2)",
                letterSpacing: "0.05em",
              }}
            >
              VS
            </div>
          </div>

          {/* Opponent */}
          <div className="flex flex-col items-center gap-2">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center text-2xl"
              style={{
                background: "linear-gradient(135deg, #450a0a, #991b1b)",
                border: "2px solid rgba(239,68,68,0.4)",
                boxShadow: "0 0 20px rgba(239,68,68,0.15)",
              }}
            >
              {opponent.avatar}
            </div>
            <div style={{ color: "#ef4444", fontSize: 10, fontFamily: "Orbitron, monospace", letterSpacing: "0.04em" }}>
              {opponent.name}
            </div>
            <div className="font-orbitron" style={{ color: "#f1f5f9", fontSize: 18, fontWeight: 800 }}>
              {opponent.score.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="relative h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.07)" }}>
          <div
            className="absolute left-0 top-0 h-full rounded-l-full transition-all duration-700"
            style={{
              width: `${userPct}%`,
              background: "linear-gradient(90deg, #ea580c, #f97316)",
            }}
          />
          <div
            className="absolute right-0 top-0 h-full rounded-r-full transition-all duration-700"
            style={{
              width: `${oppPct}%`,
              background: "linear-gradient(270deg, #dc2626, #ef4444)",
            }}
          />
        </div>
        <div className="flex justify-between mt-1.5">
          <span style={{ color: "#f97316", fontFamily: "Share Tech Mono, monospace", fontSize: 10 }}>{userPct}%</span>
          <span style={{ color: "#ef4444", fontFamily: "Share Tech Mono, monospace", fontSize: 10 }}>{oppPct}%</span>
        </div>

        {/* Leading */}
        <div
          className="mt-3 flex items-center justify-center gap-1.5 py-2 rounded-xl"
          style={{ background: `${leadColor}10`, border: `1px solid ${leadColor}20` }}
        >
          <Crown size={10} style={{ color: leadColor }} />
          <span style={{ color: leadColor, fontSize: 10, fontFamily: "Orbitron, monospace", letterSpacing: "0.06em" }}>
            {leading.name} LEADING
          </span>
        </div>
      </div>

      {/* ── Chat Heat ── */}
      <div className="rounded-2xl p-4" style={CARD}>
        <div className="flex items-center justify-between mb-3">
          <span style={SECTION_LABEL}>CHAT HEAT</span>
          <span style={{ color: heatColor, fontFamily: "Share Tech Mono, monospace", fontSize: 13, fontWeight: 700 }}>
            {Math.round(heat)}%
          </span>
        </div>
        <div className="relative h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.07)" }}>
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${heat}%`,
              background: `linear-gradient(90deg, #92400e, ${heatColor})`,
            }}
          />
        </div>
        <div className="flex justify-between mt-1.5">
          {["COLD", "WARM", "HOT", "🔥"].map((l, i) => (
            <span
              key={l}
              style={{
                fontSize: 8,
                fontFamily: "Share Tech Mono, monospace",
                color: heat > (i + 1) * 25 ? heatColor : "#1f2937",
              }}
            >
              {l}
            </span>
          ))}
        </div>
      </div>

      {/* ── Spectators ── */}
      <div
        className="rounded-2xl px-4 py-3 flex items-center justify-between"
        style={CARD}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full"
            style={{ background: "#22c55e", boxShadow: "0 0 6px rgba(34,197,94,0.7)", animation: "pulse-ring-green 1.5s infinite" }}
          />
          <Users size={11} style={{ color: "#4b5563" }} />
          <span style={{ color: "#6b7280", fontSize: 11, fontFamily: "Rajdhani, sans-serif" }}>watching live</span>
        </div>
        <span className="font-orbitron" style={{ color: "#f1f5f9", fontSize: 18, fontWeight: 800 }}>
          {spectatorCount.toLocaleString()}
        </span>
      </div>

      {/* ── Leaderboard ── */}
      <div className="rounded-2xl p-4" style={CARD}>
        <div className="flex items-center gap-2 mb-4">
          <Crown size={12} style={{ color: "#f59e0b" }} />
          <span style={{ ...SECTION_LABEL, color: "#f59e0b" }}>TOP ROASTERS</span>
        </div>
        <div className="flex flex-col gap-1.5">
          {LEADERBOARD.map((entry, i) => (
            <div
              key={entry.name}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all hover:bg-white/5 cursor-default"
              style={{
                background: i === 0 ? "rgba(245,158,11,0.06)" : "transparent",
                border: i === 0 ? "1px solid rgba(245,158,11,0.15)" : "1px solid transparent",
              }}
            >
              <span
                className="font-orbitron w-4 text-center"
                style={{ color: i === 0 ? "#f59e0b" : i === 1 ? "#9ca3af" : "#374151", fontSize: 10 }}
              >
                {i === 0 ? "👑" : i + 1}
              </span>
              <span style={{ fontSize: 14 }}>{entry.avatar}</span>
              <span
                className="flex-1"
                style={{
                  color: i === 0 ? "#fcd34d" : i === 1 ? "#e2e8f0" : "#6b7280",
                  fontSize: 12,
                  fontFamily: "Rajdhani, sans-serif",
                  fontWeight: i < 2 ? 600 : 400,
                }}
              >
                {entry.name}
              </span>
              <div className="flex items-center gap-1">
                {entry.trend === "up" && <TrendingUp size={9} style={{ color: "#22c55e" }} />}
                {entry.trend === "down" && <TrendingDown size={9} style={{ color: "#ef4444" }} />}
                <span style={{ color: "#4b5563", fontFamily: "Share Tech Mono, monospace", fontSize: 10 }}>
                  {entry.score.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
