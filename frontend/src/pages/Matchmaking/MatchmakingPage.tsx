import { useState } from "react";
import { useNavigate } from "react-router";
import { AnimatePresence } from "motion/react";
import { LobbyScreen } from "../../app/components/matchmaking/LobbyScreen";
import { MatchmakingScreen } from "../../app/components/matchmaking/MatchmakingScreen";
import { VersusScreen } from "../../app/components/matchmaking/VersusScreen";
import { ROUTES } from "../../app/config";

type Screen = "lobby" | "searching" | "versus";

export default function MatchmakingPage() {
  const [screen, setScreen] = useState<Screen>("lobby");
  const [battleId, setBattleId] = useState<string>("");
  const navigate = useNavigate();

  return (
    <div
      style={{
        background: "#0e0e10",
        minHeight: "100vh",
        width: "100%",
        overflow: "hidden",
      }}
    >
      <AnimatePresence mode="wait">
        {screen === "lobby" && (
          <LobbyScreen key="lobby" onPlay={() => setScreen("searching")} />
        )}

        {screen === "searching" && (
          <MatchmakingScreen
            key="searching"
            onCancel={() => setScreen("lobby")}
            onMatchFound={(bid) => {
              setBattleId(bid);
              setScreen("versus");
            }}
          />
        )}

        {screen === "versus" && (
          <VersusScreen
            key="versus"
            battleId={battleId}
            onComplete={() => navigate(`${ROUTES.BATTLE}?battle_id=${battleId}`)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
