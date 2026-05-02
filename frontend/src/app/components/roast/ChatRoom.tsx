import { useState, useEffect, useRef, useCallback } from "react";
import { ThumbsUp, ThumbsDown, Send, Smile } from "lucide-react";
import { useWebSocket, type WSMessage } from "../../../hooks/useWebSocket";
import { getStoredAccessToken } from "../../../store";

// ─── Types ────────────────────────────────────────────────────────────────────
type MsgType = "opponent" | "user" | "spectator";

interface Reaction { emoji: string; count: number }
interface Message {
  id: string;
  type: MsgType;
  username: string;
  badge?: string;
  avatar: string;
  content: string;
  timestamp: string;
  reactions: Reaction[];
  votes: { up: number; down: number };
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface ChatRoomProps {
  battleId: string;
  isSpectator?: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
let _id = 10;
const uid = () => String(++_id);
const now = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const EMOJIS = ["🔥", "😂", "💀", "⚡", "🎯", "👑", "💥", "🃏"];
const QUICK_ROASTS = [
  "Your comeback is still loading... 💀",
  "You roast like a toaster at sea level 🌊",
  "Even autocorrect gave up on you 📱",
  "I've seen better burns on ice 🧊",
  "Talking to you is like buffering at 1% 📡",
];

// ─── Decode JWT sub (user ID) without a library ───────────────────────────────
function getMyUserId(): string {
  try {
    const token = getStoredAccessToken();
    if (!token) return "";
    const payload = JSON.parse(atob(token.split(".")[1]));
    return (payload.sub as string) ?? "";
  } catch {
    return "";
  }
}

// ─── Reaction Pills ────────────────────────────────────────────────────────────
function ReactionPills({
  reactions, votes, align, onReact, onVote,
}: {
  reactions: Reaction[];
  votes: { up: number; down: number };
  align: "left" | "right";
  onReact: (emoji: string) => void;
  onVote: (dir: "up" | "down") => void;
}) {
  const [votedUp, setVotedUp] = useState(false);
  const [votedDown, setVotedDown] = useState(false);
  const [localVotes, setLocalVotes] = useState(votes);
  const [localReactions, setLocalReactions] = useState(reactions);

  const pill = (children: React.ReactNode, active = false, onClick?: () => void, key?: string) => (
    <button
      key={key}
      onClick={onClick}
      className="flex items-center gap-1 px-2.5 py-1 rounded-full transition-all hover:scale-105 active:scale-95"
      style={{
        background: active ? "rgba(249,115,22,0.18)" : "rgba(255,255,255,0.07)",
        border: active ? "1px solid rgba(249,115,22,0.35)" : "1px solid rgba(255,255,255,0.09)",
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );

  const handleReact = (emoji: string) => {
    setLocalReactions(p =>
      p.map(r => r.emoji === emoji ? { ...r, count: r.count + 1 } : r)
    );
    onReact(emoji);
  };

  const handleVote = (dir: "up" | "down") => {
    if (dir === "up" && !votedUp) {
      setLocalVotes(v => ({ ...v, up: v.up + 1 }));
      setVotedUp(true);
    } else if (dir === "down" && !votedDown) {
      setLocalVotes(v => ({ ...v, down: v.down + 1 }));
      setVotedDown(true);
    }
    onVote(dir);
  };

  return (
    <div className={`flex items-center gap-1.5 mt-2 flex-wrap ${align === "right" ? "justify-end" : "justify-start"}`}>
      {localReactions.map(r =>
        pill(
          <>
            <span style={{ fontSize: 12 }}>{r.emoji}</span>
            <span style={{ color: "#9ca3af", fontSize: 11, fontFamily: "Inter, sans-serif" }}>{r.count}</span>
          </>,
          false,
          () => handleReact(r.emoji),
          `react-${r.emoji}`
        )
      )}
      {pill(
        <>
          <ThumbsUp size={10} style={{ color: votedUp ? "#f97316" : "#6b7280" }} />
          <span style={{ color: votedUp ? "#f97316" : "#9ca3af", fontSize: 11, fontFamily: "Inter, sans-serif" }}>
            {localVotes.up}
          </span>
        </>,
        votedUp,
        () => handleVote("up"),
        "vote-up"
      )}
      {pill(
        <>
          <ThumbsDown size={10} style={{ color: votedDown ? "#ef4444" : "#6b7280" }} />
          <span style={{ color: votedDown ? "#ef4444" : "#9ca3af", fontSize: 11, fontFamily: "Inter, sans-serif" }}>
            {localVotes.down}
          </span>
        </>,
        votedDown,
        () => handleVote("down"),
        "vote-down"
      )}
    </div>
  );
}

// ─── Message Bubble ────────────────────────────────────────────────────────────
function MsgBubble({ msg }: { msg: Message }) {
  const isUser     = msg.type === "user";
  const isOpponent = msg.type === "opponent";
  const isSpectator = msg.type === "spectator";

  if (isSpectator) {
    return (
      <div className="flex items-start gap-2.5 py-2 px-1 animate-fade-in">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 mt-0.5"
          style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.09)" }}
        >
          {msg.avatar}
        </div>
        <div>
          <div className="flex items-baseline gap-2 mb-0.5">
            <span style={{ color: "#6b7280", fontSize: 12, fontWeight: 600 }}>{msg.username}</span>
            <span style={{ color: "#374151", fontSize: 10 }}>{msg.timestamp}</span>
          </div>
          <p style={{ color: "#6b7280", fontSize: 13, lineHeight: 1.45 }}>{msg.content}</p>
        </div>
      </div>
    );
  }

  const accentColor = isUser ? "#f97316" : "#ef4444";
  const bubbleBg    = isUser
    ? "linear-gradient(145deg, rgba(120,40,10,0.55), rgba(80,20,5,0.45))"
    : "linear-gradient(145deg, rgba(80,15,10,0.55), rgba(50,10,8,0.45))";

  return (
    <div className={`flex ${isUser ? "flex-row-reverse" : "flex-row"} items-end gap-3 mb-1 animate-fade-in`}>
      <div
        className="w-11 h-11 rounded-full flex items-center justify-center text-xl shrink-0 mb-1"
        style={{
          background: isUser
            ? "radial-gradient(circle at 35% 35%, #c2410c, #7c2d12)"
            : "radial-gradient(circle at 35% 35%, #b91c1c, #7f1d1d)",
          boxShadow: `0 2px 12px ${accentColor}30`,
          border: `2px solid ${accentColor}40`,
        }}
      >
        {msg.avatar}
      </div>

      <div className={`flex flex-col ${isUser ? "items-end" : "items-start"} max-w-[72%] min-w-0`}>
        <div className={`flex items-center gap-2 mb-1.5 ${isUser ? "flex-row-reverse" : ""}`}>
          <span style={{ color: "#4b5563", fontSize: 11 }}>{msg.timestamp}</span>
          {msg.badge && (
            <span
              className="px-2 py-0.5 rounded"
              style={{
                background: "rgba(249,115,22,0.12)",
                border: "1px solid rgba(249,115,22,0.25)",
                color: "#fb923c",
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: "0.03em",
              }}
            >
              {msg.badge}
            </span>
          )}
          <span style={{ color: accentColor, fontSize: 13, fontWeight: 700 }}>{msg.username}</span>
        </div>

        <div
          className="px-4 py-3 rounded-2xl"
          style={{
            background: bubbleBg,
            border: `1px solid ${accentColor}22`,
            backdropFilter: "blur(16px)",
            borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
          }}
        >
          <p style={{ color: "#e5e7eb", fontSize: 14, lineHeight: 1.6, letterSpacing: "0.01em" }}>
            {msg.content}
          </p>
        </div>

        <ReactionPills
          reactions={msg.reactions}
          votes={msg.votes}
          align={isUser ? "right" : "left"}
          onReact={() => {}}
          onVote={() => {}}
        />
      </div>
    </div>
  );
}

// ─── Typing Indicator ──────────────────────────────────────────────────────────
function TypingDots({ username, side }: { username: string; side: "left" | "right" }) {
  return (
    <div className={`flex ${side === "right" ? "flex-row-reverse" : "flex-row"} items-center gap-3 mb-3 animate-fade-in`}>
      <div
        className="w-11 h-11 rounded-full flex items-center justify-center text-xl shrink-0"
        style={{
          background: side === "left"
            ? "radial-gradient(circle at 35% 35%, #b91c1c, #7f1d1d)"
            : "radial-gradient(circle at 35% 35%, #c2410c, #7c2d12)",
        }}
      >
        {side === "left" ? "🔥" : "⚡"}
      </div>
      <div
        className="flex items-center gap-1 px-4 py-2.5 rounded-2xl"
        style={{
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <span style={{ color: "#6b7280", fontSize: 12, marginRight: 6 }}>{username} is typing</span>
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="rounded-full"
            style={{
              width: 4, height: 4,
              background: "#f97316",
              animation: `typing-bounce 1s ease-in-out ${i * 0.18}s infinite`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Input Bar ─────────────────────────────────────────────────────────────────
function InputBar({ onSend, disabled }: { onSend: (text: string) => void; disabled?: boolean }) {
  const [value, setValue] = useState("");
  const [showEmojis, setShowEmojis] = useState(false);
  const [showRoasts, setShowRoasts] = useState(false);
  const [focused, setFocused] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const canSend = value.trim().length > 0 && !disabled;

  const send = () => {
    if (!canSend) return;
    onSend(value.trim());
    setValue("");
    ref.current?.focus();
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <div className="relative">
      {showRoasts && (
        <div
          className="absolute bottom-full left-0 right-0 mb-2 rounded-2xl p-3 z-50"
          style={{ background: "#1c1512", border: "1px solid rgba(220,38,38,0.2)", boxShadow: "0 -12px 40px rgba(0,0,0,0.6)" }}
        >
          <p style={{ color: "#4b5563", fontSize: 10, letterSpacing: "0.08em", marginBottom: 10, fontWeight: 600 }}>
            QUICK ROASTS
          </p>
          <div className="flex flex-col gap-1">
            {QUICK_ROASTS.map((r, i) => (
              <button
                key={i}
                onClick={() => { setValue(r); setShowRoasts(false); ref.current?.focus(); }}
                className="text-left px-3 py-2 rounded-xl transition-colors hover:bg-white/5"
                style={{ color: "#d1d5db", fontSize: 13, border: "1px solid transparent" }}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      {showEmojis && (
        <div
          className="absolute bottom-full right-0 mb-2 p-3 rounded-2xl z-50"
          style={{ background: "#1c1512", border: "1px solid rgba(245,158,11,0.2)", boxShadow: "0 -12px 40px rgba(0,0,0,0.6)" }}
        >
          <div className="grid grid-cols-4 gap-2">
            {EMOJIS.map(e => (
              <button
                key={e}
                onClick={() => { setValue(p => p + e); setShowEmojis(false); ref.current?.focus(); }}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-xl hover:scale-125 transition-transform"
                style={{ background: "rgba(255,255,255,0.06)" }}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      )}

      <div
        className="flex items-center gap-2 px-3 py-2.5 rounded-2xl transition-all duration-200"
        style={{
          background: "rgba(255,255,255,0.05)",
          border: focused ? "1px solid rgba(249,115,22,0.4)" : "1px solid rgba(255,255,255,0.08)",
          boxShadow: focused ? "0 0 0 3px rgba(249,115,22,0.07)" : "none",
        }}
      >
        <button
          onClick={() => { setShowRoasts(p => !p); setShowEmojis(false); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl shrink-0 transition-all hover:scale-105"
          style={{
            background: showRoasts ? "rgba(220,38,38,0.18)" : "rgba(255,255,255,0.07)",
            border: showRoasts ? "1px solid rgba(220,38,38,0.35)" : "1px solid rgba(255,255,255,0.09)",
            color: showRoasts ? "#f87171" : "#9ca3af",
          }}
        >
          <span style={{ fontSize: 12 }}>🔥</span>
          <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.04em" }}>ROAST</span>
        </button>

        <textarea
          ref={ref}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={onKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={disabled ? "Spectators can't send messages" : "Drop your roast here... 🔥"}
          rows={1}
          disabled={disabled}
          className="flex-1 resize-none bg-transparent outline-none"
          style={{
            color: "#f1f5f9",
            fontSize: 14,
            lineHeight: 1.5,
            maxHeight: 72,
            overflowY: "auto",
            caretColor: "#f97316",
            opacity: disabled ? 0.4 : 1,
          }}
        />

        <button
          onClick={() => { setShowEmojis(p => !p); setShowRoasts(false); }}
          className="w-9 h-9 flex items-center justify-center rounded-xl shrink-0 transition-all hover:scale-110"
          style={{
            background: showEmojis ? "rgba(245,158,11,0.12)" : "rgba(255,255,255,0.06)",
            border: showEmojis ? "1px solid rgba(245,158,11,0.3)" : "1px solid rgba(255,255,255,0.08)",
            color: showEmojis ? "#f59e0b" : "#6b7280",
          }}
        >
          <Smile size={15} />
        </button>

        <button
          onClick={send}
          disabled={!canSend}
          className="w-9 h-9 flex items-center justify-center rounded-xl shrink-0 transition-all"
          style={{
            background: canSend ? "linear-gradient(135deg, #dc2626, #ea580c)" : "rgba(255,255,255,0.05)",
            border: "none",
            color: canSend ? "#fff" : "#374151",
            boxShadow: canSend ? "0 0 18px rgba(234,88,12,0.5)" : "none",
            cursor: canSend ? "pointer" : "not-allowed",
            transform: canSend ? "scale(1)" : "scale(0.97)",
          }}
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  );
}

// ─── Main Chat Room ────────────────────────────────────────────────────────────
export function ChatRoom({ battleId, isSpectator = false }: ChatRoomProps) {
  const myId = getMyUserId();
  const [messages, setMessages] = useState<Message[]>([]);
  const [typing, setTyping] = useState<{ name: string; side: "left" | "right" }[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const handleWSMessage = useCallback((msg: WSMessage) => {
    if (msg.type === "chat" && msg.battle_id === battleId) {
      const payload = msg.payload as { content?: string; username?: string } | undefined;
      const content = payload?.content ?? String(msg.payload ?? "");
      const senderId = msg.sender_id ?? "unknown";
      const isMe = senderId === myId;
      const isSpec = isSpectator && !isMe;

      setMessages(prev => [...prev, {
        id: uid(),
        type: isMe ? "user" : (isSpec ? "spectator" : "opponent"),
        username: payload?.username ?? senderId.slice(0, 8),
        avatar: isMe ? "⚡" : "🔥",
        content,
        timestamp: now(),
        reactions: [{ emoji: "🔥", count: 0 }, { emoji: "😂", count: 0 }],
        votes: { up: 0, down: 0 },
      }]);
    }
  }, [battleId, myId, isSpectator]);

  const { send } = useWebSocket({
    onMessage: handleWSMessage,
    onOpen: () => {
      // Tell the server to join this battle as fighter or spectator
      if (isSpectator) {
        send({ type: "spectate", battle_id: battleId });
      }
    },
  });

  const handleSend = useCallback((text: string) => {
    // Optimistic local add
    setMessages(prev => [...prev, {
      id: uid(),
      type: "user",
      username: "You",
      avatar: "⚡",
      content: text,
      timestamp: now(),
      reactions: [{ emoji: "🔥", count: 0 }, { emoji: "😂", count: 0 }],
      votes: { up: 0, down: 0 },
    }]);

    // Send via WebSocket
    send({
      type: "chat",
      battle_id: battleId,
      payload: { content: text },
    });
  }, [send, battleId]);

  return (
    <div
      className="flex flex-col h-screen w-screen"
      style={{ background: "#130f0c" }}
    >
      {/* ── Round Header ── */}
      <div
        className="flex items-center justify-center gap-4 py-3 px-5 shrink-0"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="h-px flex-1" style={{ background: "linear-gradient(90deg, transparent, rgba(249,115,22,0.25))" }} />
        <span style={{ color: "#6b7280", fontSize: 11, letterSpacing: "0.14em", fontWeight: 600 }}>
          {battleId ? `BATTLE · ${battleId.slice(0, 8).toUpperCase()}` : "ROAST ARENA"}
          {isSpectator && " · SPECTATING"}
        </span>
        <div className="h-px flex-1" style={{ background: "linear-gradient(270deg, transparent, rgba(249,115,22,0.25))" }} />
      </div>

      {/* ── Messages ── */}
      <div
        className="flex-1 overflow-y-auto px-4 py-4"
        style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(249,115,22,0.12) transparent" }}
      >
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <p style={{ color: "rgba(255,255,255,0.15)", fontSize: 13, letterSpacing: "0.1em" }}>
              {isSpectator ? "Waiting for fighters to roast..." : "Be the first to drop a roast 🔥"}
            </p>
          </div>
        )}
        <div className="flex flex-col gap-4">
          {messages.map(msg => (
            <MsgBubble key={msg.id} msg={msg} />
          ))}
          {typing.map(t => (
            <TypingDots key={t.name} username={t.name} side={t.side} />
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Input ── */}
      <div
        className="px-4 py-3 shrink-0"
        style={{ background: "#0f0c0a", borderTop: "1px solid rgba(255,255,255,0.06)" }}
      >
        <InputBar onSend={handleSend} disabled={isSpectator} />
      </div>
    </div>
  );
}