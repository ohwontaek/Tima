export type SectorId =
  | "semiconductor"
  | "shipbuilding"
  | "defense"
  | "bio"
  | "power"
  | "finance";

export interface StockDefinition {
  code: string;
  name: string;
}

export interface SectorDefinition {
  id: SectorId;
  name: string;
  stocks: StockDefinition[];
}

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
  id: SectorId;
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
