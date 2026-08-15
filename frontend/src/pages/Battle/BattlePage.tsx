import { useCallback, useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router";
import { ChatRoom, type BattleEndPayload, type BattleResultData } from "../../app/components/roast/ChatRoom";
import { WinnerScreen } from "./components/WinnerScreen";
import { ROUTES } from "../../app/config";
import { useWS } from "../../app/WSContext";

export default function BattlePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const battleId = params.get("battle_id") ?? "";
  const isSpectator = params.get("spectate") === "true";

  const [endContext, setEndContext] = useState<BattleEndPayload | null>(null);
  const [result, setResult] = useState<BattleResultData | null>(null);
  const { subscribe, connect, disconnect } = useWS();

  // Owns the WebSocket connection for the page's full lifetime — including
  // through the ChatRoom -> WinnerScreen swap once the battle ends. ChatRoom
  // itself no longer disconnects on unmount (it's a shared app-wide
  // singleton); if it did, the connection would drop the instant the battle
  // ended, right when battle_result still needs to arrive.
  useEffect(() => {
    connect();
    return () => disconnect("battle page unmount");
  }, [connect, disconnect]);

  // Owned independently of ChatRoom (which unmounts as soon as endContext is
  // set) so a battle_result that lands after that swap — the AI judge call +
  // DB write can take a few seconds — is still received instead of lost.
  // This subscription lives as long as the user stays on this battle at all.
  useEffect(() => {
    return subscribe((msg) => {
      if (msg.type !== "battle_result") return;
      if (msg.battle_id && msg.battle_id !== battleId) return;
      if (
        !msg.winner_id || !msg.loser_id ||
        typeof msg.winner_elo_before !== "number" || typeof msg.winner_elo_after !== "number" ||
        typeof msg.loser_elo_before !== "number" || typeof msg.loser_elo_after !== "number" ||
        typeof msg.elo_delta !== "number"
      ) return;
      setResult({
        byForfeit: msg.by_forfeit === true,
        winnerId: msg.winner_id,
        loserId: msg.loser_id,
        winnerEloBefore: msg.winner_elo_before,
        winnerEloAfter: msg.winner_elo_after,
        loserEloBefore: msg.loser_elo_before,
        loserEloAfter: msg.loser_elo_after,
        eloDelta: msg.elo_delta,
      });
    });
  }, [subscribe, battleId]);

  const handleBattleEnd = useCallback((payload: BattleEndPayload) => {
    setEndContext(payload);
  }, []);

  if (endContext) {
    return (
      <WinnerScreen
        endContext={endContext}
        result={result}
        battleId={battleId}
        onRematch={() => navigate(ROUTES.MATCHMAKING)}
        onViewLeaderboard={() => navigate(ROUTES.LEADERBOARD)}
        onGoHome={() => navigate(ROUTES.HOME)}
      />
    );
  }

  return (
    // ChatRoom sizes itself to 100dvh; an h-screen (100vh) wrapper here would
    // clip it back to the taller, URL-bar-hidden height on mobile.
    <div className="relative w-full" style={{ height: "100dvh" }}>
      <ChatRoom
        battleId={battleId}
        isSpectator={isSpectator}
        onBattleEnd={handleBattleEnd}
      />
    </div>
  );
}
