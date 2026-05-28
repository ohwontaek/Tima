import { create } from "zustand";
import type { MarketSnapshot, NormalizedTicker, Sector, ServerEvent, Stock, WsStatus } from "../types/market";

interface SectorMeta {
  id: string;
  name: string;
  stockCodes: string[];
}

interface MarketState {
  stocksMap: Record<string, Stock>;
  sectorMap: Record<string, SectorMeta>;
  sortedSectors: Sector[];
  wsStatus: WsStatus;
  lsConnected: boolean;
  clientCount: number;
  reconnectAttempt: number;
  statusReason?: string;
  lastTickerCode?: string;
  lastUpdatedAt?: string;
  setWsStatus: (status: WsStatus, reason?: string) => void;
  applySnapshot: (snapshot: MarketSnapshot) => void;
  applyTicker: (ticker: NormalizedTicker, serverSectors?: Sector[], updatedAt?: string) => void;
  applyServerEvent: (event: ServerEvent) => void;
}

export const useMarketStore = create<MarketState>((set, get) => ({
  stocksMap: {},
  sectorMap: {},
  sortedSectors: [],
  wsStatus: "closed",
  lsConnected: false,
  clientCount: 0,
  reconnectAttempt: 0,

  setWsStatus: (status, reason) => {
    set({ wsStatus: status, statusReason: reason });
  },

  applySnapshot: (snapshot) => {
    const { stocksMap, sectorMap } = mapsFromSectors(snapshot.sectors);
    set({
      stocksMap,
      sectorMap,
      sortedSectors: sortSectors(stocksMap, sectorMap),
      lastUpdatedAt: snapshot.updatedAt,
    });
  },

  applyTicker: (ticker, serverSectors, updatedAt) => {
    const state = get();
    const existing = state.stocksMap[ticker.code];
    const fallbackStock = findStockInSectors(serverSectors, ticker.code);

    const baseStock = existing ?? fallbackStock;

    if (!baseStock) {
      return;
    }

    const nextStocksMap: Record<string, Stock> = {
      ...state.stocksMap,
      [ticker.code]: {
        ...baseStock,
        ...ticker,
      },
    };

    const nextSectorMap =
      Object.keys(state.sectorMap).length > 0 || !serverSectors
        ? state.sectorMap
        : mapsFromSectors(serverSectors).sectorMap;

    set({
      stocksMap: nextStocksMap,
      sectorMap: nextSectorMap,
      sortedSectors: sortSectors(nextStocksMap, nextSectorMap),
      lastTickerCode: ticker.code,
      lastUpdatedAt: updatedAt ?? ticker.updatedAt,
    });
  },

  applyServerEvent: (event) => {
    if (event.type === "snapshot") {
      get().applySnapshot(event.payload);
      return;
    }

    if (event.type === "ticker") {
      get().applyTicker(event.payload.ticker, event.payload.sectors, event.payload.updatedAt);
      return;
    }

    set({
      lsConnected: event.payload.lsConnected,
      clientCount: event.payload.clientCount,
      reconnectAttempt: event.payload.reconnectAttempt,
      statusReason: event.payload.reason,
    });
  },
}));

const mapsFromSectors = (sectors: Sector[]): Pick<MarketState, "stocksMap" | "sectorMap"> => {
  const stocksMap: Record<string, Stock> = {};
  const sectorMap: Record<string, SectorMeta> = {};

  for (const sector of sectors) {
    sectorMap[sector.id] = {
      id: sector.id,
      name: sector.name,
      stockCodes: sector.stocks.map((stock) => stock.code),
    };

    for (const stock of sector.stocks) {
      stocksMap[stock.code] = stock;
    }
  }

  return { stocksMap, sectorMap };
};

const sortSectors = (stocksMap: Record<string, Stock>, sectorMap: Record<string, SectorMeta>): Sector[] => {
  return Object.values(sectorMap)
    .map((sector) => {
      const stocks = sector.stockCodes
        .map((code) => stocksMap[code])
        .filter((stock): stock is Stock => Boolean(stock))
        .sort((a, b) => b.changeRate - a.changeRate || b.tradingValue - a.tradingValue);

      return {
        id: sector.id,
        name: sector.name,
        avgTop3Rate: averageTop3(stocks),
        stocks,
      };
    })
    .sort((a, b) => {
      const rateDiff = b.avgTop3Rate - a.avgTop3Rate;
      if (rateDiff !== 0) return rateDiff;
      return (b.stocks[0]?.tradingValue ?? 0) - (a.stocks[0]?.tradingValue ?? 0);
    });
};

const averageTop3 = (stocks: Stock[]): number => {
  const top = stocks.slice(0, 3);
  if (top.length === 0) return 0;
  return Number((top.reduce((sum, stock) => sum + stock.changeRate, 0) / top.length).toFixed(2));
};

const findStockInSectors = (sectors: Sector[] | undefined, code: string): Stock | undefined => {
  if (!sectors) return undefined;
  for (const sector of sectors) {
    const stock = sector.stocks.find((item) => item.code === code);
    if (stock) return stock;
  }
  return undefined;
};
