/**
 * RoastBattleApp — now delegates to the real ChatRoom component.
 * The mock data / simulated opponent behaviour has been removed.
 * battleId and isSpectator are passed in from BattlePage via URL params.
 */
import { ChatRoom } from "./ChatRoom";

interface Props {
  battleId: string;
  isSpectator?: boolean;
}

export function RoastBattleApp({ battleId, isSpectator = false }: Props) {
  return <ChatRoom battleId={battleId} isSpectator={isSpectator} />;
}
