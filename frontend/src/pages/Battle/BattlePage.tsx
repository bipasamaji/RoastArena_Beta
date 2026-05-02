import { useSearchParams } from "react-router";
import { ChatRoom } from "../../app/components/roast/ChatRoom";

export default function BattlePage() {
  const [params] = useSearchParams();
  const battleId = params.get("battle_id") ?? "";
  const isSpectator = params.get("spectate") === "true";

  return <ChatRoom battleId={battleId} isSpectator={isSpectator} />;
}
