import { motion } from "motion/react";
import { Link } from "react-router";
import { Zap, Users, Trophy, Flame, ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { getArenaStats, getLeaderboard } from "../../../services/api";
import { RA_COLORS, RA_FONTS, withAlpha } from "../../theme";
import { RoastLogo } from "../../../components/RoastLogo/RoastLogo";
import { ROUTES } from "../../config";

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
      style={{ background: RA_COLORS.bg, fontFamily: RA_FONTS.body }}
    >
      {/* Back to home */}
      <Link
        to={ROUTES.HOME}
        className="absolute top-6 left-6 flex items-center gap-2 hover:scale-105 transition-transform"
        style={{
          zIndex: 10, padding: "9px 16px", borderRadius: 999,
          border: `2px solid ${withAlpha(RA_COLORS.cream, 0.25)}`,
          color: RA_COLORS.creamDim, fontSize: 12.5, fontWeight: 700,
          textDecoration: "none",
        }}
      >
        <ArrowLeft size={14} /> Home
      </Link>

      {/* Dot grid background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(oklch(1 0 0 / 0.05) 1.6px, transparent 1.6px)",
          backgroundSize: "14px 14px",
        }}
      />

      {/* Ambient glow blobs */}
      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        style={{
          width: 600,
          height: 600,
          background: `radial-gradient(circle, ${withAlpha(RA_COLORS.pink, 0.12)} 0%, transparent 65%)`,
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
              background: `radial-gradient(circle, ${withAlpha(RA_COLORS.pink, 0.3)} 0%, transparent 70%)`,
              filter: "blur(12px)",
            }}
          />
          <RoastLogo size={80} showWordmark={false} />
        </div>

        {/* App name */}
        <div className="text-center">
          <h1
            style={{
              color: RA_COLORS.cream,
              letterSpacing: "0.1em",
              fontSize: "2.4rem",
              fontFamily: RA_FONTS.display,
              lineHeight: 1,
            }}
          >
            ROAST<span style={{ color: RA_COLORS.pink }}>ARENA</span>
          </h1>
          <p
            className="mt-3"
            style={{
              color: RA_COLORS.creamFaint,
              letterSpacing: "0.22em",
              fontSize: "0.7rem",
              fontFamily: RA_FONTS.mono,
              fontWeight: 700,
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
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={onPlay}
          className="relative flex items-center gap-3 uppercase"
          style={{
            padding: "18px 56px",
            borderRadius: 100,
            border: `4px solid ${RA_COLORS.cream}`,
            background: RA_COLORS.pink,
            color: RA_COLORS.cream,
            letterSpacing: "0.15em",
            fontSize: "0.85rem",
            fontFamily: RA_FONTS.display,
            boxShadow: `6px 6px 0 ${RA_COLORS.lime}`,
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
              <Icon style={{ width: 14, height: 14, color: RA_COLORS.lime }} />
              <span style={{ color: RA_COLORS.cream, fontSize: "1rem", fontWeight: 700 }}>{stat.value}</span>
              <span style={{ color: RA_COLORS.creamFainter, fontSize: "0.65rem", letterSpacing: "0.12em", fontFamily: RA_FONTS.mono }}>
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
        style={{ color: withAlpha(RA_COLORS.cream, 0.15), fontSize: "0.65rem", letterSpacing: "0.15em", fontFamily: RA_FONTS.mono }}
      >
        SZN 1 ACTIVE
      </motion.p>
    </motion.div>
  );
}
