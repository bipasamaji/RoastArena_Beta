import { useState, useRef, KeyboardEvent } from "react";
import { Send, Smile, Flame } from "lucide-react";

const QUICK_ROASTS = [
  "Your comeback is still loading... 💀",
  "You roast like a toaster at sea level 🌊",
  "Even autocorrect gave up on you 📱",
  "I've seen better burns on ice 🧊",
  "Talking to you is like buffering at 1% 📡",
];

const EMOJIS = ["🔥", "😂", "💀", "⚡", "🎯", "👑", "🃏", "💥"];

interface ChatInputProps {
  onSend: (message: string) => void;
  onTyping: () => void;
}

export function ChatInput({ onSend, onTyping }: ChatInputProps) {
  const [input, setInput] = useState("");
  const [showEmojis, setShowEmojis] = useState(false);
  const [showRoasts, setShowRoasts] = useState(false);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const hasInput = input.trim().length > 0;

  const send = () => {
    if (!hasInput) return;
    onSend(input.trim());
    setInput("");
    inputRef.current?.focus();
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="relative">
      {/* Quick roasts */}
      {showRoasts && (
        <div
          className="absolute bottom-full left-0 right-0 mb-2 rounded-2xl p-3 animate-slide-in-center"
          style={{
            background: "#141010",
            border: "1px solid rgba(220,38,38,0.2)",
            boxShadow: "0 -8px 32px rgba(0,0,0,0.5)",
            zIndex: 50,
          }}
        >
          <div style={{ color: "#4b5563", fontSize: 9, fontFamily: "Orbitron, monospace", letterSpacing: "0.1em", marginBottom: 10 }}>
            QUICK ROASTS
          </div>
          <div className="flex flex-col gap-1">
            {QUICK_ROASTS.map((roast, i) => (
              <button
                key={i}
                onClick={() => { setInput(roast); setShowRoasts(false); inputRef.current?.focus(); }}
                className="text-left px-3 py-2 rounded-xl transition-all duration-150 hover:bg-white/5"
                style={{
                  color: "#d1d5db",
                  fontFamily: "Rajdhani, sans-serif",
                  fontSize: 13,
                  border: "1px solid rgba(255,255,255,0.05)",
                }}
              >
                {roast}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Emoji picker */}
      {showEmojis && (
        <div
          className="absolute bottom-full right-0 mb-2 p-3 rounded-2xl animate-slide-in-center"
          style={{
            background: "#141010",
            border: "1px solid rgba(245,158,11,0.2)",
            boxShadow: "0 -8px 32px rgba(0,0,0,0.5)",
            zIndex: 50,
          }}
        >
          <div className="grid grid-cols-4 gap-2">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => { setInput(p => p + emoji); setShowEmojis(false); inputRef.current?.focus(); }}
                className="w-9 h-9 flex items-center justify-center rounded-xl hover:scale-125 transition-transform text-xl"
                style={{ background: "rgba(255,255,255,0.05)" }}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main input row */}
      <div
        className="flex items-center gap-2 px-3 py-2.5 rounded-2xl transition-all duration-200"
        style={{
          background: "rgba(255,255,255,0.04)",
          border: focused
            ? "1px solid rgba(249,115,22,0.45)"
            : "1px solid rgba(255,255,255,0.07)",
          boxShadow: focused ? "0 0 0 3px rgba(249,115,22,0.06)" : "none",
        }}
      >
        {/* Quick roast toggle */}
        <button
          onClick={() => { setShowRoasts(p => !p); setShowEmojis(false); }}
          className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl transition-all hover:scale-105"
          style={{
            background: showRoasts ? "rgba(220,38,38,0.15)" : "rgba(255,255,255,0.05)",
            border: showRoasts ? "1px solid rgba(220,38,38,0.35)" : "1px solid rgba(255,255,255,0.07)",
            color: showRoasts ? "#f87171" : "#6b7280",
          }}
        >
          <Flame size={12} />
          <span style={{ fontFamily: "Rajdhani, sans-serif", fontSize: 11, letterSpacing: "0.04em" }}>ROAST</span>
        </button>

        {/* Textarea */}
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => { setInput(e.target.value); onTyping(); }}
          onKeyDown={handleKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Drop your roast here... 🔥"
          rows={1}
          className="flex-1 resize-none bg-transparent outline-none"
          style={{
            color: "#f1f5f9",
            fontFamily: "Rajdhani, sans-serif",
            fontSize: 14,
            lineHeight: 1.5,
            maxHeight: 72,
            overflowY: "auto",
            caretColor: "#f97316",
          }}
        />

        {/* Emoji toggle */}
        <button
          onClick={() => { setShowEmojis(p => !p); setShowRoasts(false); }}
          className="shrink-0 w-8 h-8 flex items-center justify-center rounded-xl transition-all hover:scale-110"
          style={{
            background: showEmojis ? "rgba(245,158,11,0.12)" : "rgba(255,255,255,0.05)",
            border: showEmojis ? "1px solid rgba(245,158,11,0.3)" : "1px solid rgba(255,255,255,0.07)",
            color: showEmojis ? "#f59e0b" : "#6b7280",
          }}
        >
          <Smile size={14} />
        </button>

        {/* Send */}
        <button
          onClick={send}
          disabled={!hasInput}
          className="shrink-0 w-9 h-9 flex items-center justify-center rounded-xl transition-all duration-200 hover:scale-110"
          style={{
            background: hasInput
              ? "linear-gradient(135deg, #dc2626, #ea580c)"
              : "rgba(255,255,255,0.05)",
            border: hasInput ? "none" : "1px solid rgba(255,255,255,0.07)",
            color: hasInput ? "#fff" : "#374151",
            boxShadow: hasInput ? "0 0 16px rgba(234,88,12,0.4)" : "none",
            cursor: hasInput ? "pointer" : "not-allowed",
          }}
        >
          <Send size={14} />
        </button>
      </div>

      {/* Char hint */}
      {input.length > 0 && (
        <div className="flex justify-end mt-1 px-1">
          <span style={{ color: input.length > 200 ? "#ef4444" : "#1f2937", fontFamily: "Share Tech Mono, monospace", fontSize: 9 }}>
            {input.length}/280
          </span>
        </div>
      )}
    </div>
  );
}
