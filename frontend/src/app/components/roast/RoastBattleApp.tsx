import { useState, useEffect, useRef, useCallback } from "react";
import { Users, Wifi, Volume2, VolumeX, Settings, X, Flame } from "lucide-react";
import { AnimatedBg } from "./AnimatedBg";
import { FloatingOrbs, AmbientOrbs } from "./FloatingOrbs";
import { MessageBubble, TypingIndicator, type Message } from "./MessageBubble";
import { RoastMeter } from "./RoastMeter";
import { ChatInput } from "./ChatInput";
import { UserPanel } from "./UserPanel";

const OPPONENT_MESSAGES = [
  "Your roasts are like dial-up internet — slow, painful, and nobody uses them anymore 💀",
  "I've seen more fire in a fridge 🧊",
  "You battle like you code — full of bugs and no logic 🐛",
  "Even spell-check gave up trying to save your dignity 📱",
  "Your comeback is loading at 2G speed... still loading 📡",
  "Your humor is so dry it makes the Sahara look like a swimming pool 🏜️",
  "Autocorrect changed 'trash' to your name... makes sense 🗑️",
  "I've had tougher battles with a parking meter 🅿️",
  "You roast like a microwave — loud, weak, and everyone regrets using you ⚡",
  "Your insults are like Windows updates — nobody asked for them 💻",
];

const SPECTATOR_MESSAGES = [
  { user: "CryptoJester 🃏", msg: "FlameKing is absolutely destroying rn 💀" },
  { user: "VoidWalker 🌑",   msg: "NeonSlayer gotta step it up fr" },
  { user: "PixelGhost 👾",   msg: "THIS CHAT IS ON FIRE 🔥🔥🔥" },
  { user: "ShadowByte 💀",   msg: "Both of these are ELITE level roasters ngl" },
  { user: "NightOwl 🦉",     msg: "Just joined — already crying 😂" },
  { user: "DataHawk 🦅",     msg: "The comeback in 3... 2... 1... 👀" },
  { user: "CodeBreaker ⚡",  msg: "rekt 💀💀💀" },
  { user: "NeonPhoenix 🌟",  msg: "I spilled my coffee laughing wtf 😭" },
];

const SPEC_AVATARS = ["🃏", "🌑", "👾", "🦉", "🦅", "⚡", "🌟", "🎭", "🎮", "🌀"];

let msgId = 100;
const genId = () => (++msgId).toString();

const INITIAL_MESSAGES: Message[] = [
  {
    id: "1", userId: "opponent", username: "FlameKing", avatar: "🔥",
    content: "You roast like a microwave — technically heating things up but nobody's impressed 💀",
    timestamp: new Date(Date.now() - 180000), type: "opponent", badge: "Top Roaster",
    reactions: [{ emoji: "🔥", count: 47 }, { emoji: "😂", count: 23 }],
    votes: { up: 89, down: 12 }, heat: 88,
  },
  {
    id: "2", userId: "user", username: "NeonSlayer", avatar: "⚡",
    content: "At least my roasts don't need subtitles to be understood 👁️",
    timestamp: new Date(Date.now() - 150000), type: "user", badge: "Legend",
    reactions: [{ emoji: "😂", count: 31 }, { emoji: "🔥", count: 18 }],
    votes: { up: 63, down: 8 }, heat: 72,
  },
  {
    id: "3", userId: "spec1", username: "ShadowByte 💀", avatar: "💀",
    content: "Both elite rn 🔥🔥 chat is absolutely WILD",
    timestamp: new Date(Date.now() - 120000), type: "spectator",
    reactions: [{ emoji: "🔥", count: 12 }], votes: { up: 22, down: 2 }, heat: 35,
  },
  {
    id: "4", userId: "opponent", username: "FlameKing", avatar: "🔥",
    content: "I've seen better wordplay in a kindergarten rap battle 🎤",
    timestamp: new Date(Date.now() - 90000), type: "opponent", badge: "Top Roaster",
    reactions: [{ emoji: "💀", count: 55 }, { emoji: "😂", count: 41 }],
    votes: { up: 102, down: 7 }, heat: 95,
  },
  {
    id: "5", userId: "user", username: "NeonSlayer", avatar: "⚡",
    content: "Coming from someone whose best burn is copy-pasted? Rich. 💎",
    timestamp: new Date(Date.now() - 60000), type: "user", badge: "Legend",
    reactions: [{ emoji: "🔥", count: 28 }, { emoji: "⚡", count: 14 }],
    votes: { up: 71, down: 15 }, heat: 78,
  },
];

export function RoastBattleApp() {
  const [messages, setMessages] = useState<Message[]>(INITIAL_MESSAGES);
  const [userScore, setUserScore] = useState(2615);
  const [opponentScore, setOpponentScore] = useState(2840);
  const [spectatorCount, setSpectatorCount] = useState(1247);
  const [typing, setTyping] = useState<{ username: string; type: "opponent" | "spectator" }[]>([]);
  const [orbTrigger, setOrbTrigger] = useState<{ emoji: string; x: number; y: number } | null>(null);
  const [muted, setMuted] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"left" | "right" | null>(null);
  const [userWins] = useState(47);
  const [userStreak] = useState(8);
  const chatEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    let oppTO: ReturnType<typeof setTimeout>;
    let specTO: ReturnType<typeof setTimeout>;
    const scoreInt = setInterval(() => setSpectatorCount(s => s + Math.floor(Math.random() * 8) - 3), 3500);

    const scheduleOpp = () => {
      oppTO = setTimeout(() => {
        setTyping(p => [...p.filter(u => u.username !== "FlameKing"), { username: "FlameKing", type: "opponent" }]);
        setTimeout(() => {
          const content = OPPONENT_MESSAGES[Math.floor(Math.random() * OPPONENT_MESSAGES.length)];
          setMessages(p => [...p, {
            id: genId(), userId: "opponent", username: "FlameKing", avatar: "🔥", content,
            timestamp: new Date(), type: "opponent", badge: "Top Roaster",
            reactions: [{ emoji: "🔥", count: Math.floor(Math.random() * 25) + 5 }, { emoji: "😂", count: Math.floor(Math.random() * 15) + 2 }],
            votes: { up: Math.floor(Math.random() * 50) + 15, down: Math.floor(Math.random() * 8) + 1 },
            heat: Math.floor(Math.random() * 40) + 55, isNew: true,
          }]);
          setTyping(p => p.filter(u => u.username !== "FlameKing"));
          setOpponentScore(s => s + Math.floor(Math.random() * 80) + 20);
          scheduleOpp();
        }, Math.random() * 2000 + 1500);
      }, Math.random() * 8000 + 6000);
    };

    const scheduleSpec = () => {
      specTO = setTimeout(() => {
        const spec = SPECTATOR_MESSAGES[Math.floor(Math.random() * SPECTATOR_MESSAGES.length)];
        setMessages(p => [...p, {
          id: genId(), userId: `spec-${Date.now()}`, username: spec.user,
          avatar: SPEC_AVATARS[Math.floor(Math.random() * SPEC_AVATARS.length)],
          content: spec.msg, timestamp: new Date(), type: "spectator",
          reactions: [{ emoji: "🔥", count: Math.floor(Math.random() * 6) }],
          votes: { up: Math.floor(Math.random() * 15), down: 0 }, heat: 20, isNew: true,
        }]);
        scheduleSpec();
      }, Math.random() * 5000 + 3000);
    };

    scheduleOpp();
    scheduleSpec();
    return () => { clearTimeout(oppTO); clearTimeout(specTO); clearInterval(scoreInt); };
  }, []);

  const handleSend = useCallback((text: string) => {
    setMessages(p => [...p, {
      id: genId(), userId: "user", username: "NeonSlayer", avatar: "⚡", content: text,
      timestamp: new Date(), type: "user", badge: "Legend",
      reactions: [{ emoji: "🔥", count: 0 }, { emoji: "😂", count: 0 }],
      votes: { up: 0, down: 0 }, heat: Math.floor(Math.random() * 30) + 20, isNew: true,
    }]);
    setUserScore(s => s + Math.floor(Math.random() * 50) + 10);
  }, []);

  const handleReact = useCallback((msgId: string, emoji: string, x: number, y: number) => {
    setOrbTrigger({ emoji, x, y });
    setTimeout(() => setOrbTrigger(null), 100);
  }, []);

  const handleVote = useCallback((_id: string, dir: "up" | "down") => {
    if (dir === "up") setUserScore(s => s + 5);
  }, []);

  const handleTyping = useCallback(() => {}, []);

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ fontFamily: "Rajdhani, sans-serif" }}>
      <AnimatedBg />
      <AmbientOrbs />
      <FloatingOrbs trigger={orbTrigger} />

      <div className="relative z-10 flex flex-col h-full">

        {/* ═══════════ HEADER ═══════════ */}
        <header
          className="flex items-center justify-between px-5 py-3 shrink-0"
          style={{
            background: "rgba(13,11,10,0.9)",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            backdropFilter: "blur(24px)",
          }}
        >
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: "linear-gradient(135deg, #dc2626, #ea580c)", boxShadow: "0 0 16px rgba(220,38,38,0.4)" }}
            >
              <span style={{ fontSize: 16 }}>🔥</span>
            </div>
            <span className="font-orbitron hidden sm:block" style={{ color: "#f1f5f9", fontSize: 17, fontWeight: 900, letterSpacing: "0.07em" }}>
              ROAST<span style={{ color: "#f97316" }}>ARENA</span>
            </span>
            {/* Live pill */}
            <div
              className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-lg"
              style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.18)" }}
            >
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: "#ef4444", boxShadow: "0 0 5px #ef4444", animation: "pulse-ring-red 1.5s infinite" }} />
              <span style={{ color: "#ef4444", fontSize: 9, fontFamily: "Orbitron, monospace", letterSpacing: "0.1em" }}>LIVE</span>
            </div>
          </div>

          {/* Center VS */}
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl"
              style={{ background: "rgba(249,115,22,0.07)", border: "1px solid rgba(249,115,22,0.18)" }}
            >
              <span style={{ fontSize: 12 }}>⚡</span>
              <span className="font-orbitron" style={{ color: "#f97316", fontSize: 11, letterSpacing: "0.03em" }}>NeonSlayer</span>
            </div>
            <div
              className="font-orbitron px-2.5 py-1.5 rounded-xl"
              style={{ color: "#f59e0b", fontSize: 14, fontWeight: 900, background: "rgba(245,158,11,0.07)", border: "1px solid rgba(245,158,11,0.2)" }}
            >
              VS
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl"
              style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.18)" }}
            >
              <span style={{ fontSize: 12 }}>🔥</span>
              <span className="font-orbitron" style={{ color: "#ef4444", fontSize: 11, letterSpacing: "0.03em" }}>FlameKing</span>
            </div>
          </div>

          {/* Right */}
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
            >
              <Wifi size={10} style={{ color: "#22c55e" }} />
              <Users size={10} style={{ color: "#4b5563" }} />
              <span style={{ color: "#9ca3af", fontFamily: "Share Tech Mono, monospace", fontSize: 11 }}>
                {spectatorCount.toLocaleString()}
              </span>
            </div>
            <button
              onClick={() => setMuted(m => !m)}
              className="w-8 h-8 flex items-center justify-center rounded-xl transition-all hover:bg-white/5"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", color: "#4b5563" }}
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
            <button
              className="w-8 h-8 flex items-center justify-center rounded-xl transition-all hover:bg-white/5"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", color: "#4b5563" }}
            >
              <Settings size={13} />
            </button>
          </div>
        </header>

        {/* ═══════════ BODY ═══════════ */}
        <div className="flex flex-1 overflow-hidden gap-3 p-3">

          {/* LEFT: Profile */}
          <div className="w-56 shrink-0 overflow-y-auto hidden lg:block" style={{ scrollbarWidth: "none" }}>
            <UserPanel username="NeonSlayer" avatar="⚡" score={userScore}
              wins={userWins} streak={userStreak} rank={2} badge="Legend" />
          </div>

          {/* CENTER: Chat */}
          <div className="flex-1 flex flex-col overflow-hidden min-w-0">
            {/* Round label */}
            <div className="flex items-center justify-center gap-3 mb-2 shrink-0">
              <div className="h-px flex-1" style={{ background: "rgba(255,255,255,0.06)" }} />
              <span style={{ color: "#374151", fontSize: 10, fontFamily: "Orbitron, monospace", letterSpacing: "0.1em" }}>
                ROUND 3 OF 5
              </span>
              <div className="h-px flex-1" style={{ background: "rgba(255,255,255,0.06)" }} />
            </div>

            {/* Messages */}
            <div
              className="flex-1 overflow-y-auto rounded-2xl p-4"
              style={{
                background: "rgba(13,11,10,0.6)",
                border: "1px solid rgba(255,255,255,0.06)",
                backdropFilter: "blur(20px)",
                scrollbarWidth: "thin",
                scrollbarColor: "rgba(249,115,22,0.12) transparent",
              }}
            >
              {messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} onReact={handleReact} onVote={handleVote} />
              ))}
              {typing.map((t) => (
                <TypingIndicator key={t.username} username={t.username} type={t.type} />
              ))}
              <div ref={chatEnd} />
            </div>

            {/* Input */}
            <div
              className="mt-2 rounded-2xl p-2.5 shrink-0"
              style={{
                background: "rgba(13,11,10,0.8)",
                border: "1px solid rgba(255,255,255,0.06)",
                backdropFilter: "blur(20px)",
              }}
            >
              <ChatInput onSend={handleSend} onTyping={handleTyping} />
            </div>
          </div>

          {/* RIGHT: Meter */}
          <div className="w-64 shrink-0 overflow-y-auto hidden lg:block" style={{ scrollbarWidth: "none" }}>
            <RoastMeter
              user={{ name: "NeonSlayer", avatar: "⚡", score: userScore, badge: "Legend", type: "user", streak: userStreak }}
              opponent={{ name: "FlameKing", avatar: "🔥", score: opponentScore, badge: "Top Roaster", type: "opponent", streak: 5 }}
              spectatorCount={spectatorCount}
            />
          </div>
        </div>

        {/* ═══════════ MOBILE BOTTOM BAR ═══════════ */}
        <div
          className="lg:hidden flex items-center justify-around px-4 py-2.5 shrink-0"
          style={{ background: "rgba(13,11,10,0.95)", borderTop: "1px solid rgba(255,255,255,0.06)" }}
        >
          <button
            onClick={() => setMobilePanel(p => p === "left" ? null : "left")}
            className="flex items-center gap-2 px-4 py-2 rounded-xl transition-all"
            style={{
              background: mobilePanel === "left" ? "rgba(249,115,22,0.12)" : "rgba(255,255,255,0.04)",
              border: mobilePanel === "left" ? "1px solid rgba(249,115,22,0.25)" : "1px solid rgba(255,255,255,0.07)",
              color: mobilePanel === "left" ? "#f97316" : "#6b7280",
            }}
          >
            <span>⚡</span>
            <span style={{ fontFamily: "Rajdhani, sans-serif", fontSize: 12 }}>Profile</span>
          </button>
          <button
            onClick={() => setMobilePanel(p => p === "right" ? null : "right")}
            className="flex items-center gap-2 px-4 py-2 rounded-xl transition-all"
            style={{
              background: mobilePanel === "right" ? "rgba(239,68,68,0.12)" : "rgba(255,255,255,0.04)",
              border: mobilePanel === "right" ? "1px solid rgba(239,68,68,0.25)" : "1px solid rgba(255,255,255,0.07)",
              color: mobilePanel === "right" ? "#ef4444" : "#6b7280",
            }}
          >
            <Flame size={13} />
            <span style={{ fontFamily: "Rajdhani, sans-serif", fontSize: 12 }}>Meter</span>
          </button>
        </div>

        {/* Mobile overlay */}
        {mobilePanel && (
          <div
            className="lg:hidden fixed inset-0 z-50 flex flex-col"
            style={{ background: "rgba(13,11,10,0.98)", backdropFilter: "blur(24px)" }}
          >
            <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <span className="font-orbitron" style={{ color: "#f1f5f9", fontSize: 13, letterSpacing: "0.06em" }}>
                {mobilePanel === "left" ? "⚡ PROFILE" : "🔥 ROAST METER"}
              </span>
              <button
                onClick={() => setMobilePanel(null)}
                className="w-8 h-8 flex items-center justify-center rounded-xl transition-all hover:bg-white/5"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", color: "#6b7280" }}
              >
                <X size={14} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {mobilePanel === "left"
                ? <UserPanel username="NeonSlayer" avatar="⚡" score={userScore} wins={userWins} streak={userStreak} rank={2} badge="Legend" />
                : <RoastMeter
                    user={{ name: "NeonSlayer", avatar: "⚡", score: userScore, badge: "Legend", type: "user", streak: userStreak }}
                    opponent={{ name: "FlameKing", avatar: "🔥", score: opponentScore, badge: "Top Roaster", type: "opponent", streak: 5 }}
                    spectatorCount={spectatorCount}
                  />
              }
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
