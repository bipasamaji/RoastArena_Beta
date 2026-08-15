import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router";
import { ThumbsUp, ThumbsDown, Smile, WifiOff, ClipboardCheck, ArrowLeft, X } from "lucide-react";
import { useWS, type WSMessage } from "../../../app/WSContext";
import { getStoredAccessToken } from "../../../store";
import { ROUTES } from "../../../app/config";
import { getMe, getArenaStats } from "../../../services/api";
import type { Character } from "../../../types";
import { RA_COLORS, RA_FONTS, withAlpha } from "../../../app/theme";
import { getCharacterEmoji } from "../../characterEmoji";
import { useIsMobile } from "../ui/use-mobile";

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

// Fired once, immediately, the moment battle_ended/battle_timeout arrives —
// deliberately does NOT wait for the AI judge's verdict. The judge call +
// DB write (battle_result) can take an unpredictable number of seconds, and
// this component is about to be unmounted by the parent once the battle is
// over; waiting here and then handing off a merged payload meant losing any
// battle_result that arrived after the hand-off, since nothing was left
// subscribed to hear it. BattlePage owns listening for battle_result itself
// (see BattlePage.tsx) precisely because it outlives ChatRoom.
export interface BattleEndPayload {
  reason: "battle_timeout" | "battle_ended";
  // userID of a fighter who abandoned the battle — they lose it outright and
  // the AI judge never runs. Empty when the battle ended on the clock.
  forfeitedBy: string;
  // Viewer context — WinnerScreen needs this to render "did I win" and to
  // show real aliases/characters instead of raw UUIDs.
  myId: string;
  myAlias: string;
  opponentAlias: string;
  yourCharacter: Character | null;
  opponentCharacter: Character | null;
  isSpectator: boolean;
  // Needed to correctly attribute myAlias/opponentAlias to winner/loser when
  // isSpectator is true — for spectators, myAlias always means "fighter1's
  // name" (see backend Hub.spectate), not "my own", since a spectator isn't
  // one of the two fighters.
  fighter1Id: string;
  fighter2Id: string;
}

// The AI judge's verdict — published separately (and later) as battle_result.
export interface BattleResultData {
  byForfeit: boolean;
  winnerId: string;
  loserId: string;
  winnerEloBefore: number;
  winnerEloAfter: number;
  loserEloBefore: number;
  loserEloAfter: number;
  eloDelta: number;
}

interface ChatRoomProps {
  battleId: string;
  isSpectator?: boolean;
  onBattleEnd?: (result: BattleEndPayload) => void;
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
// Matches the backend's Hub.BattleDuration (backend/internal/realtime/hub.go)
// — this is just the starting value for the local countdown; the first
// battle_tick from the server corrects it if they ever drift apart.
const BATTLE_DURATION = 180; // seconds

function getMyUserId(): string {
  try {
    const token = getStoredAccessToken();
    if (!token) return "";
    const payload = JSON.parse(atob(token.split(".")[1]));
    return (payload.sub as string) ?? "";
  } catch { return ""; }
}

function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}

// ─── Reaction Pills ────────────────────────────────────────────────────────────
function ReactionPills({ reactions, votes, align }: {
  reactions: Reaction[]; votes: { up: number; down: number }; align: "left" | "right";
}) {
  const [votedUp, setVotedUp] = useState(false);
  const [votedDown, setVotedDown] = useState(false);
  const [localVotes, setLocalVotes] = useState(votes);
  const [localReactions, setLocalReactions] = useState(reactions);

  const pill = (children: React.ReactNode, active = false, onClick?: () => void, key?: string) => (
    <button key={key} onClick={onClick}
      className="flex items-center gap-1 px-2.5 py-1 rounded-full transition-all hover:scale-105 active:scale-95"
      style={{
        background: active ? withAlpha(RA_COLORS.pink, 0.18) : "oklch(0.97 0.015 90 / 0.07)",
        border: active ? `1px solid ${withAlpha(RA_COLORS.pink, 0.4)}` : "1px solid oklch(0.97 0.015 90 / 0.09)",
        cursor: "pointer",
      }}
    >{children}</button>
  );

  return (
    <div className={`flex items-center gap-1.5 mt-2 flex-wrap ${align === "right" ? "justify-end" : "justify-start"}`}>
      {localReactions.map(r => pill(
        <><span style={{ fontSize: 12 }}>{r.emoji}</span><span style={{ color: RA_COLORS.creamFaint, fontSize: 11 }}>{r.count}</span></>,
        false,
        () => setLocalReactions(p => p.map(x => x.emoji === r.emoji ? { ...x, count: x.count + 1 } : x)),
        `react-${r.emoji}`
      ))}
      {pill(
        <><ThumbsUp size={10} style={{ color: votedUp ? RA_COLORS.lime : RA_COLORS.creamFainter }} /><span style={{ color: votedUp ? RA_COLORS.lime : RA_COLORS.creamFaint, fontSize: 11 }}>{localVotes.up}</span></>,
        votedUp,
        () => { if (!votedUp) { setLocalVotes(v => ({ ...v, up: v.up + 1 })); setVotedUp(true); } },
        "vote-up"
      )}
      {pill(
        <><ThumbsDown size={10} style={{ color: votedDown ? RA_COLORS.pink : RA_COLORS.creamFainter }} /><span style={{ color: votedDown ? RA_COLORS.pink : RA_COLORS.creamFaint, fontSize: 11 }}>{localVotes.down}</span></>,
        votedDown,
        () => { if (!votedDown) { setLocalVotes(v => ({ ...v, down: v.down + 1 })); setVotedDown(true); } },
        "vote-down"
      )}
    </div>
  );
}

// ─── Message Bubble ────────────────────────────────────────────────────────────
function MsgBubble({ msg }: { msg: Message }) {
  const isUser = msg.type === "user";
  const isSpec = msg.type === "spectator";

  if (isSpec) {
    return (
      <div className="flex items-start gap-2.5 py-2 px-1 animate-fade-in">
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 mt-0.5"
          style={{ background: "oklch(0.97 0.015 90 / 0.07)", border: "1px solid oklch(0.97 0.015 90 / 0.09)" }}>
          {msg.avatar}
        </div>
        <div>
          <div className="flex items-baseline gap-2 mb-0.5">
            <span style={{ color: RA_COLORS.creamFainter, fontSize: 12, fontWeight: 600 }}>{msg.username}</span>
            <span style={{ color: "oklch(0.4 0.02 90)", fontSize: 10 }}>{msg.timestamp}</span>
          </div>
          <p style={{ color: RA_COLORS.creamFainter, fontSize: 13, lineHeight: 1.45 }}>{msg.content}</p>
        </div>
      </div>
    );
  }

  // Matches the reference design: you = lime accent on a dark card bubble,
  // opponent = solid pink bubble with a purple shadow (and dark text, since
  // the bubble itself is a solid light-ish pink).
  const accent = isUser ? RA_COLORS.lime : RA_COLORS.pink;
  const shadowColor = isUser ? RA_COLORS.lime : RA_COLORS.purple;
  const bubbleBg = isUser ? RA_COLORS.bgCard : RA_COLORS.pink;
  const bubbleText = isUser ? "oklch(0.95 0.01 90)" : RA_COLORS.bg;

  return (
    <div className={`flex ${isUser ? "flex-row-reverse" : "flex-row"} items-end gap-2 md:gap-3 mb-1 animate-fade-in`}>
      <div className="w-9 h-9 md:w-11 md:h-11 rounded-full flex items-center justify-center text-lg md:text-xl shrink-0 mb-1"
        style={{
          background: accent,
          boxShadow: `0 2px 12px ${withAlpha(accent, 0.3)}`, border: `2px solid ${RA_COLORS.cream}`,
        }}>
        {msg.avatar}
      </div>
      <div className={`flex flex-col ${isUser ? "items-end" : "items-start"} max-w-[82%] md:max-w-[72%] min-w-0`}>
        <div className={`flex items-center gap-2 mb-1.5 ${isUser ? "flex-row-reverse" : ""}`}>
          <span style={{ color: RA_COLORS.creamFainter, fontSize: 11 }}>{msg.timestamp}</span>
          {msg.badge && (
            <span className="px-2 py-0.5 rounded"
              style={{ background: withAlpha(RA_COLORS.lime, 0.12), border: `1px solid ${withAlpha(RA_COLORS.lime, 0.3)}`, color: RA_COLORS.lime, fontSize: 10, fontWeight: 600 }}>
              {msg.badge}
            </span>
          )}
          <span style={{ color: accent, fontSize: 13, fontWeight: 700 }}>{msg.username}</span>
        </div>
        <div className="px-3 py-2.5 md:px-4 md:py-3"
          style={{
            background: bubbleBg, border: `3px solid ${withAlpha(RA_COLORS.cream, 0.5)}`,
            borderRadius: isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
            boxShadow: `4px 4px 0 ${withAlpha(shadowColor, 0.6)}`,
            // Long unbroken strings (URLs, keysmash) must wrap instead of
            // pushing the bubble past the viewport edge on a narrow screen.
            overflowWrap: "anywhere",
          }}>
          <p style={{ color: bubbleText, fontSize: 13.5, lineHeight: 1.55, fontWeight: isUser ? 500 : 600 }}>{msg.content}</p>
        </div>
        <ReactionPills reactions={msg.reactions} votes={msg.votes} align={isUser ? "right" : "left"} />
      </div>
    </div>
  );
}

// ─── Typing Indicator ──────────────────────────────────────────────────────────
function TypingDots({ username, side }: { username: string; side: "left" | "right" }) {
  return (
    <div className={`flex ${side === "right" ? "flex-row-reverse" : "flex-row"} items-center gap-3 mb-3 animate-fade-in`}>
      <div className="w-11 h-11 rounded-full flex items-center justify-center text-xl shrink-0"
        style={{ background: side === "left" ? RA_COLORS.purple : RA_COLORS.pink }}>
        {side === "left" ? "🔥" : "⚡"}
      </div>
      <div className="flex items-center gap-1 px-4 py-2.5 rounded-2xl"
        style={{ background: "oklch(0.97 0.015 90 / 0.05)", border: "1px solid oklch(0.97 0.015 90 / 0.08)" }}>
        <span style={{ color: RA_COLORS.creamFainter, fontSize: 12, marginRight: 6 }}>{username} is typing</span>
        {[0, 1, 2].map(i => (
          <div key={i} className="rounded-full"
            style={{ width: 4, height: 4, background: RA_COLORS.pink, animation: `typing-bounce 1s ease-in-out ${i * 0.18}s infinite` }} />
        ))}
      </div>
    </div>
  );
}

// ─── Input Bar ─────────────────────────────────────────────────────────────────
function InputBar({ onSend, onLeave, disabled }: { onSend: (text: string) => void; onLeave: () => void; disabled?: boolean }) {
  const isMobile = useIsMobile();
  const [value, setValue] = useState("");
  const [showEmojis, setShowEmojis] = useState(false);
  const [showRoasts, setShowRoasts] = useState(false);
  const [focused, setFocused] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const canSend = value.trim().length > 0 && !disabled;

  // A full 220-char bar wraps to roughly six lines on a phone. Cap the growth
  // anyway so a long one can never swallow the whole chat — past the cap it
  // scrolls, but by then you can already see most of what you typed.
  const maxInputHeight = isMobile ? 176 : 132;

  // Grow the box to fit what's been typed instead of clipping it to one line
  // and scrolling it out of sight. Height has to be reset to auto first or
  // scrollHeight only ever reports the current (already grown) height, so the
  // box could grow but never shrink back after a delete.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, maxInputHeight)}px`;
  }, [value, maxInputHeight]);

  const send = () => {
    if (!canSend) return;
    onSend(value.trim());
    setValue("");
    ref.current?.focus();
  };

  // Declared once and placed differently per breakpoint (see the two rows
  // below) rather than duplicated into a mobile and a desktop copy.
  const leaveBtn = (
    <button onClick={onLeave} title="Leave battle"
      className="flex items-center justify-center rounded-xl shrink-0 transition-all hover:scale-105"
      style={{ width: 32, height: 32, background: "transparent", border: `2px solid ${withAlpha(RA_COLORS.cream, 0.3)}`, color: RA_COLORS.creamDim }}>
      <ArrowLeft size={14} />
    </button>
  );

  const roastBtn = (
    <button onClick={() => { setShowRoasts(p => !p); setShowEmojis(false); }}
      className="flex items-center gap-1.5 px-2 md:px-3 py-1.5 rounded-xl shrink-0 transition-all hover:scale-105"
      style={{ background: showRoasts ? withAlpha(RA_COLORS.pink, 0.18) : "oklch(0.97 0.015 90 / 0.07)", border: showRoasts ? `1px solid ${withAlpha(RA_COLORS.pink, 0.35)}` : "1px solid oklch(0.97 0.015 90 / 0.09)", color: showRoasts ? RA_COLORS.pink : RA_COLORS.creamFaint }}>
      <span style={{ fontSize: 12 }}>🔥</span>
      {/* Label drops on phones — the flame alone carries it. */}
      <span className="hidden sm:inline" style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.04em" }}>ROAST</span>
    </button>
  );

  const emojiBtn = (
    <button onClick={() => { setShowEmojis(p => !p); setShowRoasts(false); }}
      className="w-9 h-9 flex items-center justify-center rounded-xl shrink-0 transition-all hover:scale-110"
      style={{ background: showEmojis ? withAlpha(RA_COLORS.lime, 0.12) : "oklch(0.97 0.015 90 / 0.06)", border: showEmojis ? `1px solid ${withAlpha(RA_COLORS.lime, 0.3)}` : "1px solid oklch(0.97 0.015 90 / 0.08)", color: showEmojis ? RA_COLORS.lime : RA_COLORS.creamFaint }}>
      <Smile size={15} />
    </button>
  );

  return (
    <div className="relative">
      {showRoasts && (
        <div className="absolute bottom-full left-0 right-0 mb-2 rounded-2xl p-3 z-50"
          style={{ background: RA_COLORS.bgDark, border: `1px solid ${withAlpha(RA_COLORS.pink, 0.2)}`, boxShadow: "0 -12px 40px rgba(0,0,0,0.6)" }}>
          <p style={{ color: RA_COLORS.creamFainter, fontSize: 10, letterSpacing: "0.08em", marginBottom: 10, fontWeight: 600 }}>QUICK ROASTS</p>
          <div className="flex flex-col gap-1">
            {QUICK_ROASTS.map((r, i) => (
              <button key={i} onClick={() => { setValue(r); setShowRoasts(false); ref.current?.focus(); }}
                className="text-left px-3 py-2 rounded-xl transition-colors hover:bg-white/5"
                style={{ color: RA_COLORS.creamDim, fontSize: 13 }}>{r}</button>
            ))}
          </div>
        </div>
      )}
      {showEmojis && (
        <div className="absolute bottom-full right-0 mb-2 p-3 rounded-2xl z-50"
          style={{ background: RA_COLORS.bgDark, border: `1px solid ${withAlpha(RA_COLORS.lime, 0.2)}`, boxShadow: "0 -12px 40px rgba(0,0,0,0.6)" }}>
          <div className="grid grid-cols-4 gap-2">
            {EMOJIS.map(e => (
              <button key={e} onClick={() => { setValue(p => p + e); setShowEmojis(false); ref.current?.focus(); }}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-xl hover:scale-125 transition-transform"
                style={{ background: "oklch(0.97 0.015 90 / 0.06)" }}>{e}</button>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-col gap-2 px-3 py-2.5 md:px-4 md:py-3.5 rounded-2xl transition-colors duration-200"
        style={{
          background: RA_COLORS.bgCard,
          border: focused ? `4px solid ${RA_COLORS.pink}` : `4px solid ${RA_COLORS.cream}`,
          boxShadow: `6px 6px 0 ${withAlpha(RA_COLORS.lime, 0.6)}`,
        }}>
        {/* On a phone the text gets a full-width row of its own. Sharing the
            row with three buttons left it about 180px wide, so a 220-char bar
            wrapped to ~11 lines and most of it was never on screen at once. */}
        <div className={isMobile ? "w-full" : "flex items-center gap-2"}>
          {!isMobile && leaveBtn}
          {!isMobile && roastBtn}
          <textarea ref={ref} value={value} onChange={e => setValue(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            placeholder={disabled ? "Spectators can't send messages" : "type your hardest bar... make it count"}
            rows={1} disabled={disabled} maxLength={220}
            className={`${isMobile ? "w-full" : "flex-1"} min-w-0 resize-none bg-transparent outline-none`}
            // 16px is deliberate: iOS Safari zooms the whole page in when a
            // focused input's text is smaller than that. Height is driven by
            // the auto-grow effect above, not by rows.
            style={{ color: RA_COLORS.cream, fontFamily: RA_FONTS.body, fontSize: 16, lineHeight: 1.4, maxHeight: maxInputHeight, overflowY: "auto", caretColor: RA_COLORS.pink, opacity: disabled ? 0.4 : 1 }} />
          {!isMobile && emojiBtn}
        </div>
        <div className="flex items-center gap-2">
          {isMobile && (
            <>
              {leaveBtn}
              {roastBtn}
              {emojiBtn}
            </>
          )}
          <span className={isMobile ? "ml-auto" : ""} style={{ fontFamily: RA_FONTS.mono, fontSize: 11, color: RA_COLORS.creamFainter, whiteSpace: "nowrap" }}>
            {value.length}/220
            <span className="hidden sm:inline"> CHARS</span>
          </span>
          <button onClick={send} disabled={!canSend}
            className={`rounded-xl shrink-0 transition-all ${isMobile ? "" : "ml-auto"}`}
            style={{
              padding: "9px 16px", fontFamily: RA_FONTS.display, fontSize: 12,
              background: canSend ? RA_COLORS.pink : "oklch(0.97 0.015 90 / 0.05)",
              border: canSend ? `3px solid ${RA_COLORS.cream}` : "none",
              color: canSend ? RA_COLORS.cream : "oklch(0.4 0.02 90)",
              boxShadow: canSend ? `4px 4px 0 ${RA_COLORS.purple}` : "none",
              cursor: canSend ? "pointer" : "not-allowed",
            }}>
            THROW IT 🔥
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Roast Cheat Sheet ─────────────────────────────────────────────────────────
// The opponent's traits, ready to copy. Desktop docks it as a sidebar next to
// the chat; phones get it as a dismissible bottom sheet, since a 320px sidebar
// beside a 360px screen isn't a layout. It used to be `hidden md:flex`, so on a
// phone the ROAST AMMO button toggled something that could never be seen.
function CheatSheetPanel({ character, copiedTrait, onCopy, onClose, mobile }: {
  character: Character;
  copiedTrait: string | null;
  onCopy: (trait: string) => void;
  onClose: () => void;
  mobile: boolean;
}) {
  return (
    <div
      className={mobile
        ? "flex flex-col rounded-t-3xl animate-sheet-up relative"
        : "flex flex-col w-80 shrink-0 border-l animate-slide-in relative"}
      style={{
        background: mobile ? RA_COLORS.bgDark : withAlpha(RA_COLORS.bgDark, 0.9),
        borderColor: withAlpha(RA_COLORS.cream, 0.15),
        borderTop: mobile ? `3px solid ${withAlpha(RA_COLORS.pink, 0.35)}` : undefined,
        maxHeight: mobile ? "68dvh" : undefined,
      }}
    >
      <div className="p-4 border-b flex items-center justify-between shrink-0" style={{ borderColor: withAlpha(RA_COLORS.cream, 0.1) }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: RA_COLORS.creamFaint, letterSpacing: "0.1em" }}>
          TARGET WEAKNESSES
        </span>
        {mobile ? (
          <button onClick={onClose} className="flex items-center justify-center rounded-lg"
            style={{ width: 28, height: 28, background: "oklch(0.97 0.015 90 / 0.07)", color: RA_COLORS.creamDim }}>
            <X size={15} />
          </button>
        ) : (
          <span style={{ fontSize: 10, color: RA_COLORS.pink, fontWeight: 700 }}>CLICK TO COPY</span>
        )}
      </div>

      {/* Profile Summary */}
      <div className="p-4 border-b flex flex-col gap-2 shrink-0" style={{ borderColor: withAlpha(RA_COLORS.cream, 0.1) }}>
        <div className="flex items-center gap-2">
          <span className="text-2xl">{getCharacterEmoji(character.name)}</span>
          <span style={{ fontSize: 14, fontWeight: 700, color: RA_COLORS.cream }}>{character.name}</span>
        </div>
        <p style={{ fontSize: 11, color: RA_COLORS.creamFainter, lineHeight: 1.5 }}>
          {character.description}
        </p>
      </div>

      {/* Traits List */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5" style={{ scrollbarWidth: "none" }}>
        {character.roastTraits.map((trait, index) => (
          <button
            key={index}
            onClick={() => onCopy(trait)}
            className="w-full text-left p-3 rounded-xl transition-all duration-200 hover:bg-white/5 active:scale-[0.98] border cursor-pointer group"
            style={{ background: "oklch(0.97 0.015 90 / 0.02)", borderColor: "oklch(0.97 0.015 90 / 0.06)" }}
          >
            <div className="flex items-start gap-2.5">
              <span style={{ color: RA_COLORS.pink }} className="group-hover:scale-110 transition-transform">🔥</span>
              <p style={{ fontSize: 12, color: RA_COLORS.creamDim, lineHeight: 1.5 }} className="group-hover:text-white transition-colors">
                {trait}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Tiny Copied Toast */}
      {copiedTrait && (
        <div className="absolute bottom-4 left-4 right-4 text-xs py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 shadow-lg animate-fade-in"
          style={{ background: RA_COLORS.lime, color: RA_COLORS.bg, fontWeight: 700 }}>
          <ClipboardCheck size={14} />
          <span>Copied roast ammo!</span>
        </div>
      )}
    </div>
  );
}

// ─── Main Chat Room ────────────────────────────────────────────────────────────
export function ChatRoom({ battleId, isSpectator = false, onBattleEnd }: ChatRoomProps) {
  const myId = getMyUserId();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { send, subscribe, connect, isConnected } = useWS();

  const [myAlias, setMyAlias] = useState<string>("You");
  const [opponentAlias, setOpponentAlias] = useState<string>("Opponent");

  // Character role assignments
  const [yourCharacter, setYourCharacter] = useState<Character | null>(null);
  const [opponentCharacter, setOpponentCharacter] = useState<Character | null>(null);
  // null = "user hasn't chosen", which resolves to open on desktop (the sidebar
  // sits beside the chat and costs nothing) and closed on phones (it's a
  // full-width sheet that would bury the chat on arrival).
  const [cheatSheetPref, setCheatSheetPref] = useState<boolean | null>(null);
  const [copiedTrait, setCopiedTrait] = useState<string | null>(null);
  // Leaving mid-battle is a forfeit now, so both exits ask first.
  const [confirmLeave, setConfirmLeave] = useState(false);

  // Spectator matching IDs
  const [fighter1Id, setFighter1Id] = useState<string>("");
  const [fighter2Id, setFighter2Id] = useState<string>("");

  const [messages, setMessages] = useState<Message[]>([]);
  const [typing] = useState<{ name: string; side: "left" | "right" }[]>([]);
  const [watching, setWatching] = useState<number | null>(null);
  const [remainingTime, setRemainingTime] = useState(BATTLE_DURATION);
  const [battleOver, setBattleOver] = useState(false);
  const [opponentDisconnected, setOpponentDisconnected] = useState(false);
  const [reconnectDeadline, setReconnectDeadline] = useState<number | null>(null);
  const [reconnectCountdown, setReconnectCountdown] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const localTickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Guards onBattleEnd against firing twice (e.g. if a duplicate end event
  // ever slips through) — see the case "battle_timeout"/"battle_ended" below.
  const endFiredRef = useRef(false);

  // Connect (idempotent) in case this ever mounts without a parent that
  // already did. Deliberately does NOT disconnect on unmount — the
  // WebSocket is a single app-wide singleton (see WSContext.tsx), and this
  // component unmounts the instant the battle ends (swapped out for
  // WinnerScreen), which is exactly when battle_result still needs to
  // arrive. BattlePage owns connect/disconnect for the page's full lifetime.
  useEffect(() => {
    connect();
  }, [connect]);

  useEffect(() => {
    let mounted = true;
    getMe()
      .then((me) => {
        if (mounted && me?.alias) setMyAlias(me.alias);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Load characters from cache on mount (sessionStorage)
  useEffect(() => {
    try {
      const cachedSelf = sessionStorage.getItem(`battle_char_self_${battleId}`);
      const cachedOpp = sessionStorage.getItem(`battle_char_opp_${battleId}`);
      if (cachedSelf) {
        const char = JSON.parse(cachedSelf);
        setYourCharacter(char);
        setMyAlias(char.name);
      }
      if (cachedOpp) {
        const char = JSON.parse(cachedOpp);
        setOpponentCharacter(char);
        setOpponentAlias(char.name);
      }
    } catch (e) {
      console.error("Failed to load cached characters:", e);
    }
  }, [battleId]);

  // Live "watching" count for the header pill. There's no per-battle
  // spectator broadcast from the backend, so this is the arena-wide total —
  // real, just not battle-specific — rather than a fabricated number.
  useEffect(() => {
    let mounted = true;
    const poll = () => getArenaStats().then((s) => { if (mounted) setWatching(s.total_spectators); }).catch(() => {});
    poll();
    const t = setInterval(poll, 10000);
    return () => { mounted = false; clearInterval(t); };
  }, []);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  // Join battle as spectator if needed
  useEffect(() => {
    if (isConnected && isSpectator && battleId) {
      send({ type: "spectate", battle_id: battleId });
    }
  }, [isConnected, isSpectator, battleId, send]);

  // Local smooth countdown (runs between server ticks)
  useEffect(() => {
    localTickRef.current = setInterval(() => {
      setRemainingTime(t => Math.max(0, t - 1));
    }, 1000);
    return () => { if (localTickRef.current) clearInterval(localTickRef.current); };
  }, []);

  // Reconnect countdown display
  useEffect(() => {
    if (!reconnectDeadline) return;
    const interval = setInterval(() => {
      const secsLeft = Math.max(0, Math.round((reconnectDeadline - Date.now()) / 1000));
      setReconnectCountdown(secsLeft);
      if (secsLeft === 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [reconnectDeadline]);

  // Copy trait to clipboard
  const handleCopyTrait = (trait: string) => {
    navigator.clipboard.writeText(trait);
    setCopiedTrait(trait);
    setTimeout(() => setCopiedTrait(null), 1500);
  };

  // WS message subscription
  useEffect(() => {
    return subscribe((msg: WSMessage) => {
      // Only handle messages for this battle
      if (msg.battle_id && msg.battle_id !== battleId) return;
      if (msg.matchId && msg.matchId !== battleId) return;

      switch (msg.type) {
        case "match_found": {
          const yourChar = msg.yourCharacter;
          const oppChar = msg.opponentCharacter;
          if (yourChar) {
            setYourCharacter(yourChar);
            setMyAlias(yourChar.name);
          } else if (msg.fighter1Alias) {
            setMyAlias(msg.fighter1Alias);
          }
          if (oppChar) {
            setOpponentCharacter(oppChar);
            setOpponentAlias(oppChar.name);
          } else if (msg.fighter2Alias) {
            setOpponentAlias(msg.fighter2Alias);
          }
          if (msg.fighter1) setFighter1Id(msg.fighter1);
          if (msg.fighter2) setFighter2Id(msg.fighter2);
          break;
        }

        case "chat_history": {
          if (!msg.messages) return;
          const historyMessages = msg.messages.map((m: WSMessage) => {
            const payload = m.payload as { content?: string; username?: string } | undefined;
            const content = payload?.content ?? String(m.payload ?? "");
            const senderId = m.sender_id ?? "unknown";
            const isSelf = senderId === myId;

            // Set correct avatars based on character assignments
            let avatarEmoji = "🔥";
            if (isSpectator) {
              if (senderId === fighter1Id && yourCharacter) {
                avatarEmoji = getCharacterEmoji(yourCharacter.name);
              } else if (senderId === fighter2Id && opponentCharacter) {
                avatarEmoji = getCharacterEmoji(opponentCharacter.name);
              }
            } else {
              avatarEmoji = isSelf
                ? (yourCharacter ? getCharacterEmoji(yourCharacter.name) : "⚡")
                : (opponentCharacter ? getCharacterEmoji(opponentCharacter.name) : "🔥");
            }

            const type = isSpectator
              ? (senderId === fighter1Id ? "user" : "opponent")
              : (isSelf ? "user" : "opponent");

            return {
              id: uid(),
              type,
              username: payload?.username ?? (isSelf ? myAlias : opponentAlias),
              avatar: avatarEmoji,
              content,
              timestamp: now(),
              reactions: [{ emoji: "🔥", count: 0 }, { emoji: "😂", count: 0 }],
              votes: { up: 0, down: 0 },
            };
          });
          setMessages(historyMessages as Message[]);
          break;
        }

        case "chat": {
          if (msg.sender_id === myId) return;
          const payload = msg.payload as { content?: string; username?: string } | undefined;
          const content = payload?.content ?? String(msg.payload ?? "");
          const senderId = msg.sender_id ?? "unknown";

          let avatarEmoji = "🔥";
          if (isSpectator) {
            if (senderId === fighter1Id && yourCharacter) {
              avatarEmoji = getCharacterEmoji(yourCharacter.name);
            } else if (senderId === fighter2Id && opponentCharacter) {
              avatarEmoji = getCharacterEmoji(opponentCharacter.name);
            }
          } else {
            avatarEmoji = opponentCharacter ? getCharacterEmoji(opponentCharacter.name) : "🔥";
          }

          const type = isSpectator
            ? (senderId === fighter1Id ? "user" : "opponent")
            : "opponent";

          setMessages(prev => [...prev, {
            id: uid(),
            type,
            username: payload?.username ?? opponentAlias,
            avatar: avatarEmoji,
            content,
            timestamp: now(),
            reactions: [{ emoji: "🔥", count: 0 }, { emoji: "😂", count: 0 }],
            votes: { up: 0, down: 0 },
          }]);
          break;
        }

        case "battle_tick":
          if (typeof msg.remaining === "number") {
            setRemainingTime(msg.remaining);
          }
          break;

        case "battle_timeout":
        case "battle_ended":
          if (localTickRef.current) clearInterval(localTickRef.current);
          setBattleOver(true);
          // Fire immediately — do NOT wait for battle_result here. This
          // component is about to be unmounted by the parent (BattlePage),
          // so it must hand off now; BattlePage listens for battle_result
          // itself since it outlives this component.
          if (!endFiredRef.current) {
            endFiredRef.current = true;
            onBattleEnd?.({
              reason: msg.type === "battle_timeout" ? "battle_timeout" : "battle_ended",
              forfeitedBy: msg.forfeited_by ?? "",
              myId,
              myAlias,
              opponentAlias,
              yourCharacter,
              opponentCharacter,
              isSpectator,
              fighter1Id,
              fighter2Id,
            });
          }
          break;

        case "opponent_disconnected":
          setOpponentDisconnected(true);
          if (msg.reconnect_deadline) {
            setReconnectDeadline(msg.reconnect_deadline);
          }
          break;

        case "opponent_reconnected":
          setOpponentDisconnected(false);
          setReconnectDeadline(null);
          break;
      }
    });
  }, [subscribe, battleId, myId, isSpectator, yourCharacter, opponentCharacter, myAlias, opponentAlias, fighter1Id, fighter2Id, onBattleEnd]);

  const handleSend = useCallback((text: string) => {
    if (isSpectator || battleOver || opponentDisconnected) return;

    const myEmoji = yourCharacter ? getCharacterEmoji(yourCharacter.name) : "⚡";

    // Optimistic local add
    setMessages(prev => [...prev, {
      id: uid(), type: "user", username: myAlias, avatar: myEmoji, content: text,
      timestamp: now(),
      reactions: [{ emoji: "🔥", count: 0 }, { emoji: "😂", count: 0 }],
      votes: { up: 0, down: 0 },
    }]);

    // Send via the shared WS with the opponent username embedded in the internal PAYLOAD object
    send({
      type: "chat",
      battle_id: battleId,
      payload: {
          content: text,
          username: myAlias
      }
    });
  }, [send, battleId, isSpectator, battleOver, opponentDisconnected, myAlias, yourCharacter]);

  const timerPercent = (remainingTime / BATTLE_DURATION) * 100;
  const timerColor = remainingTime > 30 ? RA_COLORS.lime : remainingTime > 12 ? "oklch(0.75 0.18 80)" : RA_COLORS.pink;
  const timerLabel = `${Math.floor(remainingTime / 60)}:${String(remainingTime % 60).padStart(2, "0")}`;

  const showCheatSheet = cheatSheetPref ?? !isMobile;
  const hasCheatSheet = Boolean(opponentCharacter) && !isSpectator;

  // Spectators aren't in the battle, and once it's over there's nothing left to
  // forfeit — only a live fighter gets the "are you sure" gate.
  const handleLeave = useCallback(() => {
    if (isSpectator || battleOver) {
      navigate(ROUTES.HOME);
      return;
    }
    setConfirmLeave(true);
  }, [isSpectator, battleOver, navigate]);

  return (
    <div
      className="flex flex-col w-full"
      style={{
        background: RA_COLORS.bg,
        fontFamily: RA_FONTS.body,
        position: "relative",
        // 100dvh rather than h-screen/100vh: on mobile browsers 100vh is the
        // tallest the viewport ever gets, so the input bar ended up hidden
        // behind the URL bar. w-full rather than w-screen, which overflows
        // horizontally by the scrollbar width.
        height: "100dvh",
        overflow: "hidden",
      }}
    >
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: 0.5, backgroundImage: "radial-gradient(oklch(1 0 0 / 0.05) 1.6px, transparent 1.6px)", backgroundSize: "14px 14px" }} />

      {/* ── Header ── */}
      <div className="flex items-center gap-2 md:gap-4 py-2 md:py-3 px-3 md:px-8 shrink-0 relative"
        style={{ zIndex: 3 }}>
        <button
          onClick={handleLeave}
          className="shrink-0"
          style={{ fontFamily: RA_FONTS.display, fontSize: 15, color: RA_COLORS.cream, background: "none", border: "none", cursor: "pointer", padding: 0 }}
        >
          ROAST<span style={{ color: RA_COLORS.pink }}>ARENA</span>
        </button>

        <div className="h-px flex-1 min-w-0" style={{ background: `linear-gradient(90deg, transparent, ${withAlpha(RA_COLORS.pink, 0.15)}, transparent)` }} />

        {/* Roast Sheet Toggle Button */}
        {hasCheatSheet && (
          <button
            onClick={() => setCheatSheetPref(!showCheatSheet)}
            className="flex items-center gap-1.5 px-2.5 md:px-3 py-1.5 rounded-xl shrink-0 transition-all hover:scale-105 active:scale-95 text-xs font-semibold cursor-pointer"
            style={{
              background: showCheatSheet ? withAlpha(RA_COLORS.pink, 0.15) : "oklch(0.97 0.015 90 / 0.04)",
              border: showCheatSheet ? `1px solid ${withAlpha(RA_COLORS.pink, 0.3)}` : "1px solid oklch(0.97 0.015 90 / 0.08)",
              color: showCheatSheet ? RA_COLORS.pink : RA_COLORS.creamDim,
            }}
          >
            ⚔️<span className="hidden sm:inline"> ROAST AMMO</span>
          </button>
        )}

        <div className="flex items-center gap-1.5 shrink-0" style={{
          padding: "5px 10px", borderRadius: 999, border: `3px solid ${withAlpha(RA_COLORS.cream, 0.35)}`,
          background: RA_COLORS.bgCard, fontSize: 11, fontWeight: 700, color: RA_COLORS.cream, whiteSpace: "nowrap",
        }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: RA_COLORS.pink, display: "inline-block", animation: "blink-dot 1.3s infinite" }} />
          {watching !== null ? watching.toLocaleString() : "—"}
          <span className="hidden sm:inline">&nbsp;WATCHING</span>
          {isSpectator && <span className="hidden sm:inline">&nbsp;· SPECTATING</span>}
        </div>
      </div>

      {/* ── Timer ──
          The design this is adapted from assumes a best-of-3 format (round
          dots, "ROUND X OF 3"). The backend only has a single continuous
          timed round — no round boundaries, no per-round scoring — so the
          round tracker is dropped entirely and only the countdown remains.
          Opponent-disconnect state is already communicated by the banner
          below. */}
      <div className="shrink-0" style={{ position: "relative", zIndex: 2, maxWidth: 520, margin: isMobile ? "2px auto 8px" : "6px auto 20px", padding: isMobile ? "0 14px" : "0 24px", textAlign: "center", width: "100%", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ flex: 1, height: isMobile ? 8 : 10, borderRadius: 999, border: `2px solid ${withAlpha(RA_COLORS.cream, 0.4)}`, background: RA_COLORS.bgCard, overflow: "hidden" }}>
            <div className="transition-all duration-1000" style={{ width: `${timerPercent}%`, height: "100%", background: `linear-gradient(90deg, ${RA_COLORS.pink}, ${timerColor})` }} />
          </div>
          <div style={{ fontFamily: RA_FONTS.display, fontSize: isMobile ? 15 : 18, minWidth: 48, color: RA_COLORS.cream }}>{timerLabel}</div>
        </div>
      </div>

      {/* ── Duel header — who's fighting ── */}
      <div className="shrink-0" style={{ position: "relative", zIndex: 2, maxWidth: 700, margin: isMobile ? "0 auto 10px" : "0 auto 20px", padding: isMobile ? "0 14px" : "0 24px", width: "100%", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <div style={{
            width: isMobile ? 30 : 38, height: isMobile ? 30 : 38, flexShrink: 0,
            borderRadius: "50%", border: `3px solid ${RA_COLORS.cream}`, background: RA_COLORS.lime,
            display: "flex", alignItems: "center", justifyContent: "center", fontFamily: RA_FONTS.display, fontSize: 13, color: RA_COLORS.bg,
          }}>
            {yourCharacter ? getCharacterEmoji(yourCharacter.name) : initial(myAlias)}
          </div>
          <div className="truncate" style={{ fontWeight: 700, fontSize: isMobile ? 12.5 : 14.5, color: RA_COLORS.cream }}>{myAlias}</div>
        </div>
        <div className="shrink-0" style={{ fontFamily: RA_FONTS.display, fontSize: 13, color: RA_COLORS.creamFainter, transform: "rotate(-6deg)" }}>VS</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexDirection: "row-reverse", minWidth: 0 }}>
          <div style={{
            width: isMobile ? 30 : 38, height: isMobile ? 30 : 38, flexShrink: 0,
            borderRadius: "50%", border: `3px solid ${RA_COLORS.cream}`, background: RA_COLORS.pink,
            display: "flex", alignItems: "center", justifyContent: "center", fontFamily: RA_FONTS.display, fontSize: 13, color: RA_COLORS.cream,
          }}>
            {opponentCharacter ? getCharacterEmoji(opponentCharacter.name) : initial(opponentAlias)}
          </div>
          <div className="truncate" style={{ fontWeight: 700, fontSize: isMobile ? 12.5 : 14.5, color: RA_COLORS.cream }}>{opponentAlias}</div>
        </div>
      </div>

      {/* ── Opponent Disconnected Banner ── */}
      {opponentDisconnected && (
        <div className="flex items-center justify-center gap-3 px-5 py-2.5 shrink-0"
          style={{ background: withAlpha(RA_COLORS.pink, 0.08), border: `1px solid ${withAlpha(RA_COLORS.pink, 0.2)}`, borderTop: "none" }}>
          <WifiOff size={14} style={{ color: RA_COLORS.pink }} />
          <span style={{ color: RA_COLORS.pink, fontSize: 12 }}>
            Opponent disconnected — waiting for reconnection ({reconnectCountdown}s)
          </span>
        </div>
      )}

      {/* ── Main Layout Body Area ── */}
      <div className="flex-1 flex min-h-0 w-full relative">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 md:px-4 py-3 md:py-4"
          style={{ scrollbarWidth: "thin", scrollbarColor: `${withAlpha(RA_COLORS.pink, 0.12)} transparent`, overscrollBehavior: "contain" }}>
          {messages.length === 0 && (
            <div className="flex items-center justify-center h-full">
              <p style={{ color: "oklch(0.97 0.015 90 / 0.15)", fontSize: 13, letterSpacing: "0.1em" }}>
                {isSpectator ? "Waiting for fighters to roast..." : "Be the first to drop a roast 🔥"}
              </p>
            </div>
          )}
          <div className="flex flex-col gap-4">
            {messages.map(msg => <MsgBubble key={msg.id} msg={msg} />)}
            {typing.map(t => <TypingDots key={t.name} username={t.name} side={t.side} />)}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Roast cheat sheet — docked sidebar on desktop only */}
        {hasCheatSheet && showCheatSheet && !isMobile && opponentCharacter && (
          <CheatSheetPanel
            character={opponentCharacter}
            copiedTrait={copiedTrait}
            onCopy={handleCopyTrait}
            onClose={() => setCheatSheetPref(false)}
            mobile={false}
          />
        )}
      </div>

      {/* Roast cheat sheet — bottom sheet on phones */}
      {hasCheatSheet && showCheatSheet && isMobile && opponentCharacter && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end">
          <div className="flex-1" onClick={() => setCheatSheetPref(false)}
            style={{ background: "oklch(0 0 0 / 0.55)" }} />
          <CheatSheetPanel
            character={opponentCharacter}
            copiedTrait={copiedTrait}
            onCopy={handleCopyTrait}
            onClose={() => setCheatSheetPref(false)}
            mobile
          />
        </div>
      )}

      {/* ── Input ── */}
      <div className="px-3 md:px-4 pt-2.5 md:pt-3 shrink-0"
        style={{
          background: RA_COLORS.bgDark,
          borderTop: `2px solid ${withAlpha(RA_COLORS.cream, 0.15)}`,
          // Clears the iOS home indicator so the send button isn't half under it.
          paddingBottom: `calc(10px + env(safe-area-inset-bottom, 0px))`,
        }}>
        <InputBar onSend={handleSend} onLeave={handleLeave} disabled={isSpectator || battleOver} />
      </div>

      {/* ── Leave confirmation — walking out forfeits the battle ── */}
      {confirmLeave && !battleOver && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-5"
          style={{ background: "oklch(0 0 0 / 0.7)" }}>
          <div className="w-full flex flex-col gap-4 rounded-2xl p-5"
            style={{ maxWidth: 380, background: RA_COLORS.bgCard, border: `4px solid ${RA_COLORS.cream}`, boxShadow: `6px 6px 0 ${RA_COLORS.pink}` }}>
            <div style={{ fontFamily: RA_FONTS.display, fontSize: 17, color: RA_COLORS.cream }}>LEAVE THE BATTLE?</div>
            <p style={{ color: RA_COLORS.creamDim, fontSize: 13.5, lineHeight: 1.5 }}>
              Walking out mid-battle is a forfeit — {opponentAlias} takes the win and you drop ELO. No judging, no takebacks.
            </p>
            <div className="flex gap-2.5">
              <button onClick={() => setConfirmLeave(false)}
                className="flex-1 rounded-xl"
                style={{ padding: "12px 14px", fontFamily: RA_FONTS.display, fontSize: 12, background: RA_COLORS.lime, color: RA_COLORS.bg, border: `3px solid ${RA_COLORS.cream}`, cursor: "pointer" }}>
                KEEP ROASTING
              </button>
              <button onClick={() => { setConfirmLeave(false); navigate(ROUTES.HOME); }}
                className="flex-1 rounded-xl"
                style={{ padding: "12px 14px", fontFamily: RA_FONTS.body, fontWeight: 700, fontSize: 13, background: "transparent", color: RA_COLORS.creamDim, border: `3px solid ${withAlpha(RA_COLORS.cream, 0.3)}`, cursor: "pointer" }}>
                Forfeit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Transitional overlay while the judge deliberates ── */}
      {battleOver && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center"
          style={{ background: withAlpha(RA_COLORS.bgDark, 0.94) }}>
          <div className="flex flex-col items-center gap-5 text-center px-8">
            <div className="text-6xl animate-bounce">⚖️</div>
            <h2 style={{ color: RA_COLORS.lime, fontSize: "1.8rem", fontFamily: RA_FONTS.display, letterSpacing: "0.05em" }}>
              BATTLE OVER
            </h2>
            <p style={{ color: RA_COLORS.creamDim, fontSize: 14 }}>The AI Judge is deliberating…</p>
          </div>
        </div>
      )}

      <style>{`
        @keyframes blink-dot { 0%,100%{opacity:1} 50%{opacity:.25} }
        @keyframes typing-bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
        @keyframes animate-fade-in { from{opacity:0;transform:translateY(4px)} to{opacity:1;transform:translateY(0)} }
        @keyframes slide-in { from{transform:translateX(100%)} to{transform:translateX(0)} }
        @keyframes sheet-up { from{transform:translateY(100%)} to{transform:translateY(0)} }
        .animate-fade-in { animation: animate-fade-in 0.2s ease-out both; }
        .animate-slide-in { animation: slide-in 0.25s cubic-bezier(0.16, 1, 0.3, 1) both; }
        .animate-sheet-up { animation: sheet-up 0.25s cubic-bezier(0.16, 1, 0.3, 1) both; }
      `}</style>
    </div>
  );
}
