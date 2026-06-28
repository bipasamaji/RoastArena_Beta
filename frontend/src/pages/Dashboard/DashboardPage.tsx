import React, { useState, useEffect } from "react";
import { ProfileHeader } from "./components/ProfileHeader";
import { StatCard } from "./components/StatCard";
import { GridBackground } from "../../features/home";
import { Header } from "../../components/layout/Header";

// Matches backend User.go properties
interface UserProfile {
  id: string;
  alias: string;
  elo: number;
  wins: number;
  losses: number;
  totalBattles: number;
  winStreak: number;
  title: string;
  verified: boolean;
  createdAt: string;
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setTimeout(() => {
      setProfile({
        id: "d9b2d63d-a233-4123-8478-3a1ec2eeebbb",
        alias: "RoastMaster99",
        elo: 1450,
        wins: 42,
        losses: 15,
        totalBattles: 57,
        winStreak: 4,
        title: "Savage Roaster",
        verified: true,
        createdAt: "2023-11-20T10:00:00Z",
      });
      setLoading(false);
    }, 500);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-black">
        <div className="text-white text-xl animate-pulse">Loading profile...</div>
      </div>
    );
  }

  if (!profile) return null;

  const winRate =
    profile.totalBattles > 0
      ? ((profile.wins / profile.totalBattles) * 100).toFixed(1)
      : "0.0";

  const joinDate = new Date(profile.createdAt).toLocaleDateString("en-US", {
    month: "numeric",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden relative">
      <GridBackground />
      <Header />

      {/* Ambient glow — bottom-left warm orb */}
      <div
        className="pointer-events-none absolute -left-40 top-20 h-[500px] w-[500px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(180,50,10,0.28), transparent 70%)",
        }}
      />

      <main className="relative z-10 pt-28 pb-20 px-6">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* ── Profile Header Card ── */}
          <div
            className="relative flex items-center justify-between gap-6 p-7 rounded-2xl border border-white/10 overflow-hidden"
            style={{ background: "rgba(20,12,8,0.85)" }}
          >
            {/* top orange accent line */}
            <div
              className="absolute top-0 left-0 right-0 h-[2px]"
              style={{
                background:
                  "linear-gradient(90deg, #f97316 0%, #dc2626 60%, transparent 100%)",
              }}
            />

            {/* Left: avatar + info */}
            <div className="flex items-center gap-5">
              {/* Avatar */}
              <div className="relative shrink-0">
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-black text-white"
                  style={{
                    background:
                      "linear-gradient(135deg, #f97316 0%, #c2410c 100%)",
                    boxShadow: "0 0 0 2px rgba(249,115,22,0.35)",
                  }}
                >
                  {profile.alias.charAt(0).toUpperCase()}
                </div>
              </div>

              {/* Name + meta */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold tracking-tight">
                    {profile.alias}
                  </span>
                  {profile.verified && (
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center"
                      style={{ background: "#3b82f6" }}
                    >
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 10 10"
                        fill="none"
                      >
                        <path
                          d="M2 5l2 2 4-4"
                          stroke="#fff"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span
                    className="px-3 py-1 rounded-full text-xs font-semibold"
                    style={{
                      background: "rgba(249,115,22,0.12)",
                      border: "0.5px solid rgba(249,115,22,0.35)",
                      color: "#fb923c",
                    }}
                  >
                    🏆 {profile.title}
                  </span>
                  <span className="text-sm text-white/40">
                    Member since {joinDate}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Find Match button */}
            <button
              className="shrink-0 px-6 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors hover:bg-white/20"
              style={{
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.18)",
              }}
            >
              Find Match
            </button>
          </div>

          {/* ── Stat Cards ── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {/* ELO — highlighted */}
            <div
              className="relative flex flex-col gap-3 p-5 rounded-xl overflow-hidden"
              style={{
                background: "rgba(20,12,8,0.85)",
                border: "1px solid rgba(249,115,22,0.45)",
              }}
            >
              <div
                className="absolute top-0 left-0 right-0 h-[2px]"
                style={{
                  background:
                    "linear-gradient(90deg, #f97316, #dc2626, transparent)",
                }}
              />
              <span className="text-[10px] font-bold tracking-widest text-white/40 uppercase">
                Current ELO
              </span>
              <span
                className="text-3xl font-bold"
                style={{ color: "#f97316" }}
              >
                {profile.elo}
              </span>
            </div>

            {[
              { label: "Win Streak", value: `🔥 ${profile.winStreak}` },
              { label: "Win Rate", value: `${winRate}%` },
              { label: "Total Battles", value: String(profile.totalBattles) },
            ].map(({ label, value }) => (
              <div
                key={label}
                className="flex flex-col gap-3 p-5 rounded-xl"
                style={{
                  background: "rgba(20,12,8,0.85)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <span className="text-[10px] font-bold tracking-widest text-white/40 uppercase">
                  {label}
                </span>
                <span className="text-3xl font-bold text-white">{value}</span>
              </div>
            ))}
          </div>

          {/* ── Battle History Overview ── */}
          <div
            className="relative p-7 rounded-2xl border border-white/10 overflow-hidden"
            style={{ background: "rgba(20,12,8,0.85)" }}
          >
            {/* top orange accent line */}
            <div
              className="absolute top-0 left-0 right-0 h-[2px]"
              style={{
                background:
                  "linear-gradient(90deg, #f97316 0%, #dc2626 50%, transparent 100%)",
              }}
            />

            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              🔥 Battle History Overview
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Wins */}
              <div
                className="flex flex-col gap-2 p-6 rounded-xl"
                style={{
                  background: "rgba(22,163,74,0.07)",
                  border: "1px solid rgba(22,163,74,0.22)",
                }}
              >
                <span
                  className="text-xs font-bold tracking-widest uppercase"
                  style={{ color: "rgba(74,222,128,0.7)" }}
                >
                  Total Wins
                </span>
                <span
                  className="text-5xl font-black"
                  style={{ color: "#4ade80" }}
                >
                  {profile.wins}
                </span>
              </div>

              {/* Losses */}
              <div
                className="flex flex-col gap-2 p-6 rounded-xl"
                style={{
                  background: "rgba(220,38,38,0.07)",
                  border: "1px solid rgba(220,38,38,0.22)",
                }}
              >
                <span
                  className="text-xs font-bold tracking-widest uppercase"
                  style={{ color: "rgba(248,113,113,0.7)" }}
                >
                  Total Losses
                </span>
                <span
                  className="text-5xl font-black"
                  style={{ color: "#f87171" }}
                >
                  {profile.losses}
                </span>
              </div>
            </div>
          </div>

          {/* ── Win Rate Bar — separate section ── */}
          <div>
            <div className="flex items-center justify-between text-sm text-white/50 mb-2">
              <span>Overall win rate</span>
              <span style={{ color: "#f97316" }}>{winRate}%</span>
            </div>
            <div
              className="h-2 rounded-full overflow-hidden"
              style={{ background: "rgba(255,255,255,0.1)" }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${winRate}%`,
                  background: "linear-gradient(90deg, #f97316, #ef4444)",
                }}
              />
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}