import http from "node:http";
import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { SECTOR_DEFINITIONS } from "./config/sectors.js";
import { LSAuthClient } from "./ls/authClient.js";
import { LSRestClient } from "./ls/restClient.js";
import { LSRealtimeClient } from "./ls/realtimeClient.js";
import { BroadcastService } from "./services/broadcastService.js";
import { SectorRankingService } from "./services/sectorRankingService.js";
import type { NormalizedTicker } from "./types/market.js";

const app = express();
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json());

const server = http.createServer(app);
const rankingService = new SectorRankingService();
const authClient = new LSAuthClient();
const restClient = new LSRestClient(authClient);
const broadcaster = new BroadcastService(server);

const stockCodes = SECTOR_DEFINITIONS.flatMap((sector) => sector.stocks.map((stock) => stock.code));

app.get("/health", (_req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.get("/api/sectors", (_req, res) => {
  res.json(rankingService.getSnapshot());
});

const realtimeClient = new LSRealtimeClient(authClient, stockCodes, {
  onTicker: (ticker) => {
    const snapshot = rankingService.applyTicker(ticker);
    broadcaster.broadcast({
      type: "ticker",
      payload: {
        ticker,
        sectors: snapshot.sectors,
        updatedAt: snapshot.updatedAt,
      },
    });
  },
  onStatus: (status) => {
    broadcaster.setLSStatus({
      lsConnected: status.connected,
      reconnectAttempt: status.reconnectAttempt,
      reason: status.reason,
    });
  },
  onError: (error) => {
    console.error("[ls-websocket]", error.message);
  },
});

let refreshTimer: NodeJS.Timeout | null = null;
let refreshInFlight = false;

const bootstrapSnapshots = async (): Promise<void> => {
  const tickers: NormalizedTicker[] = [];

  for (const code of stockCodes) {
    try {
      tickers.push(await restClient.fetchCurrentPrice(code));
    } catch (error) {
      console.error("[ls-rest]", error);
    }

    if (env.lsRestRequestDelayMs > 0) {
      await delay(env.lsRestRequestDelayMs);
    }
  }

  const snapshot = rankingService.applyInitialTickers(tickers);
  broadcaster.setSnapshot(snapshot);
};

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const refreshSnapshots = async (): Promise<void> => {
  if (refreshInFlight) return;
  refreshInFlight = true;

  try {
    for (const code of stockCodes) {
      try {
        const ticker = await restClient.fetchCurrentPrice(code);
        const snapshot = rankingService.applyTicker(ticker);
        broadcaster.broadcast({
          type: "ticker",
          payload: {
            ticker,
            sectors: snapshot.sectors,
            updatedAt: snapshot.updatedAt,
          },
        });
      } catch (error) {
        console.error("[ls-rest-refresh]", error);
      }

      if (env.lsRestRequestDelayMs > 0) {
        await delay(env.lsRestRequestDelayMs);
      }
    }
  } finally {
    refreshInFlight = false;
  }
};

const startRestRefresh = (): void => {
  if (env.lsRestRefreshMs <= 0 || refreshTimer) return;
  refreshTimer = setInterval(() => {
    void refreshSnapshots();
  }, env.lsRestRefreshMs);
};

const shutdown = (): void => {
  if (refreshTimer) clearInterval(refreshTimer);
  realtimeClient.stop();
  broadcaster.stop();
  server.close(() => {
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

server.listen(env.port, () => {
  broadcaster.start();
  console.log(`Backend listening on http://localhost:${env.port}`);
  void bootstrapSnapshots()
    .catch((error) => {
      console.error("[bootstrap]", error);
    })
    .finally(() => {
      startRestRefresh();
      realtimeClient.start();
    });
});
