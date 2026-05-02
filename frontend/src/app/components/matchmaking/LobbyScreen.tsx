import { motion } from "motion/react";
import { Swords, Zap, Users, Trophy, Flame } from "lucide-react";
import { useEffect, useState } from "react";
import { getArenaStats, getLeaderboard } from "../../../services/api";

interface Props {
  onPlay: () => void;
}



export function LobbyScreen({ onPlay }: Props) {
  const [onlineCount, setOnlineCount] = useState<string>("—");
  const [liveBattles, setLiveBattles] = useState<string>("—");
  const [topRoaster, setTopRoaster] = useState<string>("—");

  useEffect(() => {
    getArenaStats()
      .then((s) => {
        setOnlineCount(s.online_users.toLocaleString());
        setLiveBattles(s.live_battles.toLocaleString());
      })
      .catch(() => {/* silently fail */});

    getLeaderboard(1)
      .then((res) => {
        if (res.leaderboard?.[0]) setTopRoaster(res.leaderboard[0].alias);
      })
      .catch(() => {});
  }, []);

  const stats = [
    { label: "Online Now",    value: onlineCount, icon: Users  },
    { label: "Live Battles",  value: liveBattles,  icon: Flame  },
    { label: "Top Roaster",   value: topRoaster,   icon: Trophy },
  ];

  return (

    <motion.div
      key="lobby"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: "#0e0e10", fontFamily: "'Poppins', 'Inter', sans-serif" }}
    >
      {/* Dot grid background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Ambient glow blobs */}
      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        style={{
          width: 600,
          height: 600,
          background:
            "radial-gradient(circle, rgba(0,240,255,0.06) 0%, transparent 65%)",
          filter: "blur(40px)",
        }}
      />

      {/* Logo + hero */}
      <motion.div
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex flex-col items-center gap-6 mb-16"
      >
        {/* Icon badge */}
        <div className="relative flex items-center justify-center">
          <motion.div
            animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.7, 0.4] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="absolute rounded-full"
            style={{
              width: 110,
              height: 110,
              background: "radial-gradient(circle, rgba(0,240,255,0.25) 0%, transparent 70%)",
              filter: "blur(12px)",
            }}
          />
          <div
            className="relative flex items-center justify-center rounded-full"
            style={{
              width: 80,
              height: 80,
              border: "1px solid rgba(0,240,255,0.35)",
              background:
                "linear-gradient(135deg, rgba(0,240,255,0.08), rgba(0,240,255,0.02))",
              boxShadow:
                "0 0 30px rgba(0,240,255,0.15), inset 0 0 20px rgba(0,240,255,0.04)",
            }}
          >
            <Swords
              style={{ color: "#00f0ff", width: 36, height: 36 }}
            />
          </div>
        </div>

        {/* App name */}
        <div className="text-center">
          <h1
            style={{
              color: "#ffffff",
              letterSpacing: "0.35em",
              fontSize: "2.8rem",
              fontWeight: 700,
              fontFamily: "'Poppins', sans-serif",
              lineHeight: 1,
            }}
          >
            ROAST
            <span style={{ color: "#00f0ff", textShadow: "0 0 20px rgba(0,240,255,0.5)" }}>
              DUEL
            </span>
          </h1>
          <p
            className="mt-3"
            style={{
              color: "rgba(255,255,255,0.35)",
              letterSpacing: "0.22em",
              fontSize: "0.7rem",
              fontWeight: 400,
            }}
          >
            BATTLE WITH WORDS · WIN WITH WIT
          </p>
        </div>
      </motion.div>

      {/* Find match button */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <motion.button
          whileHover={{
            scale: 1.04,
            boxShadow: "0 0 50px rgba(0,240,255,0.3), 0 0 100px rgba(0,240,255,0.1)",
          }}
          whileTap={{ scale: 0.97 }}
          onClick={onPlay}
          className="relative flex items-center gap-3 uppercase"
          style={{
            padding: "18px 56px",
            borderRadius: 100,
            border: "1px solid rgba(0,240,255,0.45)",
            background:
              "linear-gradient(135deg, rgba(0,240,255,0.12), rgba(0,240,255,0.04))",
            color: "#00f0ff",
            letterSpacing: "0.3em",
            fontSize: "0.8rem",
            fontWeight: 600,
            fontFamily: "'Poppins', sans-serif",
            boxShadow: "0 0 30px rgba(0,240,255,0.12)",
            cursor: "pointer",
          }}
        >
          <Zap style={{ width: 16, height: 16 }} />
          Find a Match
        </motion.button>
      </motion.div>

      {/* Stats row */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55, duration: 0.6 }}
        className="flex gap-12 mt-14"
      >
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 + i * 0.1 }}
              className="flex flex-col items-center gap-2"
            >
              <Icon
                style={{ width: 14, height: 14, color: "rgba(0,240,255,0.5)" }}
              />
              <span
                style={{
                  color: "#ffffff",
                  fontSize: "1rem",
                  fontWeight: 500,
                }}
              >
                {stat.value}
              </span>
              <span
                style={{
                  color: "rgba(255,255,255,0.28)",
                  fontSize: "0.65rem",
                  letterSpacing: "0.12em",
                  fontWeight: 400,
                }}
              >
                {stat.label.toUpperCase()}
              </span>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Bottom tagline */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9 }}
        className="absolute bottom-8"
        style={{
          color: "rgba(255,255,255,0.15)",
          fontSize: "0.65rem",
          letterSpacing: "0.15em",
        }}
      >
        v1.0 · SEASON 1 ACTIVE
      </motion.p>
    </motion.div>
  );
}
