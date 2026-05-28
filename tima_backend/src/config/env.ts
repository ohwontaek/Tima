import dotenv from "dotenv";

dotenv.config();

const numberFromEnv = (key: string, fallback: number): number => {
  const raw = process.env[key];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const required = (key: string): string => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: numberFromEnv("PORT", 4000),
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  lsBaseUrl: process.env.LS_BASE_URL ?? "https://openapi.ls-sec.co.kr:8080",
  lsWsUrl: process.env.LS_WS_URL ?? "wss://openapi.ls-sec.co.kr:9443/websocket",
  lsAppKey: required("LS_APP_KEY"),
  lsAppSecret: required("LS_APP_SECRET"),
  reconnectMinMs: numberFromEnv("LS_RECONNECT_MIN_MS", 1000),
  reconnectMaxMs: numberFromEnv("LS_RECONNECT_MAX_MS", 30000),
  lsHeartbeatMs: numberFromEnv("LS_HEARTBEAT_MS", 25000),
  lsStaleMs: numberFromEnv("LS_STALE_MS", 70000),
  lsRestRequestDelayMs: numberFromEnv("LS_REST_REQUEST_DELAY_MS", 250),
  lsRestRefreshMs: numberFromEnv("LS_REST_REFRESH_MS", 60_000),
};
