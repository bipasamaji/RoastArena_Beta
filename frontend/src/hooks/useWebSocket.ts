import { useEffect, useRef, useCallback } from "react";
import { WS_BASE_URL } from "../services/api";
import { getStoredAccessToken } from "../store";

import type { Character } from "../types";

export type WSMessageType =
  | "find_match"
  | "match_found"
  | "matchmaking_failed"
  | "chat"
  | "spectate"
  | "end_battle";

export interface WSMessage {
  type: WSMessageType | string;
  battle_id?: string;
  sender_id?: string;
  payload?: unknown;
  ts?: number;
  matchId?: string;
  yourCharacter?: Character;
  opponentCharacter?: Character;
  fighter1?: string;
  fighter2?: string;
  fighter1Alias?: string;
  fighter2Alias?: string;
}

type MessageHandler = (msg: WSMessage) => void;

interface UseWebSocketOptions {
  /** Called when the socket connects successfully. */
  onOpen?: () => void;
  /** Called on every incoming message. */
  onMessage?: MessageHandler;
  /** Called when the socket closes (code, reason). */
  onClose?: (ev: CloseEvent) => void;
  /** Called on socket error. */
  onError?: (ev: Event) => void;
  /** Set to false to prevent auto-connection. */
  enabled?: boolean;
}

interface UseWebSocketReturn {
  /** Send a structured message (no-op if not connected). */
  send: (msg: WSMessage) => void;
  /** True if the socket is currently OPEN. */
  isConnected: boolean;
  /** Manually close the connection. */
  close: () => void;
}

/**
 * Manages a single persistent WebSocket connection to the rhy arena server.
 * The JWT access token is appended as a `?token=` query parameter so the
 * Go hub can authenticate the user before upgrading the connection.
 */
export function useWebSocket(options: UseWebSocketOptions = {}): UseWebSocketReturn {
  const { onOpen, onMessage, onClose, onError, enabled = true } = options;

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const connectedRef = useRef(false);

  // Keep latest callbacks in refs so the socket handlers don't go stale.
  const onOpenRef = useRef(onOpen);
  const onMessageRef = useRef(onMessage);
  const onCloseRef = useRef(onClose);
  const onErrorRef = useRef(onError);

  useEffect(() => { onOpenRef.current = onOpen; }, [onOpen]);
  useEffect(() => { onMessageRef.current = onMessage; }, [onMessage]);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  const connect = useCallback(() => {
    const token = getStoredAccessToken();
    if (!token) return; // not logged in — don't connect
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const url = `${WS_BASE_URL}/ws?token=${encodeURIComponent(token)}`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      connectedRef.current = true;
      onOpenRef.current?.();
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data as string) as WSMessage;
        onMessageRef.current?.(msg);
      } catch {
        // ignore malformed frames
      }
    };

    ws.onclose = (ev) => {
      connectedRef.current = false;
      onCloseRef.current?.(ev);
      // Auto-reconnect after 3 s if not intentionally closed
      if (ev.code !== 1000) {
        reconnectTimer.current = setTimeout(connect, 3000);
      }
    };

    ws.onerror = (ev) => {
      onErrorRef.current?.(ev);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close(1000, "component unmount");
      wsRef.current = null;
      connectedRef.current = false;
    };
  }, [enabled, connect]);

  const send = useCallback((msg: WSMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ ...msg, ts: Date.now() }));
    }
  }, []);

  const close = useCallback(() => {
    if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    wsRef.current?.close(1000, "manual close");
  }, []);

  return { send, isConnected: connectedRef.current, close };
}
