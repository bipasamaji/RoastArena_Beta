import { useEffect, useCallback, useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Link } from "react-router";
import { Swords, X, ArrowLeft } from "lucide-react";
import { useWS } from "../../../app/WSContext";
import type { Character } from "../../../types";
import { RA_COLORS, RA_FONTS, withAlpha } from "../../theme";
import { ROUTES } from "../../config";

interface Props {
  onCancel: () => void;
  onMatchFound: (battleId: string, yourCharacter?: Character, opponentCharacter?: Character) => void;
}

const FLAVORS = [
  "Scanning the arena for a worthy target...",
  "Checking their track record...",
  "Making sure they can actually take a hit...",
  "Pairing you with someone equally unbothered...",
  "Loading their weak spots...",
];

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
  { delay: 0,    alpha: 0.5  },
  { delay: 0.65, alpha: 0.35 },
  { delay: 1.3,  alpha: 0.2  },
  { delay: 1.95, alpha: 0.1  },
];

export function MatchmakingScreen({ onCancel, onMatchFound }: Props) {
  const [status, setStatus] = useState<"searching" | "found">("searching");
  const [flashVisible, setFlashVisible] = useState(false);
  const [battleId, setBattleId] = useState<string>("");
  const [elapsed, setElapsed] = useState(0);
  const [flavorIdx, setFlavorIdx] = useState(0);

  const { send, isConnected, subscribe, reconnect } = useWS();

  useEffect(() => {
    reconnect();
  }, [reconnect]);

  useEffect(() => {
    if (status !== "searching") return;
    const t1 = setInterval(() => setElapsed((s) => s + 1), 1000);
    const t2 = setInterval(() => setFlavorIdx((i) => (i + 1) % FLAVORS.length), 2400);
    return () => { clearInterval(t1); clearInterval(t2); };
  }, [status]);

  // Track whether we've sent find_match for this mount so we never double-send.
  const hasQueuedRef = useRef(false);
  // Keep a stable ref to onMatchFound to use in cleanup without stale closure.
  const onMatchFoundRef = useRef(onMatchFound);
  useEffect(() => { onMatchFoundRef.current = onMatchFound; }, [onMatchFound]);

  // Message handler — subscribe once, auto-cleans on unmount
  useEffect(() => {
    return subscribe((msg) => {
      if (msg.type === "match_found") {
        const bid = (msg.matchId || msg.battle_id || "") as string;
        const yourChar = msg.yourCharacter;
        const oppChar = msg.opponentCharacter;
        setBattleId(bid);
        setStatus("found");
        setFlashVisible(true);
        setTimeout(() => onMatchFoundRef.current(bid, yourChar, oppChar), 1200);
      }
    });
  }, [subscribe]);

  // Send find_match exactly once when connected and not already queued.
  useEffect(() => {
    if (!isConnected || hasQueuedRef.current || status !== "searching") return;
    hasQueuedRef.current = true;
    send({ type: "find_match" });
  }, [isConnected, status, send]);

  // On unmount: send cancel_queue if we sent find_match but didn't get a match yet.
  useEffect(() => {
    return () => {
      if (hasQueuedRef.current) {
        send({ type: "cancel_queue" });
      }
    };
  }, [send]);

  const handleCancel = useCallback(() => {
    // cancel_queue is sent by the unmount cleanup above when the screen unmounts.
    onCancel();
  }, [onCancel]);

  const pulseDuration = status === "found" ? 1.0 : 2.8;
  const m = Math.floor(elapsed / 60);
  const s = elapsed % 60;

  return (
    <motion.div
      key="matchmaking"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45 }}
      className="min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: RA_COLORS.bg, fontFamily: RA_FONTS.body }}
    >
      {/* Back to home — leaving here correctly cancels the queue via the
          unmount cleanup above (any unmount does, including navigation). */}
      {status === "searching" && (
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
      )}

      {/* Dot grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ backgroundImage: "radial-gradient(oklch(1 0 0 / 0.05) 1.6px, transparent 1.6px)", backgroundSize: "14px 14px" }}
      />

      {/* Flash overlay on match found */}
      <AnimatePresence>
        {flashVisible && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.35, 0] }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="absolute inset-0 pointer-events-none z-50"
            style={{ background: `radial-gradient(circle, ${withAlpha(RA_COLORS.pink, 0.6)} 0%, transparent 70%)` }}
          />
        )}
      </AnimatePresence>

      {/* Center animation container */}
      <div className="relative flex items-center justify-center" style={{ width: 320, height: 320 }}>
        <div
          className="absolute pointer-events-none"
          style={{ width: 220, height: 220, background: `radial-gradient(circle, ${withAlpha(RA_COLORS.pink, 0.1)} 0%, transparent 65%)`, filter: "blur(30px)" }}
        />
        {PULSE_RINGS.map((ring, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full"
            style={{ width: 140, height: 140, border: `1px solid ${withAlpha(RA_COLORS.pink, ring.alpha)}` }}
            animate={{ scale: [1, status === "found" ? 3.2 : 2.6], opacity: [0.75, 0] }}
            transition={{
              duration: pulseDuration,
              repeat: Infinity,
              delay: ring.delay * (status === "found" ? 0.4 : 1),
              ease: "easeOut",
            }}
          />
        ))}
        <motion.div
          className="absolute rounded-full"
          style={{ width: 200, height: 200, border: `1px solid ${withAlpha(RA_COLORS.pink, 0.08)}` }}
          animate={{ rotate: 360 }}
          transition={{ duration: status === "found" ? 0.8 : 3, repeat: Infinity, ease: "linear" }}
        >
          <div
            style={{
              position: "absolute", top: 0, left: "50%", width: 2, height: "50%",
              background: `linear-gradient(to bottom, ${withAlpha(RA_COLORS.pink, 0.7)}, transparent)`,
              transformOrigin: "bottom center", transform: "translateX(-50%)", borderRadius: 2,
            }}
          />
        </motion.div>
        <motion.div
          animate={status === "found" ? { y: [0, -4, 0], scale: [1, 1.08, 1] } : { y: [-5, 5, -5] }}
          transition={{ duration: status === "found" ? 0.6 : 4, repeat: Infinity, ease: "easeInOut" }}
          className="relative z-10 flex items-center justify-center rounded-full"
          style={{
            width: 96, height: 96,
            border: `3px solid ${status === "found" ? RA_COLORS.pink : withAlpha(RA_COLORS.pink, 0.5)}`,
            background: RA_COLORS.pink,
            boxShadow: status === "found" ? `0 0 60px ${withAlpha(RA_COLORS.pink, 0.5)}` : `0 0 30px ${withAlpha(RA_COLORS.pink, 0.25)}`,
            transition: "box-shadow 0.4s ease, border-color 0.4s ease",
          }}
        >
          <Swords style={{ width: 40, height: 40, color: RA_COLORS.cream }} />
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
              <h2 style={{ color: RA_COLORS.cream, fontFamily: RA_FONTS.display, fontSize: "1.4rem" }}>
                FINDING YOU A RIVAL<AnimatedDots />
              </h2>
              <AnimatePresence mode="wait">
                <motion.p
                  key={flavorIdx}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-2"
                  style={{ color: RA_COLORS.lime, fontFamily: RA_FONTS.mono, fontSize: "0.75rem" }}
                >
                  {FLAVORS[flavorIdx]}
                </motion.p>
              </AnimatePresence>
              <p className="mt-1" style={{ color: RA_COLORS.creamFaint, fontSize: "0.7rem" }}>
                Searching for {m}:{s.toString().padStart(2, "0")}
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
              <h2 style={{ color: RA_COLORS.pink, fontFamily: RA_FONTS.display, fontSize: "1.3rem" }}>
                MATCH FOUND!
              </h2>
              <p className="mt-2" style={{ color: RA_COLORS.creamFaint, fontSize: "0.7rem" }}>
                Battle ID: {battleId.slice(0, 8)}…
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Rules chips */}
      {status === "searching" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex gap-3 mt-8 flex-wrap justify-center"
        >
          {[
            { label: "TIMER", value: "3:00" },
            { label: "OPPONENT", value: "REAL / BOT" },
            { label: "JUDGED BY", value: "AI" },
          ].map((chip) => (
            <div
              key={chip.label}
              style={{
                border: `2px solid ${withAlpha(RA_COLORS.cream, 0.15)}`, borderRadius: 12,
                background: RA_COLORS.bgCard, padding: "10px 16px", textAlign: "center",
              }}
            >
              <div style={{ fontFamily: RA_FONTS.display, fontSize: 13, color: RA_COLORS.pink }}>{chip.value}</div>
              <div style={{ fontSize: 9, fontWeight: 700, color: RA_COLORS.creamFaint, marginTop: 2, letterSpacing: "0.08em" }}>{chip.label}</div>
            </div>
          ))}
        </motion.div>
      )}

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
          style={{ width: 6, height: 6, borderRadius: "50%", background: RA_COLORS.pink }}
        />
        <span style={{ color: RA_COLORS.creamFainter, fontSize: "0.65rem", letterSpacing: "0.15em", fontFamily: RA_FONTS.mono }}>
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
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleCancel}
            className="mt-10 flex items-center gap-2 uppercase"
            style={{
              padding: "12px 36px", borderRadius: 100, border: `3px solid ${withAlpha(RA_COLORS.cream, 0.4)}`,
              background: "transparent", color: RA_COLORS.creamDim, letterSpacing: "0.15em", fontSize: "0.7rem",
              fontWeight: 700, cursor: "pointer",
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
