import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router"; // Assuming react-router v6+ or react-router-dom
import { ChatRoom } from "../../app/components/roast/ChatRoom";
import { WinnerScreen } from "./components/WinnerScreen";

export default function BattlePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const battleId = params.get("battle_id") ?? "";
  const isSpectator = params.get("spectate") === "true";

  // Example state to track if the battle is over and who won.
  // In a real scenario, you'd likely listen to a WebSocket event to update these.
  const [isGameOver, setIsGameOver] = useState(false);
  const [winner, setWinner] = useState<{ name: string; avatar?: string } | null>(null);

  // This function would be passed down to ChatRoom or triggered by your WS context
  const handleBattleEnd = (winnerData: { name: string; avatar?: string }) => {
    setWinner(winnerData);
    setIsGameOver(true);
  };

  return (
    <div className="relative w-full h-screen">
      <ChatRoom 
        battleId={battleId} 
        isSpectator={isSpectator} 
        // Pass a callback if ChatRoom determines when the battle ends
        // onBattleEnd={handleBattleEnd} 
      />

      {isGameOver && (
        <WinnerScreen
          winnerName={winner?.name || "Unknown"}
          winnerAvatar={winner?.avatar}
          onRematch={() => {
            // Logic to queue for a new match
            navigate('/matchmaking');
          }}
          onGoHome={() => {
            navigate('/');
          }}
        />
      )}
    </div>
  );
}