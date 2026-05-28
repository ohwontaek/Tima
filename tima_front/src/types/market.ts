export interface Stock {
  code: string;
  name: string;
  price: number;
  changeRate: number;
  volume: number;
  tradingValue: number;
  updatedAt: string;
}

export interface Sector {
  id: string;
  name: string;
  avgTop3Rate: number;
  stocks: Stock[];
}

export interface NormalizedTicker {
  code: string;
  price: number;
  changeRate: number;
  volume: number;
  tradingValue: number;
  updatedAt: string;
}

export interface MarketSnapshot {
  sectors: Sector[];
  updatedAt: string;
}

export type WsStatus = "connecting" | "open" | "closed" | "error";

export type ServerEvent =
  | {
      type: "snapshot";
      payload: MarketSnapshot;
    }
  | {
      type: "ticker";
      payload: {
        ticker: NormalizedTicker;
        sectors: Sector[];
        updatedAt: string;
      };
    }
  | {
      type: "status";
      payload: {
        lsConnected: boolean;
        clientCount: number;
        reconnectAttempt: number;
        reason?: string;
      };
    };
