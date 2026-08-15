import { Link } from "react-router";
import type { BattleEndPayload, BattleResultData } from "../../../../app/components/roast/ChatRoom";
import { RA_COLORS, RA_FONTS, withAlpha } from "../../../../app/theme";
import { ROUTES } from "../../../../app/config";

interface WinnerScreenProps {
  endContext: BattleEndPayload;
  // null until the AI judge's battle_result arrives — BattlePage keeps
  // listening for it independently, so this can go from null -> populated
  // while this screen stays mounted, no re-fetch or refresh needed.
  result: BattleResultData | null;
  battleId: string;
  onRematch: () => void;
  onViewLeaderboard: () => void;
  onGoHome: () => void;
}

const CONFETTI = [
  { left: 8, top: 60, size: 12, color: RA_COLORS.pink, radius: "3px", rot: -20, delay: 0.1 },
  { left: 18, top: 30, size: 9, color: RA_COLORS.lime, radius: "50%", rot: 10, delay: 0.25 },
  { left: 30, top: 80, size: 10, color: RA_COLORS.purple, radius: "3px", rot: 30, delay: 0.05 },
  { left: 62, top: 40, size: 11, color: RA_COLORS.lime, radius: "3px", rot: -15, delay: 0.3 },
  { left: 74, top: 70, size: 9, color: RA_COLORS.pink, radius: "50%", rot: 5, delay: 0.15 },
  { left: 88, top: 35, size: 10, color: RA_COLORS.purple, radius: "3px", rot: 25, delay: 0.35 },
  { left: 50, top: 20, size: 8, color: RA_COLORS.lime, radius: "50%", rot: -10, delay: 0.2 },
  { left: 40, top: 100, size: 10, color: RA_COLORS.pink, radius: "3px", rot: 15, delay: 0.4 },
];

function initial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

export function WinnerScreen({ endContext, result, battleId, onRematch, onViewLeaderboard, onGoHome }: WinnerScreenProps) {
  const { reason, forfeitedBy, myId, myAlias, opponentAlias, isSpectator, fighter1Id } = endContext;
  const { byForfeit, winnerId, loserId, winnerEloBefore, winnerEloAfter, loserEloBefore, loserEloAfter, eloDelta } = result ?? {};

  const haveVerdict = Boolean(result);
  const winnerIsFighter1 = winnerId === fighter1Id;
  const iAmWinner = !isSpectator && myId === winnerId;
  const iAmLoser = !isSpectator && myId === loserId;

  const winnerAlias = isSpectator ? (winnerIsFighter1 ? myAlias : opponentAlias) : (iAmWinner ? myAlias : opponentAlias);
  const loserAlias = isSpectator ? (winnerIsFighter1 ? opponentAlias : myAlias) : (iAmWinner ? opponentAlias : myAlias);

  // The end event carries the forfeit before the verdict lands, so the copy is
  // already right during the "judge deliberating" window.
  const forfeit = byForfeit || Boolean(forfeitedBy);
  const iForfeited = !isSpectator && forfeitedBy === myId;

  const subline = forfeit
    ? iForfeited
      ? "You walked out mid-battle. Abandoning the arena is an automatic loss."
      : iAmWinner
        ? "Your opponent bailed mid-battle. Abandoning the arena hands you the win."
        : `@${loserAlias} bailed mid-battle. Abandoning the arena is an automatic loss.`
    : iAmLoser
      ? "You got cooked. The AI Judge has spoken — no refunds, no rematches on ego."
      : "Judged fair and square by the AI. No refunds, no rematches on ego.";

  const reasonLine = forfeit
    ? "Battle abandoned — forfeit, no judging."
    : reason === "battle_timeout"
      ? "Time ran out — the AI Judge scored the full transcript."
      : "The battle ended — the AI Judge scored what was said.";

  return (
    <div style={{ minHeight: "100vh", width: "100%", background: RA_COLORS.bg, position: "relative", overflow: "hidden", color: RA_COLORS.cream, fontFamily: RA_FONTS.body }}>
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: 0.6, backgroundImage: "radial-gradient(oklch(1 0 0 / 0.05) 1.6px, transparent 1.6px)", backgroundSize: "14px 14px" }} />
      <div style={{ position: "absolute", top: "-15%", left: "50%", transform: "translateX(-50%)", width: 700, height: 700, borderRadius: "50%", background: `radial-gradient(circle, ${withAlpha(RA_COLORS.lime, 0.28)}, transparent 70%)`, pointerEvents: "none" }} />

      {haveVerdict &&
        CONFETTI.map((c, i) => (
          <div
            key={i}
            style={{
              position: "absolute", left: `${c.left}%`, top: c.top, width: c.size, height: c.size,
              background: c.color, border: `2px solid ${RA_COLORS.cream}`, borderRadius: c.radius,
              transform: `rotate(${c.rot}deg)`, animation: `ra-drop-in .6s ease ${c.delay}s both`,
            }}
          />
        ))}

      <header style={{ position: "relative", zIndex: 3, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "16px clamp(14px, 4vw, 40px)", maxWidth: 1200, margin: "0 auto", flexWrap: "wrap" }}>
        <Link to={ROUTES.HOME} style={{ fontFamily: RA_FONTS.display, fontSize: 19, color: RA_COLORS.cream, textDecoration: "none" }}>
          ROAST<span style={{ color: RA_COLORS.pink }}>ARENA</span>
        </Link>
        <span style={{ fontFamily: RA_FONTS.mono, fontSize: 12, color: RA_COLORS.creamFaint }}>
          BATTLE · {battleId.slice(0, 8).toUpperCase()} · {isSpectator ? "SPECTATED" : "FINAL VERDICT"}
        </span>
      </header>

      <main style={{ position: "relative", zIndex: 2, maxWidth: 620, margin: "0 auto", padding: "20px clamp(16px, 5vw, 28px) 64px", textAlign: "center" }}>
        {!haveVerdict ? (
          <>
            <div style={{ fontSize: 56, marginBottom: 8, display: "inline-block", animation: "ra-crown-bounce 2.2s ease-in-out infinite" }}>{forfeit ? "🏳️" : "⚖️"}</div>
            <div style={{ fontFamily: RA_FONTS.display, fontSize: "clamp(26px,4vw,36px)", marginBottom: 12 }}>
              {forfeit ? (iForfeited ? "YOU FORFEITED" : "OPPONENT FORFEITED") : "THE JUDGE IS DELIBERATING"}
            </div>
            <p style={{ color: RA_COLORS.creamDim, fontSize: 15, marginBottom: 34 }}>
              {forfeit
                ? "Settling the ELO now — this updates automatically the moment it lands, no need to refresh."
                : "Scoring the transcript now — this updates automatically the moment the verdict lands, no need to refresh."}
            </p>
          </>
        ) : (
          <>
            <div style={{ fontSize: 56, marginBottom: 8, display: "inline-block", animation: "ra-crown-bounce 2.2s ease-in-out infinite" }}>👑</div>
            <div style={{ fontFamily: RA_FONTS.display, fontSize: "clamp(28px,5vw,44px)", lineHeight: 1.1, marginBottom: 8 }}>
              <span style={{ color: RA_COLORS.lime }}>{iAmWinner ? "YOU WIN" : `@${winnerAlias.toUpperCase()}`}</span>
              {!iAmWinner && <br />}
              {" "}WINS THE ARENA
            </div>
            <p style={{ color: RA_COLORS.creamDim, fontSize: 15.5, marginBottom: 10 }}>{subline}</p>
            <p style={{ color: RA_COLORS.creamFaint, fontSize: 12.5, marginBottom: 34, fontFamily: RA_FONTS.mono }}>{reasonLine}</p>

            {/* fighters */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 30, marginBottom: 34 }}>
              <div style={{ textAlign: "center" }}>
                <div style={{
                  width: 66, height: 66, margin: "0 auto 8px", borderRadius: "50%", border: `4px solid ${RA_COLORS.lime}`,
                  background: RA_COLORS.lime, display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: RA_FONTS.display, fontSize: 22, color: RA_COLORS.bg, boxShadow: `0 0 30px ${withAlpha(RA_COLORS.lime, 0.6)}`,
                }}>{initial(winnerAlias)}</div>
                <div style={{ fontWeight: 700, fontSize: 14.5 }}>@{winnerAlias}</div>
                <div style={{ fontFamily: RA_FONTS.display, fontSize: 13, color: RA_COLORS.lime, marginTop: 2 }}>WINNER</div>
              </div>
              <div style={{ fontFamily: RA_FONTS.display, fontSize: 20, color: RA_COLORS.creamFaint }}>vs</div>
              <div style={{ textAlign: "center", opacity: 0.6 }}>
                <div style={{
                  width: 56, height: 56, margin: "0 auto 8px", borderRadius: "50%", border: `3px solid ${withAlpha(RA_COLORS.cream, 0.5)}`,
                  background: RA_COLORS.bgChip, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: RA_FONTS.display, fontSize: 19,
                }}>{initial(loserAlias)}</div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>@{loserAlias}</div>
                <div style={{ fontFamily: RA_FONTS.mono, fontSize: 11, color: RA_COLORS.creamFaint, marginTop: 2 }}>COOKED</div>
              </div>
            </div>

            {/* ELO breakdown — real data */}
            {typeof winnerEloAfter === "number" && (
              <div style={{ border: `3px solid ${withAlpha(RA_COLORS.cream, 0.35)}`, borderRadius: 14, background: RA_COLORS.bgCard, padding: "16px 20px", marginBottom: 26, textAlign: "left" }}>
                <div style={{ fontFamily: RA_FONTS.mono, fontSize: 11, fontWeight: 700, color: RA_COLORS.purple, marginBottom: 10 }}>⚖ ELO CHANGE</div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderTop: `1px dashed ${withAlpha(RA_COLORS.cream, 0.2)}` }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>@{winnerAlias}</span>
                  <span style={{ fontFamily: RA_FONTS.display, fontSize: 12.5, color: RA_COLORS.lime }}>{winnerEloBefore} → {winnerEloAfter} (+{eloDelta})</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderTop: `1px dashed ${withAlpha(RA_COLORS.cream, 0.2)}` }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>@{loserAlias}</span>
                  <span style={{ fontFamily: RA_FONTS.display, fontSize: 12.5, color: RA_COLORS.pink }}>{loserEloBefore} → {loserEloAfter} (−{eloDelta})</span>
                </div>
              </div>
            )}

            {!isSpectator && typeof eloDelta === "number" && (
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 10, padding: "10px 20px", borderRadius: 999,
                border: `3px solid ${RA_COLORS.cream}`, background: iAmWinner ? RA_COLORS.lime : RA_COLORS.bgChip,
                color: iAmWinner ? RA_COLORS.bg : RA_COLORS.creamDim, fontFamily: RA_FONTS.display, fontSize: 14, marginBottom: 34,
                boxShadow: `4px 4px 0 ${RA_COLORS.pink}`,
              }}>
                {iAmWinner ? `+${eloDelta} ELO EARNED` : `−${eloDelta} ELO`}
              </div>
            )}
          </>
        )}

        <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
          <button
            onClick={onRematch}
            style={{
              padding: "16px 28px", borderRadius: 14, border: `4px solid ${RA_COLORS.cream}`, cursor: "pointer",
              fontFamily: RA_FONTS.display, fontSize: 14, color: RA_COLORS.cream, background: RA_COLORS.pink,
              boxShadow: `6px 6px 0 ${RA_COLORS.lime}`,
            }}
          >
            🔁 {isSpectator ? "FIND A BATTLE" : "REMATCH"}
          </button>
          <button
            onClick={onViewLeaderboard}
            style={{
              padding: "16px 26px", borderRadius: 14, border: `3px solid ${withAlpha(RA_COLORS.cream, 0.4)}`, cursor: "pointer",
              fontFamily: RA_FONTS.body, fontWeight: 700, fontSize: 14, color: RA_COLORS.cream, background: "transparent",
            }}
          >
            🏆 View Leaderboard
          </button>
          <button
            onClick={onGoHome}
            style={{
              padding: "16px 26px", borderRadius: 14, border: `3px solid ${withAlpha(RA_COLORS.cream, 0.4)}`, cursor: "pointer",
              fontFamily: RA_FONTS.body, fontWeight: 700, fontSize: 14, color: RA_COLORS.cream, background: "transparent",
            }}
          >
            Back to Arena
          </button>
        </div>
      </main>

      <style>{`
        @keyframes ra-drop-in { from { opacity: 0; transform: translateY(-16px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes ra-crown-bounce { 0%,100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-8px) rotate(4deg); } }
      `}</style>
    </div>
  );
}
