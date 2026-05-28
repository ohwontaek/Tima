import { useEffect, useRef } from "react";
import { env } from "../config/env";
import { useMarketStore } from "../store/marketStore";
import type { MarketSnapshot, ServerEvent } from "../types/market";

export const useMarketSocket = (): void => {
  const reconnectTimerRef = useRef<number | null>(null);
  const heartbeatTimerRef = useRef<number | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);

  useEffect(() => {
    let disposed = false;

    const clearTimers = (): void => {
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (heartbeatTimerRef.current) window.clearInterval(heartbeatTimerRef.current);
      reconnectTimerRef.current = null;
      heartbeatTimerRef.current = null;
    };

    const fetchInitialSnapshot = async (): Promise<void> => {
      const response = await fetch(`${env.apiBaseUrl}/api/sectors`);
      if (!response.ok) {
        throw new Error(`초기 섹터 조회 실패: ${response.status}`);
      }
      const snapshot = (await response.json()) as MarketSnapshot;
      useMarketStore.getState().applySnapshot(snapshot);
    };

    const connect = (): void => {
      if (disposed) return;

      useMarketStore.getState().setWsStatus("connecting");
      const socket = new WebSocket(env.wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        reconnectAttemptRef.current = 0;
        useMarketStore.getState().setWsStatus("open");
        heartbeatTimerRef.current = window.setInterval(() => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: "ping", ts: Date.now() }));
          }
        }, 25_000);
      };

      socket.onmessage = (message) => {
        try {
          const event = JSON.parse(message.data as string) as ServerEvent;
          useMarketStore.getState().applyServerEvent(event);
        } catch {
          useMarketStore.getState().setWsStatus("error", "수신 메시지 파싱 실패");
        }
      };

      socket.onerror = () => {
        useMarketStore.getState().setWsStatus("error", "브라우저 websocket 오류");
      };

      socket.onclose = () => {
        if (disposed) return;
        useMarketStore.getState().setWsStatus("closed", "브라우저 websocket 연결 종료");
        clearTimers();
        reconnectAttemptRef.current += 1;
        const delay = Math.min(30_000, 1000 * 2 ** (reconnectAttemptRef.current - 1));
        reconnectTimerRef.current = window.setTimeout(connect, delay);
      };
    };

    void fetchInitialSnapshot()
      .catch((error) => {
        useMarketStore.getState().setWsStatus("error", error instanceof Error ? error.message : String(error));
      })
      .finally(connect);

    return () => {
      disposed = true;
      clearTimers();
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, []);
};
