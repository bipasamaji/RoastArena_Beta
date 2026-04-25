import { useState, useRef } from "react";
import { ThumbsUp, ThumbsDown } from "lucide-react";

export interface Message {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  content: string;
  timestamp: Date;
  type: "user" | "opponent" | "spectator";
  badge?: string;
  reactions: { emoji: string; count: number }[];
  votes: { up: number; down: number };
  heat: number;
  isNew?: boolean;
}

interface MessageBubbleProps {
  message: Message;
  onReact: (msgId: string, emoji: string, x: number, y: number) => void;
  onVote: (msgId: string, dir: "up" | "down") => void;
}

export function TypingIndicator({ username, type }: { username: string; type: "user" | "opponent" | "spectator" }) {
  const color = type === "opponent" ? "#ef4444" : "#f97316";
  return (
    <div className={`flex items-center gap-2.5 mb-3 ${type === "user" ? "flex-row-reverse" : ""}`}>
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0"
        style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}
      >
        ✍️
      </div>
      <div
        className="flex items-center gap-2 px-3 py-2 rounded-2xl"
        style={{
          background: "rgba(255,255,255,0.04)",
          border: `1px solid ${color}20`,
        }}
      >
        <span style={{ color, fontSize: 11, fontFamily: "Rajdhani, sans-serif", fontWeight: 600 }}>{username}</span>
        <span style={{ color: "#4b5563", fontSize: 11 }}>is typing</span>
        <div className="flex items-center gap-0.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="rounded-full"
              style={{
                width: 3, height: 3,
                background: color,
                animation: `typing-bounce 1s ease-in-out ${i * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function MessageBubble({ message, onReact, onVote }: MessageBubbleProps) {
  const [localVotes, setLocalVotes] = useState(message.votes);
  const [localReactions, setLocalReactions] = useState(message.reactions);
  const [votedUp, setVotedUp] = useState(false);
  const [votedDown, setVotedDown] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const bubbleRef = useRef<HTMLDivElement>(null);

  const isUser = message.type === "user";
  const isOpponent = message.type === "opponent";
  const isSpectator = message.type === "spectator";

  const handleVote = (dir: "up" | "down") => {
    if (dir === "up" && !votedUp) {
      setLocalVotes((v) => ({ ...v, up: v.up + 1 }));
      setVotedUp(true);
    } else if (dir === "down" && !votedDown) {
      setLocalVotes((v) => ({ ...v, down: v.down + 1 }));
      setVotedDown(true);
    }
    onVote(message.id, dir);
  };

  const handleReact = (emoji: string, e: React.MouseEvent) => {
    const rect = bubbleRef.current?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : e.clientX;
    const y = rect ? rect.top : e.clientY;
    setLocalReactions((prev) =>
      prev.map((r) => (r.emoji === emoji ? { ...r, count: r.count + 1 } : r))
    );
    onReact(message.id, emoji, x, y);
  };

  // Spectator: compact, centered
  if (isSpectator) {
    return (
      <div className={`flex items-start gap-2.5 mb-3 ${message.isNew ? "animate-slide-in-center" : ""}`}>
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center text-sm shrink-0 mt-0.5"
          style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          {message.avatar}
        </div>
        <div className="flex-1">
          <div className="flex items-baseline gap-2 mb-1">
            <span style={{ color: "#6b7280", fontSize: 11, fontFamily: "Rajdhani, sans-serif", fontWeight: 600 }}>
              {message.username}
            </span>
            <span style={{ color: "#374151", fontSize: 9, fontFamily: "Share Tech Mono, monospace" }}>
              {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
          <p style={{ color: "#9ca3af", fontSize: 13, fontFamily: "Rajdhani, sans-serif", lineHeight: 1.4 }}>
            {message.content}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex ${isUser ? "flex-row-reverse" : "flex-row"} items-end gap-2.5 mb-4 group ${message.isNew ? (isUser ? "animate-slide-in-right" : "animate-slide-in-left") : ""}`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Avatar */}
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center text-lg shrink-0 mb-1"
        style={{
          background: isUser
            ? "linear-gradient(135deg, #431407, #9a3412)"
            : "linear-gradient(135deg, #450a0a, #991b1b)",
          border: `1.5px solid ${isUser ? "rgba(249,115,22,0.35)" : "rgba(239,68,68,0.35)"}`,
        }}
      >
        {message.avatar}
      </div>

      {/* Content */}
      <div className={`flex flex-col ${isUser ? "items-end" : "items-start"} max-w-[72%]`}>
        {/* Name row */}
        <div className={`flex items-center gap-2 mb-1.5 ${isUser ? "flex-row-reverse" : ""}`}>
          <span
            style={{
              color: isUser ? "#f97316" : "#ef4444",
              fontSize: 11,
              fontFamily: "Orbitron, monospace",
              fontWeight: 700,
              letterSpacing: "0.04em",
            }}
          >
            {message.username}
          </span>
          {message.badge && (
            <span
              className="px-1.5 py-0.5 rounded"
              style={{
                background: isUser ? "rgba(249,115,22,0.15)" : "rgba(239,68,68,0.15)",
                border: `1px solid ${isUser ? "rgba(249,115,22,0.25)" : "rgba(239,68,68,0.25)"}`,
                color: isUser ? "#fb923c" : "#f87171",
                fontSize: 9,
                fontFamily: "Rajdhani, sans-serif",
                letterSpacing: "0.05em",
                fontWeight: 600,
              }}
            >
              {message.badge}
            </span>
          )}
          <span style={{ color: "#374151", fontSize: 9, fontFamily: "Share Tech Mono, monospace" }}>
            {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>

        {/* Bubble */}
        <div
          ref={bubbleRef}
          className="relative px-4 py-3 transition-all duration-200"
          style={{
            background: isUser
              ? "linear-gradient(135deg, rgba(249,115,22,0.14), rgba(234,88,12,0.08))"
              : "linear-gradient(135deg, rgba(239,68,68,0.14), rgba(220,38,38,0.08))",
            border: `1px solid ${isUser ? "rgba(249,115,22,0.22)" : "rgba(239,68,68,0.22)"}`,
            borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
            backdropFilter: "blur(12px)",
          }}
        >
          <p
            style={{
              color: "#f1f5f9",
              fontSize: 14,
              fontFamily: "Rajdhani, sans-serif",
              lineHeight: 1.55,
              letterSpacing: "0.015em",
            }}
          >
            {message.content}
          </p>

          {/* Hover: roast back button for opponent */}
          {showActions && isOpponent && (
            <div className="mt-2 animate-slide-in-center">
              <button
                className="px-3 py-1 rounded-lg transition-all hover:scale-105"
                style={{
                  background: "linear-gradient(90deg, rgba(220,38,38,0.3), rgba(249,115,22,0.2))",
                  border: "1px solid rgba(239,68,68,0.4)",
                  color: "#fca5a5",
                  fontSize: 11,
                  fontFamily: "Rajdhani, sans-serif",
                  fontWeight: 600,
                  letterSpacing: "0.04em",
                }}
              >
                🔥 Roast Back
              </button>
            </div>
          )}
        </div>

        {/* Reactions + Votes */}
        <div className={`flex items-center gap-2 mt-1.5 ${isUser ? "flex-row-reverse" : ""}`}>
          {/* Quick reactions */}
          <div className="flex items-center gap-1">
            {localReactions.filter(r => r.count > 0).map((r) => (
              <button
                key={r.emoji}
                onClick={(e) => handleReact(r.emoji, e)}
                className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full hover:scale-110 transition-transform"
                style={{
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  fontSize: 11,
                  color: "#9ca3af",
                }}
              >
                <span>{r.emoji}</span>
                <span style={{ fontFamily: "Share Tech Mono, monospace", fontSize: 9 }}>{r.count}</span>
              </button>
            ))}
            <button
              onClick={(e) => handleReact("🔥", e)}
              className="px-1.5 py-0.5 rounded-full hover:scale-110 transition-transform opacity-0 group-hover:opacity-100"
              style={{
                background: "rgba(249,115,22,0.08)",
                border: "1px solid rgba(249,115,22,0.2)",
                fontSize: 10,
              }}
            >
              🔥
            </button>
          </div>

          {/* Votes */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleVote("up")}
              className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full hover:scale-110 transition-all"
              style={{
                background: votedUp ? "rgba(249,115,22,0.15)" : "rgba(255,255,255,0.04)",
                border: votedUp ? "1px solid rgba(249,115,22,0.4)" : "1px solid rgba(255,255,255,0.06)",
                color: votedUp ? "#f97316" : "#4b5563",
              }}
            >
              <ThumbsUp size={9} />
              <span style={{ fontFamily: "Share Tech Mono, monospace", fontSize: 9 }}>{localVotes.up}</span>
            </button>
            <button
              onClick={() => handleVote("down")}
              className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full hover:scale-110 transition-all"
              style={{
                background: votedDown ? "rgba(239,68,68,0.15)" : "rgba(255,255,255,0.04)",
                border: votedDown ? "1px solid rgba(239,68,68,0.4)" : "1px solid rgba(255,255,255,0.06)",
                color: votedDown ? "#ef4444" : "#4b5563",
              }}
            >
              <ThumbsDown size={9} />
              <span style={{ fontFamily: "Share Tech Mono, monospace", fontSize: 9 }}>{localVotes.down}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
