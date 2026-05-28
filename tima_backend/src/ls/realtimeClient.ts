import WebSocket from "ws";
import { env } from "../config/env.js";
import { STOCK_CODE_SET } from "../config/sectors.js";
import type { NormalizedTicker } from "../types/market.js";
import type { LSAuthClient } from "./authClient.js";
import { normalizeLSTicker } from "../services/tickerNormalizer.js";

interface RealtimeCallbacks {
  onTicker: (ticker: NormalizedTicker) => void;
  onStatus: (status: { connected: boolean; reconnectAttempt: number; reason?: string }) => void;
  onError?: (error: Error) => void;
}

export class LSRealtimeClient {
  private socket: WebSocket | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private staleTimer: NodeJS.Timeout | null = null;
  private reconnectAttempt = 0;
  private stopped = false;
  private lastMessageAt = 0;
  private token = "";

  constructor(
    private readonly authClient: LSAuthClient,
    private readonly codes: string[],
    private readonly callbacks: RealtimeCallbacks,
  ) {}

  start(): void {
    this.stopped = false;
    void this.connect();
  }

  stop(): void {
    this.stopped = true;
    this.clearTimers();
    if (this.socket) {
      this.unsubscribeAll();
      this.socket.close();
      this.socket = null;
    }
  }

  private async connect(): Promise<void> {
    if (this.stopped) return;

    try {
      this.token = await this.authClient.getAccessToken();
      const socket = new WebSocket(env.lsWsUrl);
      this.socket = socket;

      socket.on("open", () => {
        this.reconnectAttempt = 0;
        this.lastMessageAt = Date.now();
        this.callbacks.onStatus({ connected: true, reconnectAttempt: this.reconnectAttempt });
        this.subscribeAll();
        this.startHeartbeat();
      });

      socket.on("message", (data) => {
        this.lastMessageAt = Date.now();
        const event = this.parseMessage(data);
        if (!event) return;
        const ticker = normalizeLSTicker(event);
        if (ticker && STOCK_CODE_SET.has(ticker.code)) {
          this.callbacks.onTicker(ticker);
        }
      });

      socket.on("pong", () => {
        this.lastMessageAt = Date.now();
      });

      socket.on("error", (error) => {
        this.callbacks.onError?.(error);
      });

      socket.on("close", (code, reason) => {
        this.callbacks.onStatus({
          connected: false,
          reconnectAttempt: this.reconnectAttempt,
          reason: `LS websocket closed: ${code} ${reason.toString()}`,
        });
        this.scheduleReconnect();
      });
    } catch (error) {
      this.callbacks.onError?.(error instanceof Error ? error : new Error(String(error)));
      this.scheduleReconnect();
    }
  }

  private subscribeAll(): void {
    for (const code of this.codes) {
      this.sendSubscription("3", code);
    }
  }

  private unsubscribeAll(): void {
    for (const code of this.codes) {
      this.sendSubscription("4", code);
    }
  }

  private sendSubscription(trType: "3" | "4", code: string): void {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;

    this.socket.send(
      JSON.stringify({
        header: {
          token: this.token,
          tr_type: trType,
        },
        body: {
          tr_cd: "US3",
          tr_key: this.makeTrKey(code),
        },
      }),
    );
  }

  private makeTrKey(code: string): string {
    return `U${code}`.padEnd(10, " ");
  }

  private startHeartbeat(): void {
    this.clearTimers();

    this.heartbeatTimer = setInterval(() => {
      if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
      this.socket.ping();
    }, env.lsHeartbeatMs);

    this.staleTimer = setInterval(() => {
      if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
      if (Date.now() - this.lastMessageAt <= env.lsStaleMs) return;

      this.callbacks.onStatus({
        connected: false,
        reconnectAttempt: this.reconnectAttempt,
        reason: "LS websocket stale timeout",
      });
      this.socket.terminate();
      this.scheduleReconnect();
    }, Math.max(5000, Math.floor(env.lsStaleMs / 2)));
  }

  private scheduleReconnect(): void {
    if (this.stopped || this.reconnectTimer) return;
    this.clearTimers();
    this.reconnectAttempt += 1;
    const delay = Math.min(env.reconnectMaxMs, env.reconnectMinMs * 2 ** (this.reconnectAttempt - 1));
    this.callbacks.onStatus({
      connected: false,
      reconnectAttempt: this.reconnectAttempt,
      reason: `reconnect in ${delay}ms`,
    });

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.connect();
    }, delay);
  }

  private clearTimers(): void {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    if (this.staleTimer) clearInterval(this.staleTimer);
    this.heartbeatTimer = null;
    this.staleTimer = null;
  }

  private parseMessage(data: WebSocket.RawData): unknown | null {
    try {
      const text = Buffer.isBuffer(data) ? data.toString("utf8") : data.toString();
      return JSON.parse(text);
    } catch {
      return null;
    }
  }
}
