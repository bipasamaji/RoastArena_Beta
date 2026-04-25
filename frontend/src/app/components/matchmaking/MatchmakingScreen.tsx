import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Swords, X, Radio } from "lucide-react";

interface Props {
  onCancel: () => void;
  onMatchFound: () => void;
}

function AnimatedDots() {
  return (
    <span style={{ display: "inline-flex", gap: 2, marginLeft: 2 }}>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          animate={{ opacity: [0.2, 1, 0.2] }}
          transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.25, ease: "easeInOut" }}
        >
          .
        </motion.span>
      ))}
    </span>
  );
}

const PULSE_RINGS = [
  { delay: 0, borderColor: "rgba(0,240,255,0.5)" },
  { delay: 0.65, borderColor: "rgba(0,240,255,0.35)" },
  { delay: 1.3, borderColor: "rgba(0,240,255,0.2)" },
  { delay: 1.95, borderColor: "rgba(0,240,255,0.1)" },
];

export function MatchmakingScreen({ onCancel, onMatchFound }: Props) {
  const [status, setStatus] = useState<"searching" | "found">("searching");
  const [flashVisible, setFlashVisible] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => {
      setStatus("found");
    }, 4000);
    const t2 = setTimeout(() => {
      setFlashVisible(true);
    }, 4500);
    const t3 = setTimeout(() => {
      onMatchFound();
    }, 5200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onMatchFound]);

  const pulseDuration = status === "found" ? 1.0 : 2.8;

  return (
    <motion.div
      key="matchmaking"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45 }}
      className="min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: "#0e0e10", fontFamily: "'Poppins', 'Inter', sans-serif" }}
    >
      {/* Dot grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Flash overlay on match found */}
      <AnimatePresence>
        {flashVisible && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.35, 0] }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="absolute inset-0 pointer-events-none z-50"
            style={{ background: "radial-gradient(circle, rgba(0,240,255,0.6) 0%, transparent 70%)" }}
          />
        )}
      </AnimatePresence>

      {/* Center animation container */}
      <div
        className="relative flex items-center justify-center"
        style={{ width: 320, height: 320 }}
      >
        {/* Background ambient glow */}
        <div
          className="absolute pointer-events-none"
          style={{
            width: 220,
            height: 220,
            background:
              "radial-gradient(circle, rgba(0,240,255,0.1) 0%, transparent 65%)",
            filter: "blur(30px)",
          }}
        />

        {/* Pulsing rings */}
        {PULSE_RINGS.map((ring, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{
              width: 140,
              height: 140,
              border: `1px solid ${ring.borderColor}`,
            }}
            animate={{
              scale: [1, status === "found" ? 3.2 : 2.6],
              opacity: [0.75, 0],
            }}
            transition={{
              duration: pulseDuration,
              repeat: Infinity,
              delay: ring.delay * (status === "found" ? 0.4 : 1),
              ease: "easeOut",
            }}
          />
        ))}

        {/* Radar sweep arc */}
        <motion.div
          className="absolute rounded-full"
          style={{
            width: 200,
            height: 200,
            border: "1px solid rgba(0,240,255,0.08)",
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: status === "found" ? 0.8 : 3, repeat: Infinity, ease: "linear" }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: "50%",
              width: 2,
              height: "50%",
              background:
                "linear-gradient(to bottom, rgba(0,240,255,0.7), transparent)",
              transformOrigin: "bottom center",
              transform: "translateX(-50%)",
              borderRadius: 2,
            }}
          />
        </motion.div>

        {/* Center icon */}
        <motion.div
          animate={
            status === "found"
              ? { y: [0, -4, 0], scale: [1, 1.08, 1] }
              : { y: [-5, 5, -5] }
          }
          transition={{
            duration: status === "found" ? 0.6 : 4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="relative z-10 flex items-center justify-center rounded-full"
          style={{
            width: 96,
            height: 96,
            border: `1px solid ${status === "found" ? "rgba(0,240,255,0.7)" : "rgba(0,240,255,0.4)"}`,
            background: "rgba(0,240,255,0.05)",
            boxShadow:
              status === "found"
                ? "0 0 60px rgba(0,240,255,0.5), inset 0 0 30px rgba(0,240,255,0.1)"
                : "0 0 30px rgba(0,240,255,0.18), inset 0 0 20px rgba(0,240,255,0.05)",
            transition: "box-shadow 0.4s ease, border-color 0.4s ease",
          }}
        >
          <Swords
            style={{
              width: 40,
              height: 40,
              color: "#00f0ff",
              filter: status === "found" ? "drop-shadow(0 0 8px rgba(0,240,255,0.8))" : "none",
              transition: "filter 0.4s ease",
            }}
          />
        </motion.div>
      </div>

      {/* Status text */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.6 }}
        className="text-center mt-6"
      >
        <AnimatePresence mode="wait">
          {status === "searching" ? (
            <motion.div
              key="searching-text"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
            >
              <h2
                style={{
                  color: "#ffffff",
                  letterSpacing: "0.18em",
                  fontSize: "1.05rem",
                  fontWeight: 500,
                }}
              >
                Searching for Opponent
                <AnimatedDots />
              </h2>
              <p
                className="mt-2"
                style={{
                  color: "rgba(255,255,255,0.3)",
                  letterSpacing: "0.12em",
                  fontSize: "0.7rem",
                  fontWeight: 300,
                }}
              >
                Connecting players in real time
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="found-text"
              initial={{ opacity: 0, scale: 0.85, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, type: "spring", bounce: 0.3 }}
            >
              <h2
                style={{
                  color: "#00f0ff",
                  letterSpacing: "0.22em",
                  fontSize: "1.1rem",
                  fontWeight: 600,
                  textShadow: "0 0 20px rgba(0,240,255,0.6)",
                }}
              >
                MATCH FOUND!
              </h2>
              <p
                className="mt-2"
                style={{
                  color: "rgba(255,255,255,0.4)",
                  letterSpacing: "0.12em",
                  fontSize: "0.7rem",
                }}
              >
                Preparing the arena
                <AnimatedDots />
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Live indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="flex items-center gap-2 mt-6"
      >
        <motion.div
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          style={{ width: 6, height: 6, borderRadius: "50%", background: "#00f0ff" }}
        />
        <span
          style={{
            color: "rgba(255,255,255,0.25)",
            fontSize: "0.65rem",
            letterSpacing: "0.15em",
          }}
        >
          LIVE MATCHMAKING
        </span>
      </motion.div>

      {/* Cancel button */}
      <AnimatePresence>
        {status === "searching" && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ delay: 0.5 }}
            whileHover={{
              scale: 1.03,
              borderColor: "rgba(255,255,255,0.2)",
              color: "rgba(255,255,255,0.65)",
            }}
            whileTap={{ scale: 0.97 }}
            onClick={onCancel}
            className="mt-14 flex items-center gap-2 uppercase"
            style={{
              padding: "12px 36px",
              borderRadius: 100,
              border: "1px solid rgba(255,255,255,0.08)",
              background: "rgba(255,255,255,0.02)",
              color: "rgba(255,255,255,0.35)",
              letterSpacing: "0.2em",
              fontSize: "0.7rem",
              fontWeight: 400,
              cursor: "pointer",
              transition: "border-color 0.2s, color 0.2s",
            }}
          >
            <X style={{ width: 13, height: 13 }} />
            Cancel Search
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
