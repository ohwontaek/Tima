import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "node:http";
import type { MarketSnapshot, ServerEvent } from "../types/market.js";

interface ClientState {
  socket: WebSocket;
  isAlive: boolean;
}

export class BroadcastService {
  private readonly wss: WebSocketServer;
  private readonly clients = new Map<WebSocket, ClientState>();
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private latestSnapshot: MarketSnapshot | null = null;
  private status: {
    lsConnected: boolean;
    reconnectAttempt: number;
    reason?: string;
  } = {
    lsConnected: false,
    reconnectAttempt: 0,
  };

  constructor(server: Server, path = "/ws") {
    this.wss = new WebSocketServer({ server, path });
  }

  start(): void {
    this.wss.on("connection", (socket) => {
      this.clients.set(socket, { socket, isAlive: true });

      socket.on("pong", () => {
        const client = this.clients.get(socket);
        if (client) client.isAlive = true;
      });

      socket.on("close", () => {
        this.clients.delete(socket);
        this.broadcastStatus();
      });

      socket.on("error", () => {
        this.clients.delete(socket);
      });

      if (this.latestSnapshot) {
        this.send(socket, { type: "snapshot", payload: this.latestSnapshot });
      }
      this.sendStatus(socket);
      this.broadcastStatus();
    });

    this.heartbeatTimer = setInterval(() => {
      for (const [socket, client] of this.clients.entries()) {
        if (!client.isAlive) {
          this.clients.delete(socket);
          socket.terminate();
          continue;
        }
        client.isAlive = false;
        socket.ping();
      }
    }, 30_000);
  }

  stop(): void {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.wss.close();
  }

  setSnapshot(snapshot: MarketSnapshot): void {
    this.latestSnapshot = snapshot;
    this.broadcast({ type: "snapshot", payload: snapshot });
  }

  broadcast(event: ServerEvent): void {
    const encoded = JSON.stringify(event);
    for (const [socket] of this.clients.entries()) {
      if (socket.readyState !== WebSocket.OPEN) {
        this.clients.delete(socket);
        continue;
      }
      socket.send(encoded);
    }
  }

  setLSStatus(status: { lsConnected: boolean; reconnectAttempt: number; reason?: string }): void {
    this.status = status;
    this.broadcastStatus();
  }

  private broadcastStatus(): void {
    this.broadcast({
      type: "status",
      payload: {
        ...this.status,
        clientCount: this.clients.size,
      },
    });
  }

  private sendStatus(socket: WebSocket): void {
    this.send(socket, {
      type: "status",
      payload: {
        ...this.status,
        clientCount: this.clients.size,
      },
    });
  }

  private send(socket: WebSocket, event: ServerEvent): void {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(event));
    }
  }
}
