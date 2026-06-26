import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Zap } from "lucide-react";
import type { Character } from "../../../types";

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

function getCharacterEmoji(name: string): string {
  const map: Record<string, string> = {
    "Elon Musk": "🚀",
    "Mark Zuckerberg": "🕶️",
    "Steve Jobs": "🍎",
    "Bill Gates": "💻",
    "Donald Trump": "🍊",
    "Kim Jong Un": "🧱",
    "Harry Potter": "⚡",
    "Lord Voldemort": "🐍",
    "Batman": "🦇",
    "The Joker": "🤡",
    "Iron Man": "🤖",
    "Sherlock Holmes": "🔍",
    "Dr. Gregory House": "💊",
    "Barack Obama": "🇺🇸",
    "Gordon Ramsay": "🍳",
    "Guy Fieri": "🔥",
    "Shrek": "👹",
    "Donkey": "🫏",
    "Taylor Swift": "🎤",
    "Kanye West": "👑",
    "Cristiano Ronaldo": "⚽",
    "Lionel Messi": "🐐",
    "SpongeBob": "🧽",
    "Squidward": "🐙",
    "Jeff Bezos": "📦",
    "LeBron James": "🏀",
    "Darth Vader": "⚔️",
    "Luke Skywalker": "🥛",
    "Mario": "🍄",
    "Sonic the Hedgehog": "🦔",
    "Barbie": "💅",
    "Ken": "🐴",
    "Peter Griffin": "🐔",
    "Homer Simpson": "🍩",
    "Goku": "☄️",
    "Vegeta": "👑",
    "Jack Sparrow": "🏴‍☠️",
    "Wolverine": "🐾",
    "Pikachu": "⚡",
    "Dwight Schrute": "🌱",
  };
  return map[name] || "🔥";
}

interface CharacterCardProps {
  character: Character;
  accentColor: string;
  side: "left" | "right";
}

function CharacterCard({ character, accentColor, side }: CharacterCardProps) {
  const emoji = getCharacterEmoji(character.name);
  return (
    <div
      className="flex flex-col items-center p-6 rounded-3xl"
      style={{
        gap: 16,
        width: 320,
        background: "rgba(255,255,255,0.02)",
        border: `1px solid ${accentColor}20`,
        backdropFilter: "blur(16px)",
        boxShadow: `0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)`,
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
        }}
      >
        {side === "left" ? "Your Character" : "Opponent Target"}
      </span>

      {/* Avatar Emoji */}
      <div className="relative">
        <motion.div
          animate={{
            boxShadow: [
              `0 0 20px ${accentColor}20`,
              `0 0 45px ${accentColor}50`,
              `0 0 20px ${accentColor}20`,
            ],
          }}
          transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute rounded-full pointer-events-none"
          style={{
            inset: -4,
            border: `2px solid ${accentColor}40`,
            borderRadius: "50%",
          }}
        />
        <div
          className="relative overflow-hidden rounded-full flex items-center justify-center"
          style={{
            width: 100,
            height: 100,
            background: `radial-gradient(circle at 35% 35%, ${accentColor}30, rgba(0,0,0,0.85))`,
            border: `2px solid ${accentColor}60`,
            fontSize: "3rem",
          }}
        >
          {emoji}
        </div>
      </div>

      {/* Name and Description */}
      <div className="text-center" style={{ gap: 6, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <h3
          style={{
            color: "#ffffff",
            fontSize: "1.25rem",
            fontWeight: 700,
            letterSpacing: "0.05em",
            fontFamily: "'Poppins', sans-serif",
          }}
        >
          {character.name}
        </h3>
        <p
          style={{
            color: "rgba(255,255,255,0.5)",
            fontSize: "0.72rem",
            lineHeight: 1.45,
            minHeight: 48,
          }}
        >
          {character.description}
        </p>
      </div>

      {/* Roast Traits */}
      <div className="w-full flex flex-col align-start" style={{ gap: 8, marginTop: 8 }}>
        <span
          style={{
            color: "rgba(255,255,255,0.25)",
            fontSize: "0.6rem",
            letterSpacing: "0.12em",
            fontWeight: 600,
            textTransform: "uppercase",
          }}
        >
          {side === "left" ? "Your Weaknesses" : "Weakness / Ammo"}
        </span>
        <div
          className="flex flex-col gap-1.5 w-full overflow-y-auto pr-1"
          style={{ scrollbarWidth: "none", height: 110 }}
        >
          {character.roastTraits.map((trait, i) => (
            <div
              key={i}
              className="flex items-start gap-2 p-2 rounded-xl"
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.04)",
              }}
            >
              <span style={{ color: accentColor, fontSize: 10, marginTop: 2 }}>⚡</span>
              <span style={{ color: "rgba(255,255,255,0.8)", fontSize: "0.68rem", lineHeight: 1.3 }}>
                {trait}
              </span>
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

      {/* Ambient glows */}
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
            "radial-gradient(circle, rgba(0,240,255,0.08) 0%, transparent 65%)",
          filter: "blur(50px)",
        }}
      />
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
            "radial-gradient(circle, rgba(255,0,110,0.08) 0%, transparent 65%)",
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
          left: "5%",
          right: "5%",
          height: 1,
          background:
            "linear-gradient(to right, transparent, rgba(0,240,255,0.12) 30%, rgba(255,0,110,0.12) 70%, transparent)",
          transformOrigin: "center",
        }}
      />

      {/* Header label */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="absolute top-10 flex items-center gap-3"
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
            fontWeight: 500,
          }}
        >
          ROLE ASSIGNED — BATTLE COMMENCING
        </span>
        <motion.div
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ duration: 1, repeat: Infinity, delay: 0.5 }}
          style={{ width: 6, height: 6, borderRadius: "50%", background: "#ff006e" }}
        />
      </motion.div>

      {/* Main row: Character 1 | VS+Countdown | Character 2 */}
      <div
        className="relative flex items-center w-full max-w-5xl px-8 z-10"
        style={{ gap: 40, justifyContent: "center" }}
      >
        {/* Your Character — left */}
        <motion.div
          initial={{ x: -180, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          style={{ flex: 1, display: "flex", justifyContent: "flex-end" }}
        >
          <CharacterCard character={charLeft} accentColor="#00f0ff" side="left" />
        </motion.div>

        {/* VS + Countdown center */}
        <div className="flex flex-col items-center" style={{ gap: 16, minWidth: 120 }}>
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
          <div className="text-center" style={{ minHeight: 72 }}>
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
          </div>
        </div>

        {/* Opponent Character — right */}
        <motion.div
          initial={{ x: 180, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          style={{ flex: 1, display: "flex", justifyContent: "flex-start" }}
        >
          <CharacterCard character={charRight} accentColor="#ff006e" side="right" />
        </motion.div>
      </div>

      {/* Bottom flavor text */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="absolute bottom-6 text-center"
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
