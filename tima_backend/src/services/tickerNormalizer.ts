import type { NormalizedTicker } from "../types/market.js";
import { asRecord, numberField, stringField } from "../utils/object.js";

export const normalizeLSTicker = (payload: unknown): NormalizedTicker | null => {
  const record = asRecord(payload);
  if (!record) return null;

  const body = parseBody(record.body) ?? record;
  const outBlock = asRecord(body.US3OutBlock) ?? asRecord(body.outblock) ?? body;

  const code = stringField(outBlock, "shcode");
  if (!code) return null;

  const chetime = stringField(outBlock, "chetime");

  return {
    code,
    price: numberField(outBlock, "price") ?? 0,
    changeRate: numberField(outBlock, "drate") ?? 0,
    volume: numberField(outBlock, "volume") ?? 0,
    tradingValue: numberField(outBlock, "value") ?? 0,
    updatedAt: chetimeToIso(chetime),
  };
};

const parseBody = (body: unknown): Record<string, unknown> | null => {
  const record = asRecord(body);
  if (record) return record;
  if (typeof body !== "string") return null;

  try {
    return asRecord(JSON.parse(body));
  } catch {
    return null;
  }
};

const chetimeToIso = (chetime?: string): string => {
  if (!chetime || chetime.length < 6) return new Date().toISOString();
  const now = new Date();
  const hours = Number(chetime.slice(0, 2));
  const minutes = Number(chetime.slice(2, 4));
  const seconds = Number(chetime.slice(4, 6));
  if ([hours, minutes, seconds].some((value) => !Number.isFinite(value))) {
    return now.toISOString();
  }
  now.setHours(hours, minutes, seconds, 0);
  return now.toISOString();
};
