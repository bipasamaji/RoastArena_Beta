import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Zap } from "lucide-react";
import type { Character } from "../../../types";
import { RA_COLORS, RA_FONTS, withAlpha } from "../../theme";
import { getCharacterEmoji } from "../../characterEmoji";
import { useIsMobile } from "../ui/use-mobile";

interface Props {
  onComplete: () => void;
  battleId?: string;
  yourCharacter?: Character;
  opponentCharacter?: Character;
}

const DEFAULT_CHAR_LEFT: Character = {
  name: "Batman",
  description: "The billionaire vigilante who dresses like a giant bat instead of going to therapy.",
  roastTraits: [
    "Spends billions on bat-themed toys instead of fixing Gotham.",
    "Raspy, deep voice sounds like he's gargling gravel.",
    "Lives in a damp cave with bats, very antisocial.",
    "Refuses to go to therapy, prefers to punch clowns.",
  ]
};

const DEFAULT_CHAR_RIGHT: Character = {
  name: "Iron Man",
  description: "The arrogant billionaire Tony Stark who built a suit to hide his daddy issues.",
  roastTraits: [
    "Arrogant egoist who put his own name on a skyscraper.",
    "Accidentally created a genocidal AI (Ultron) because he was bored.",
    "Needs a computerized assistant to tell him how to fly.",
    "Blew up his own mansion by giving his address to terrorists.",
  ]
};

interface CharacterCardProps {
  character: Character;
  accentColor: string;
  side: "left" | "right";
  // Phone layout: the two cards stack instead of sitting side by side, so each
  // one has to give up height (smaller avatar, shorter trait list, tighter
  // padding) for both plus the VS block to fit a phone screen without the
  // bottom card being cut off.
  compact?: boolean;
}

function CharacterCard({ character, accentColor, side, compact = false }: CharacterCardProps) {
  const emoji = getCharacterEmoji(character.name);
  const avatarSize = compact ? 64 : 100;
  return (
    <div
      className="flex flex-col items-center rounded-3xl"
      style={{
        gap: compact ? 10 : 16,
        padding: compact ? 16 : 24,
        width: "100%",
        maxWidth: 320,
        background: RA_COLORS.bgCard,
        border: `3px solid ${withAlpha(accentColor, 0.5)}`,
        boxShadow: `${compact ? 5 : 8}px ${compact ? 5 : 8}px 0 ${withAlpha(accentColor, 0.6)}`,
      }}
    >
      {/* Label */}
      <span
        style={{
          color: accentColor,
          fontSize: "0.65rem",
          fontWeight: 700,
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          fontFamily: RA_FONTS.mono,
        }}
      >
        {side === "left" ? "Your Character" : "Opponent Target"}
      </span>

      {/* Avatar Emoji */}
      <div className="relative">
        <motion.div
          animate={{
            boxShadow: [
              `0 0 20px ${withAlpha(accentColor, 0.2)}`,
              `0 0 45px ${withAlpha(accentColor, 0.5)}`,
              `0 0 20px ${withAlpha(accentColor, 0.2)}`,
            ],
          }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute rounded-full pointer-events-none"
          style={{ inset: -4, border: `2px solid ${withAlpha(accentColor, 0.4)}`, borderRadius: "50%" }}
        />
        <div
          className="relative overflow-hidden rounded-full flex items-center justify-center"
          style={{
            width: avatarSize,
            height: avatarSize,
            background: accentColor,
            border: `3px solid ${RA_COLORS.cream}`,
            fontSize: compact ? "2rem" : "3rem",
          }}
        >
          {emoji}
        </div>
      </div>

      {/* Name and Description */}
      <div className="text-center" style={{ gap: 6, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <h3 style={{ color: RA_COLORS.cream, fontSize: compact ? "1rem" : "1.25rem", fontWeight: 700, letterSpacing: "0.02em", fontFamily: RA_FONTS.display }}>
          {character.name}
        </h3>
        <p style={{ color: RA_COLORS.creamDim, fontSize: "0.72rem", lineHeight: 1.45, minHeight: compact ? 0 : 48 }}>
          {character.description}
        </p>
      </div>

      {/* Roast Traits */}
      <div className="w-full flex flex-col align-start" style={{ gap: 8, marginTop: compact ? 0 : 8 }}>
        <span style={{ color: RA_COLORS.creamFainter, fontSize: "0.6rem", letterSpacing: "0.12em", fontWeight: 700, textTransform: "uppercase" }}>
          {side === "left" ? "Your Weaknesses" : "Weakness / Ammo"}
        </span>
        <div className="flex flex-col gap-1.5 w-full overflow-y-auto pr-1" style={{ scrollbarWidth: "none", height: compact ? 72 : 110 }}>
          {character.roastTraits.map((trait, i) => (
            <div
              key={i}
              className="flex items-start gap-2 p-2 rounded-xl"
              style={{ background: "oklch(0.97 0.015 90 / 0.03)", border: "1px solid oklch(0.97 0.015 90 / 0.06)" }}
            >
              <span style={{ color: accentColor, fontSize: 10, marginTop: 2 }}>⚡</span>
              <span style={{ color: RA_COLORS.creamDim, fontSize: "0.68rem", lineHeight: 1.3 }}>{trait}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function VersusScreen({ onComplete, battleId = "", yourCharacter, opponentCharacter }: Props) {
  const [count, setCount] = useState(3);
  const [phase, setPhase] = useState<"countdown" | "fight" | "done">("countdown");
  const isMobile = useIsMobile();

  const charLeft = yourCharacter || DEFAULT_CHAR_LEFT;
  const charRight = opponentCharacter || DEFAULT_CHAR_RIGHT;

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
      }, 2500); // slightly longer so players can inspect characters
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
      className="w-full flex flex-col items-center relative"
      style={{
        background: RA_COLORS.bg,
        fontFamily: RA_FONTS.body,
        // 100dvh, not 100vh — on mobile browsers 100vh is the height with the
        // URL bar hidden, so the bottom of the screen sits under browser chrome.
        minHeight: "100dvh",
        // Phones stack the cards top-to-bottom and scroll if the screen is
        // short; desktop keeps everything centred in a fixed viewport.
        justifyContent: isMobile ? "flex-start" : "center",
        padding: isMobile ? "14px 12px 18px" : 0,
        overflowX: "hidden",
        overflowY: isMobile ? "auto" : "hidden",
      }}
    >
      {/* Dot grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ backgroundImage: "radial-gradient(oklch(1 0 0 / 0.04) 1.6px, transparent 1.6px)", backgroundSize: "14px 14px" }}
      />

      {/* Ambient glows */}
      <motion.div
        initial={{ opacity: 0, x: -80 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        className="absolute left-0 top-1/2 pointer-events-none"
        style={{ transform: "translateY(-50%)", width: 500, height: 500, background: `radial-gradient(circle, ${withAlpha(RA_COLORS.lime, 0.1)} 0%, transparent 65%)`, filter: "blur(50px)" }}
      />
      <motion.div
        initial={{ opacity: 0, x: 80 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        className="absolute right-0 top-1/2 pointer-events-none"
        style={{ transform: "translateY(-50%)", width: 500, height: 500, background: `radial-gradient(circle, ${withAlpha(RA_COLORS.pink, 0.1)} 0%, transparent 65%)`, filter: "blur(50px)" }}
      />

      {/* Horizontal divider lines */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 0.6, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="absolute pointer-events-none"
        style={{
          top: "50%", left: "5%", right: "5%", height: 1,
          background: `linear-gradient(to right, transparent, ${withAlpha(RA_COLORS.lime, 0.15)} 30%, ${withAlpha(RA_COLORS.pink, 0.15)} 70%, transparent)`,
          transformOrigin: "center",
        }}
      />

      {/* Header label */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className={`flex items-center gap-3 ${isMobile ? "relative z-10 shrink-0" : "absolute top-10"}`}
        style={isMobile ? { marginBottom: 12 } : undefined}
      >
        <motion.div
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1, repeat: Infinity }}
          style={{ width: 6, height: 6, borderRadius: "50%", background: RA_COLORS.lime }}
        />
        <span style={{ color: RA_COLORS.creamFaint, fontSize: "0.65rem", letterSpacing: "0.2em", fontWeight: 700, fontFamily: RA_FONTS.mono }}>
          ROLE ASSIGNED — BATTLE COMMENCING
        </span>
        <motion.div
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1, repeat: Infinity, delay: 0.5 }}
          style={{ width: 6, height: 6, borderRadius: "50%", background: RA_COLORS.pink }}
        />
      </motion.div>

      {/* Main row: Character 1 | VS+Countdown | Character 2 */}
      <div
        className="relative flex w-full max-w-5xl z-10"
        style={{
          gap: isMobile ? 10 : 40,
          padding: isMobile ? 0 : "0 32px",
          flexDirection: isMobile ? "column" : "row",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* Your Character — left (top on mobile) */}
        <motion.div
          initial={{ x: isMobile ? 0 : -180, y: isMobile ? -30 : 0, opacity: 0 }}
          animate={{ x: 0, y: 0, opacity: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          style={{ flex: isMobile ? "0 0 auto" : 1, width: "100%", display: "flex", justifyContent: isMobile ? "center" : "flex-end" }}
        >
          <CharacterCard character={charLeft} accentColor={RA_COLORS.lime} side="left" compact={isMobile} />
        </motion.div>

        {/* VS + Countdown center */}
        <div className="flex flex-col items-center shrink-0" style={{ gap: isMobile ? 4 : 16, minWidth: isMobile ? 0 : 120 }}>
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.55, duration: 0.7, type: "spring", bounce: 0.45 }}
            className="flex items-center justify-center"
          >
            <span style={{ color: RA_COLORS.cream, fontSize: isMobile ? "1.8rem" : "3rem", fontFamily: RA_FONTS.display, lineHeight: 1 }}>
              VS
            </span>
          </motion.div>

          {/* Countdown */}
          <div className="text-center" style={{ minHeight: isMobile ? 52 : 72 }}>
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
                      style={{ display: "block", color: RA_COLORS.pink, fontSize: isMobile ? "1.9rem" : "2.6rem", fontFamily: RA_FONTS.display, lineHeight: 1 }}
                    >
                      {count}
                    </motion.span>
                  </AnimatePresence>
                  <span style={{ color: RA_COLORS.creamFainter, fontSize: "0.62rem", letterSpacing: "0.2em", fontFamily: RA_FONTS.mono }}>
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
                  <span style={{ color: RA_COLORS.pink, fontSize: "1.5rem", fontFamily: RA_FONTS.display, letterSpacing: "0.1em" }}>
                    FIGHT!
                  </span>
                  <div className="relative flex items-center justify-center" style={{ width: 60, height: 60 }}>
                    {[0, 0.1, 0.2].map((delay, i) => (
                      <motion.div
                        key={i}
                        className="absolute rounded-full"
                        style={{ width: 30, height: 30, border: `1px solid ${withAlpha(RA_COLORS.pink, 0.5)}` }}
                        animate={{ scale: [1, 3], opacity: [0.7, 0] }}
                        transition={{ duration: 0.8, delay, ease: "easeOut" }}
                      />
                    ))}
                    <Zap style={{ width: 20, height: 20, color: RA_COLORS.pink }} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Opponent Character — right (bottom on mobile) */}
        <motion.div
          initial={{ x: isMobile ? 0 : 180, y: isMobile ? 30 : 0, opacity: 0 }}
          animate={{ x: 0, y: 0, opacity: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          style={{ flex: isMobile ? "0 0 auto" : 1, width: "100%", display: "flex", justifyContent: isMobile ? "center" : "flex-start" }}
        >
          <CharacterCard character={charRight} accentColor={RA_COLORS.pink} side="right" compact={isMobile} />
        </motion.div>
      </div>

      {/* Bottom flavor text */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className={`text-center ${isMobile ? "relative z-10 shrink-0" : "absolute bottom-6"}`}
        style={isMobile ? { marginTop: 14, padding: "0 8px" } : undefined}
      >
        <p style={{ color: withAlpha(RA_COLORS.cream, 0.15), fontSize: "0.62rem", letterSpacing: "0.18em", fontFamily: RA_FONTS.mono }}>
          ROAST RESPONSIBLY · MAY THE BEST TONGUE WIN {battleId ? `· #${battleId.slice(0, 6).toUpperCase()}` : ""}
        </p>
      </motion.div>
    </motion.div>
  );
}
