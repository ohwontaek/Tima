import { SECTOR_DEFINITIONS } from "../config/sectors.js";
import type { MarketSnapshot, NormalizedTicker, Sector, Stock } from "../types/market.js";

export class SectorRankingService {
  private readonly stockNames = new Map<string, string>();
  private readonly stocksMap = new Map<string, Stock>();
  private readonly codeToSectorIds = new Map<string, string[]>();
  private sectors: Sector[] = [];

  constructor() {
    for (const sector of SECTOR_DEFINITIONS) {
      for (const stock of sector.stocks) {
        this.stockNames.set(stock.code, stock.name);
        this.stocksMap.set(stock.code, {
          code: stock.code,
          name: stock.name,
          price: 0,
          changeRate: 0,
          volume: 0,
          tradingValue: 0,
          updatedAt: "",
        });
        const ids = this.codeToSectorIds.get(stock.code) ?? [];
        ids.push(sector.id);
        this.codeToSectorIds.set(stock.code, ids);
      }
    }
    this.recompute();
  }

  getSnapshot(): MarketSnapshot {
    return {
      sectors: this.sectors,
      updatedAt: new Date().toISOString(),
    };
  }

  applyTicker(ticker: NormalizedTicker): MarketSnapshot {
    const existing = this.stocksMap.get(ticker.code);
    if (!existing) {
      return this.getSnapshot();
    }

    this.stocksMap.set(ticker.code, {
      ...existing,
      price: ticker.price,
      changeRate: ticker.changeRate,
      volume: ticker.volume,
      tradingValue: ticker.tradingValue,
      updatedAt: ticker.updatedAt,
    });

    this.recompute();
    return this.getSnapshot();
  }

  applyInitialTickers(tickers: NormalizedTicker[]): MarketSnapshot {
    for (const ticker of tickers) {
      const existing = this.stocksMap.get(ticker.code);
      if (!existing) continue;
      this.stocksMap.set(ticker.code, {
        ...existing,
        ...ticker,
        name: this.stockNames.get(ticker.code) ?? existing.name,
      });
    }
    this.recompute();
    return this.getSnapshot();
  }

  private recompute(): void {
    const sectors = SECTOR_DEFINITIONS.map<Sector>((definition) => {
      const stocks = definition.stocks
        .map((stockDefinition) => this.stocksMap.get(stockDefinition.code))
        .filter((stock): stock is Stock => Boolean(stock))
        .map((stock) => ({ ...stock }))
        .sort((a, b) => b.changeRate - a.changeRate || b.tradingValue - a.tradingValue);

      return {
        id: definition.id,
        name: definition.name,
        avgTop3Rate: averageTop3(stocks),
        stocks,
      };
    });

    this.sectors = sectors.sort((a, b) => {
      const rateDiff = b.avgTop3Rate - a.avgTop3Rate;
      if (rateDiff !== 0) return rateDiff;
      return (b.stocks[0]?.tradingValue ?? 0) - (a.stocks[0]?.tradingValue ?? 0);
    });
  }
}

const averageTop3 = (stocks: Stock[]): number => {
  const top = stocks.slice(0, 3);
  if (top.length === 0) return 0;
  const sum = top.reduce((acc, stock) => acc + stock.changeRate, 0);
  return Number((sum / top.length).toFixed(2));
};
