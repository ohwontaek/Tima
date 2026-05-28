import type { NormalizedTicker } from "../types/market.js";
import { asRecord, numberField, stringField } from "../utils/object.js";
import type { LSAuthClient } from "./authClient.js";
import { env } from "../config/env.js";

export class LSRestClient {
  constructor(private readonly authClient: LSAuthClient) {}

  async fetchCurrentPrice(code: string): Promise<NormalizedTicker> {
    const token = await this.authClient.getAccessToken();

    const response = await fetch(`${env.lsBaseUrl}/stock/market-data`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json; charset=utf-8",
        tr_cd: "t1102",
        tr_cont: "N",
        tr_cont_key: "",
      },
      body: JSON.stringify({
        t1102InBlock: {
          shcode: code,
        },
      }),
    });

    if (response.status === 401) {
      this.authClient.invalidate();
    }

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`LS t1102 request failed for ${code}: ${response.status} ${text}`);
    }

    const json = await response.json();
    const root = asRecord(json);
    const outBlock = root ? asRecord(root.t1102OutBlock) : null;
    if (!outBlock) {
      throw new Error(`LS t1102 response missing t1102OutBlock for ${code}`);
    }

    return {
      code,
      price: numberField(outBlock, "price") ?? 0,
      changeRate: numberField(outBlock, "diff") ?? numberField(outBlock, "drate") ?? 0,
      volume: numberField(outBlock, "volume") ?? 0,
      tradingValue: numberField(outBlock, "value") ?? 0,
      updatedAt: toIsoTime(stringField(outBlock, "time")),
    };
  }
}

const toIsoTime = (hhmmss?: string): string => {
  if (!hhmmss || hhmmss.length < 6) return new Date().toISOString();
  const now = new Date();
  const hours = Number(hhmmss.slice(0, 2));
  const minutes = Number(hhmmss.slice(2, 4));
  const seconds = Number(hhmmss.slice(4, 6));
  if ([hours, minutes, seconds].some((value) => !Number.isFinite(value))) {
    return now.toISOString();
  }
  now.setHours(hours, minutes, seconds, 0);
  return now.toISOString();
};
