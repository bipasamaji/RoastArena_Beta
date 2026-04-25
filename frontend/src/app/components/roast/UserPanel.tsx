import { useState, useEffect, useRef } from "react";
import { Trophy, Zap, Target, TrendingUp } from "lucide-react";

interface UserPanelProps {
  username: string;
  avatar: string;
  score: number;
  wins: number;
  streak: number;
  rank: number;
  badge: string;
}

function StatPill({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  accent: string;
}) {
  return (
    <div
      className="flex flex-col gap-1 px-3 py-3 rounded-2xl"
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      <div className="flex items-center gap-1.5">
        <span style={{ color: accent }}>{icon}</span>
        <span style={{ color: "#4b5563", fontSize: 10, fontFamily: "Rajdhani, sans-serif", letterSpacing: "0.06em" }}>
          {label}
        </span>
      </div>
      <span
        className="font-orbitron"
        style={{ color: "#f1f5f9", fontSize: 20, fontWeight: 800, letterSpacing: "0.02em" }}
      >
        {value}
      </span>
    </div>
  );
}

function SkillBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between items-center mb-1.5">
        <span style={{ color: "#6b7280", fontSize: 11, fontFamily: "Rajdhani, sans-serif" }}>{label}</span>
        <span style={{ color, fontSize: 10, fontFamily: "Share Tech Mono, monospace" }}>{value}%</span>
      </div>
      <div className="h-1 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.07)" }}>
        <div
          className="h-full rounded-full"
          style={{
            width: `${value}%`,
            background: `linear-gradient(90deg, ${color}70, ${color})`,
            transition: "width 1.2s ease",
          }}
        />
      </div>
    </div>
  );
}

export function UserPanel({ username, avatar, score, wins, streak, rank, badge }: UserPanelProps) {
  const [scorePop, setScorePop] = useState(false);
  const prevScore = useRef(score);

  useEffect(() => {
    if (score !== prevScore.current) {
      prevScore.current = score;
      setScorePop(true);
      setTimeout(() => setScorePop(false), 450);
    }
  }, [score]);

  return (
    <div className="flex flex-col gap-3" style={{ scrollbarWidth: "none" }}>

      {/* ── Profile Card ── */}
      <div
        className="rounded-2xl p-5 relative overflow-hidden"
        style={{
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.08)",
          backdropFilter: "blur(20px)",
        }}
      >
        {/* Top glow */}
        <div
          className="absolute inset-x-0 top-0 h-px"
          style={{ background: "linear-gradient(90deg, transparent, rgba(249,115,22,0.5), transparent)" }}
        />

        <div className="flex flex-col items-center gap-4">
          {/* Avatar */}
          <div className="relative">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-3xl"
              style={{
                background: "linear-gradient(135deg, #431407, #9a3412)",
                border: "2px solid rgba(249,115,22,0.4)",
                boxShadow: "0 0 24px rgba(249,115,22,0.15)",
              }}
            >
              {avatar}
            </div>
            {/* Online dot */}
            <div
              className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center"
              style={{ background: "#22c55e", borderColor: "#0d0b0a", boxShadow: "0 0 8px rgba(34,197,94,0.6)" }}
            />
          </div>

          {/* Name & badge */}
          <div className="text-center">
            <div
              className="font-orbitron"
              style={{ color: "#f97316", fontSize: 16, fontWeight: 800, letterSpacing: "0.06em", marginBottom: 6 }}
            >
              {username}
            </div>
            <div
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full"
              style={{
                background: "linear-gradient(90deg, rgba(249,115,22,0.15), rgba(234,88,12,0.1))",
                border: "1px solid rgba(249,115,22,0.25)",
              }}
            >
              <Trophy size={9} style={{ color: "#f97316" }} />
              <span style={{ color: "#fb923c", fontSize: 10, fontFamily: "Rajdhani, sans-serif", letterSpacing: "0.05em", fontWeight: 600 }}>
                {badge}
              </span>
            </div>
          </div>

          {/* Score */}
          <div className="text-center w-full py-3 rounded-xl" style={{ background: "rgba(255,255,255,0.03)" }}>
            <div
              className="font-orbitron"
              style={{
                color: "#ffffff",
                fontSize: 34,
                fontWeight: 900,
                letterSpacing: "0.02em",
                animation: scorePop ? "score-pop 0.4s ease" : undefined,
              }}
            >
              {score.toLocaleString()}
            </div>
            <div style={{ color: "#4b5563", fontSize: 9, fontFamily: "Rajdhani, sans-serif", letterSpacing: "0.12em", marginTop: 2 }}>
              BATTLE POINTS
            </div>
          </div>

          {/* Rank */}
          <div
            className="flex items-center gap-2 px-4 py-2 rounded-xl w-full justify-center"
            style={{ background: "rgba(245,158,11,0.07)", border: "1px solid rgba(245,158,11,0.18)" }}
          >
            <TrendingUp size={11} style={{ color: "#f59e0b" }} />
            <span style={{ color: "#f59e0b", fontSize: 11, fontFamily: "Orbitron, monospace", letterSpacing: "0.07em" }}>
              RANK #{rank} GLOBALLY
            </span>
          </div>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 gap-2">
        <StatPill icon={<Zap size={11} />} label="WINS" value={wins} accent="#f97316" />
        <StatPill icon={<Target size={11} />} label="STREAK" value={`${streak}🔥`} accent="#f59e0b" />
      </div>

      {/* ── Skills ── */}
      <div
        className="rounded-2xl p-4"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
      >
        <div style={{ color: "#6b7280", fontSize: 10, fontFamily: "Orbitron, monospace", letterSpacing: "0.1em", marginBottom: 16 }}>
          ROAST ABILITIES
        </div>
        <div className="flex flex-col gap-3.5">
          <SkillBar label="Savage Level"  value={87} color="#ef4444" />
          <SkillBar label="Wit Speed"     value={74} color="#f97316" />
          <SkillBar label="Crowd Appeal"  value={91} color="#f59e0b" />
          <SkillBar label="Recovery"      value={65} color="#fb923c" />
        </div>
      </div>

      {/* ── Badges ── */}
      <div
        className="rounded-2xl p-4"
        style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
      >
        <div style={{ color: "#6b7280", fontSize: 10, fontFamily: "Orbitron, monospace", letterSpacing: "0.1em", marginBottom: 12 }}>
          ACHIEVEMENTS
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { icon: "💀", label: "Savage" },
            { icon: "🔥", label: "On Fire" },
            { icon: "⚡", label: "Quick Wit" },
            { icon: "👑", label: "King" },
          ].map((a) => (
            <div
              key={a.label}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:scale-105 transition-transform cursor-default"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.07)" }}
            >
              <span style={{ fontSize: 12 }}>{a.icon}</span>
              <span style={{ color: "#9ca3af", fontSize: 10, fontFamily: "Rajdhani, sans-serif" }}>{a.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
