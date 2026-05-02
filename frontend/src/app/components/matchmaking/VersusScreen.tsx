import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Star, Zap, Shield } from "lucide-react";

interface Player {
  name: string;
  rating: number;
  avatar: string;
  tag: string;
  wins: number;
}

const PLAYER_LEFT: Player = {
  name: "RoastKing",
  rating: 2847,
  avatar:
    "https://images.unsplash.com/photo-1658797505545-9c7b6be1ab9d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx5b3VuZyUyMG1hbiUyMHBvcnRyYWl0JTIwZGFyayUyMGJhY2tncm91bmR8ZW58MXx8fHwxNzc3MDU4ODk2fDA&ixlib=rb-4.1.0&q=80&w=400",
  tag: "CHALLENGER",
  wins: 142,
};

const PLAYER_RIGHT: Player = {
  name: "WordSlayer",
  rating: 3102,
  avatar:
    "https://images.unsplash.com/photo-1660057873647-882398b8ec1f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx5b3VuZyUyMHdvbWFuJTIwcG9ydHJhaXQlMjBkYXJrJTIwYmFja2dyb3VuZHxlbnwxfHx8fDE3NzcwNTg4OTZ8MA&ixlib=rb-4.1.0&q=80&w=400",
  tag: "RANKED #4",
  wins: 231,
};

interface PlayerCardProps {
  player: Player;
  accentColor: string;
  side: "left" | "right";
}

function PlayerCard({ player, accentColor, side }: PlayerCardProps) {
  return (
    <div className="flex flex-col items-center" style={{ gap: 20 }}>
      {/* Rating badge — top */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: side === "left" ? 0.9 : 1.1, duration: 0.5 }}
        className="flex items-center gap-1 px-3 py-1 rounded-full"
        style={{
          border: `1px solid ${accentColor}40`,
          background: `${accentColor}10`,
        }}
      >
        <Star
          style={{ width: 11, height: 11, color: accentColor, fill: accentColor }}
        />
        <span
          style={{
            color: accentColor,
            fontSize: "0.7rem",
            fontWeight: 600,
            letterSpacing: "0.08em",
          }}
        >
          {player.rating.toLocaleString()} ELO
        </span>
      </motion.div>

      {/* Avatar */}
      <div className="relative">
        {/* Outer glow ring */}
        <motion.div
          animate={{
            boxShadow: [
              `0 0 20px ${accentColor}40`,
              `0 0 45px ${accentColor}70`,
              `0 0 20px ${accentColor}40`,
            ],
          }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: -4,
            border: `2px solid ${accentColor}60`,
            borderRadius: "50%",
          }}
        />
        {/* Soft glow blob behind avatar */}
        <div
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: -16,
            background: `radial-gradient(circle, ${accentColor}25 0%, transparent 70%)`,
            filter: "blur(12px)",
          }}
        />
        {/* Avatar image */}
        <div
          className="relative overflow-hidden rounded-full"
          style={{
            width: 130,
            height: 130,
            border: `2px solid ${accentColor}80`,
            boxShadow: `0 0 0 1px ${accentColor}20`,
          }}
        >
          <img
            src={player.avatar}
            alt={player.name}
            className="w-full h-full"
            style={{ objectFit: "cover", objectPosition: "center top" }}
          />
          {/* Overlay gradient */}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to bottom, transparent 60%, ${accentColor}18)`,
            }}
          />
        </div>
      </div>

      {/* Name */}
      <div className="text-center" style={{ gap: 6, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <h3
          style={{
            color: "#ffffff",
            fontSize: "1.15rem",
            fontWeight: 600,
            letterSpacing: "0.06em",
            fontFamily: "'Poppins', sans-serif",
          }}
        >
          {player.name}
        </h3>
        <div className="flex items-center gap-3">
          <div
            className="flex items-center gap-1"
            style={{ color: "rgba(255,255,255,0.35)", fontSize: "0.68rem" }}
          >
            <Zap style={{ width: 11, height: 11, color: accentColor }} />
            <span style={{ letterSpacing: "0.06em" }}>{player.wins} wins</span>
          </div>
        </div>
      </div>

      {/* Tag badge */}
      <div
        className="uppercase"
        style={{
          padding: "5px 14px",
          borderRadius: 100,
          border: `1px solid ${accentColor}35`,
          background: `${accentColor}08`,
          color: accentColor,
          fontSize: "0.6rem",
          fontWeight: 600,
          letterSpacing: "0.2em",
        }}
      >
        {player.tag}
      </div>
    </div>
  );
}

interface Props {
  onComplete: () => void;
  battleId?: string;
}


export function VersusScreen({ onComplete, battleId = "" }: Props) {
  const [count, setCount] = useState(3);
  const [phase, setPhase] = useState<"countdown" | "fight" | "done">("countdown");

  useEffect(() => {
    const interval = setInterval(() => {
      setCount((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setPhase("fight");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (phase === "fight") {
      const t = setTimeout(() => {
        setPhase("done");
        setTimeout(onComplete, 600);
      }, 1800);
      return () => clearTimeout(t);
    }
  }, [phase, onComplete]);

  return (
    <motion.div
      key="versus"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: "#0e0e10", fontFamily: "'Poppins', 'Inter', sans-serif" }}
    >
      {/* Dot grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Left ambient glow */}
      <motion.div
        initial={{ opacity: 0, x: -80 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        className="absolute left-0 top-1/2 pointer-events-none"
        style={{
          transform: "translateY(-50%)",
          width: 500,
          height: 500,
          background:
            "radial-gradient(circle, rgba(0,240,255,0.1) 0%, transparent 65%)",
          filter: "blur(50px)",
        }}
      />
      {/* Right ambient glow */}
      <motion.div
        initial={{ opacity: 0, x: 80 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        className="absolute right-0 top-1/2 pointer-events-none"
        style={{
          transform: "translateY(-50%)",
          width: 500,
          height: 500,
          background:
            "radial-gradient(circle, rgba(255,0,110,0.1) 0%, transparent 65%)",
          filter: "blur(50px)",
        }}
      />

      {/* Horizontal divider lines */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 0.6, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="absolute pointer-events-none"
        style={{
          top: "50%",
          left: "10%",
          right: "10%",
          height: 1,
          background:
            "linear-gradient(to right, transparent, rgba(0,240,255,0.15) 30%, rgba(255,0,110,0.15) 70%, transparent)",
          transformOrigin: "center",
        }}
      />

      {/* MATCH FOUND label */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="absolute top-12 flex items-center gap-3"
      >
        <motion.div
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
          style={{ width: 6, height: 6, borderRadius: "50%", background: "#00f0ff" }}
        />
        <span
          style={{
            color: "rgba(255,255,255,0.3)",
            fontSize: "0.65rem",
            letterSpacing: "0.25em",
            fontWeight: 400,
          }}
        >
          MATCH FOUND — BATTLE COMMENCING
        </span>
        <motion.div
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1, repeat: Infinity, delay: 0.5 }}
          style={{ width: 6, height: 6, borderRadius: "50%", background: "#ff006e" }}
        />
      </motion.div>

      {/* Main row: Player1 | VS+Countdown | Player2 */}
      <div
        className="relative flex items-center w-full max-w-4xl px-8"
        style={{ gap: 40, justifyContent: "center" }}
      >
        {/* Player 1 — left */}
        <motion.div
          initial={{ x: -180, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          style={{ flex: 1, display: "flex", justifyContent: "flex-end" }}
        >
          <PlayerCard player={PLAYER_LEFT} accentColor="#00f0ff" side="left" />
        </motion.div>

        {/* VS + Countdown center */}
        <div
          className="flex flex-col items-center"
          style={{ gap: 16, minWidth: 120 }}
        >
          {/* VS text */}
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              delay: 0.55,
              duration: 0.7,
              type: "spring",
              bounce: 0.45,
            }}
            className="flex items-center justify-center"
          >
            <span
              style={{
                color: "#ffffff",
                fontSize: "3.5rem",
                fontWeight: 900,
                letterSpacing: "-0.02em",
                fontFamily: "'Poppins', sans-serif",
                lineHeight: 1,
                textShadow:
                  "0 0 40px rgba(255,255,255,0.2), 0 0 80px rgba(255,255,255,0.08)",
              }}
            >
              VS
            </span>
          </motion.div>

          {/* Countdown */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9 }}
            className="text-center"
            style={{ minHeight: 72 }}
          >
            <AnimatePresence mode="wait">
              {phase === "countdown" && (
                <motion.div
                  key="countdown"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center"
                  style={{ gap: 6 }}
                >
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={count}
                      initial={{ scale: 1.6, opacity: 0, y: -10 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      exit={{ scale: 0.6, opacity: 0, y: 10 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      style={{
                        display: "block",
                        color: "#00f0ff",
                        fontSize: "2.6rem",
                        fontWeight: 700,
                        textShadow: "0 0 20px rgba(0,240,255,0.7)",
                        fontFamily: "'Poppins', sans-serif",
                        lineHeight: 1,
                      }}
                    >
                      {count}
                    </motion.span>
                  </AnimatePresence>
                  <span
                    style={{
                      color: "rgba(255,255,255,0.28)",
                      fontSize: "0.62rem",
                      letterSpacing: "0.2em",
                      fontWeight: 400,
                    }}
                  >
                    STARTING IN
                  </span>
                </motion.div>
              )}

              {phase === "fight" && (
                <motion.div
                  key="fight"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: [0.5, 1.2, 1], opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col items-center"
                  style={{ gap: 8 }}
                >
                  <span
                    style={{
                      color: "#00f0ff",
                      fontSize: "1.5rem",
                      fontWeight: 800,
                      letterSpacing: "0.18em",
                      textShadow:
                        "0 0 20px rgba(0,240,255,0.9), 0 0 50px rgba(0,240,255,0.4)",
                      fontFamily: "'Poppins', sans-serif",
                    }}
                  >
                    FIGHT!
                  </span>
                  {/* Fight burst rings */}
                  <div className="relative flex items-center justify-center" style={{ width: 60, height: 60 }}>
                    {[0, 0.1, 0.2].map((delay, i) => (
                      <motion.div
                        key={i}
                        className="absolute rounded-full"
                        style={{ width: 30, height: 30, border: "1px solid rgba(0,240,255,0.5)" }}
                        animate={{ scale: [1, 3], opacity: [0.7, 0] }}
                        transition={{ duration: 0.8, delay, ease: "easeOut" }}
                      />
                    ))}
                    <Zap style={{ width: 20, height: 20, color: "#00f0ff" }} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Player 2 — right */}
        <motion.div
          initial={{ x: 180, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          style={{ flex: 1, display: "flex", justifyContent: "flex-start" }}
        >
          <PlayerCard player={PLAYER_RIGHT} accentColor="#ff006e" side="right" />
        </motion.div>
      </div>

      {/* Bottom flavor text */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="absolute bottom-10 text-center"
      >
        <p
          style={{
            color: "rgba(255,255,255,0.15)",
            fontSize: "0.62rem",
            letterSpacing: "0.18em",
          }}
        >
          ROAST RESPONSIBLY · MAY THE BEST TONGUE WIN
        </p>
      </motion.div>
    </motion.div>
  );
}
