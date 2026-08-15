/**
 * WSContext.tsx — Singleton WebSocket connection shared across the entire app.
 *
 * Why this exists:
 *   Each component previously called useWebSocket() independently, creating
 *   a separate connection per mount. This caused the double-queue race condition:
 *   MatchmakingScreen would open a connection, unmount during AnimatePresence
 *   exit animation (old connection still alive), then re-mount and open a second.
 *   Both would send find_match, booking the user twice.
 *
 *   With this provider, there is exactly ONE WebSocket for the lifetime of the
 *   app session. Components subscribe to messages via callbacks; they never own
 *   the connection lifecycle.
 */

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useCallback,
  useState,
  type ReactNode,
} from "react";
import { WS_BASE_URL, ensureAccessToken } from "../services/api";
import type { Character } from "../types";

// ─── Types ────────────────────────────────────────────────────────────────────

export type WSMessageType =
  | "find_match"
  | "match_found"
  | "matchmaking_failed"
  | "already_queued"
  | "already_in_battle"
  | "cancel_queue"
  | "queue_cancelled"
  | "chat"
  | "spectate"
  | "end_battle"
  | "battle_ended"
  | "battle_timeout"
  | "battle_tick"
  | "opponent_disconnected"
  | "opponent_reconnected"
  | "chat_history"
  | "battle_result";

export interface WSMessage {
  type: WSMessageType | string;
  battle_id?: string;
  sender_id?: string;
  payload?: unknown;
  ts?: number;
  remaining?: number;          // battle_tick
  reconnect_deadline?: number; // opponent_disconnected (unix ms)
  messages?: WSMessage[];      // chat_history
  matchId?: string;
  yourCharacter?: Character;
  opponentCharacter?: Character;
  fighter1?: string;
  fighter2?: string;
  fighter1Alias?: string;
  fighter2Alias?: string;
  // battle_ended / battle_timeout — userID of a fighter who abandoned the
  // battle. They lose it outright; the AI judge is skipped. Empty/absent when
  // the battle simply ran out of clock.
  forfeited_by?: string;
  // battle_result — published once the archiver's AI judge has decided a winner
  by_forfeit?: boolean;
  winner_id?: string;
  loser_id?: string;
  winner_elo_before?: number;
  winner_elo_after?: number;
  loser_elo_before?: number;
  loser_elo_after?: number;
  elo_delta?: number;
}

type MessageHandler = (msg: WSMessage) => void;

interface WSContextValue {
  /** Send a message. No-op if not connected. */
  send: (msg: WSMessage) => void;
  /** True when the socket is OPEN. */
  isConnected: boolean;
  /** Subscribe to all incoming messages. Returns an unsubscribe function. */
  subscribe: (handler: MessageHandler) => () => void;
  /** Force a reconnect (e.g. after login / token refresh). */
  reconnect: () => void;
  connect: () => void;
  disconnect: (reason?: string) => void;
}

// ─── Context ──────────────────────────────────────────────────────────────────

const WSContext = createContext<WSContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function WSProvider({ children }: { children: ReactNode }) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  // Subscriber registry: id → handler
  const subscribers = useRef<Map<number, MessageHandler>>(new Map());
  const nextId = useRef(0);

  const broadcast = useCallback((msg: WSMessage) => {
    subscribers.current.forEach((handler) => {
      try {
        handler(msg);
      } catch (e) {
        console.error("[WSProvider] subscriber threw:", e);
      }
    });
  }, []);

  const connect = useCallback(() => {
    void (async () => {
      const token = await ensureAccessToken();
      if (!token) return;
      if (wsRef.current?.readyState === WebSocket.OPEN ||
          wsRef.current?.readyState === WebSocket.CONNECTING) return;

      const url = `${WS_BASE_URL}/ws?token=${encodeURIComponent(token)}`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current);
        reconnectTimer.current = null;
      }
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data as string) as WSMessage;
        broadcast(msg);
      } catch {
        // ignore malformed frames
      }
    };

    ws.onclose = (ev) => {
      setIsConnected(false);
      wsRef.current = null;
      // Auto-reconnect on abnormal close
      if (ev.code !== 1000 && ev.code !== 1001) {
        reconnectTimer.current = setTimeout(connect, 3000);
      }
    };

    ws.onerror = () => {
      // onclose will fire after onerror — reconnect is handled there
    };
    })();
  }, [broadcast]);

  // Cleanup only; connection is started manually by consumers.
  useEffect(() => {
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close(1000, "app unmount");
      wsRef.current = null;
    };
  }, []);

  const send = useCallback((msg: WSMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ ...msg, ts: Date.now() }));
    }
  }, []);

  const subscribe = useCallback((handler: MessageHandler) => {
    const id = ++nextId.current;
    subscribers.current.set(id, handler);
    return () => {
      subscribers.current.delete(id);
    };
  }, []);

  /** Force a reconnect — useful after login / token refresh */
  const reconnect = useCallback(() => {
    wsRef.current?.close(1000, "reconnect");
    wsRef.current = null;
    setIsConnected(false);
    connect();
  }, [connect]);

  const disconnect = useCallback((reason = "manual disconnect") => {
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current);
      reconnectTimer.current = null;
    }
    wsRef.current?.close(1000, reason);
    wsRef.current = null;
    setIsConnected(false);
  }, []);

  return (
    <WSContext.Provider value={{ send, isConnected, subscribe, reconnect, connect, disconnect }}>
      {children}
    </WSContext.Provider>
  );
}

// ─── Consumer Hook ────────────────────────────────────────────────────────────

/**
 * useWS — consumes the singleton WebSocket from WSProvider.
 *
 * Usage:
 *   const { send, isConnected, subscribe } = useWS();
 *
 *   useEffect(() => {
 *     return subscribe((msg) => {
 *       if (msg.type === "match_found") { ... }
 *     });
 *   }, [subscribe]);
 */
export function useWS(): WSContextValue {
  const ctx = useContext(WSContext);
  if (!ctx) {
    throw new Error("useWS must be used inside <WSProvider>");
  }
  return ctx;
}

