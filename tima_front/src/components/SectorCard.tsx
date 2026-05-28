import { memo } from "react";
import type { Sector } from "../types/market";
import { formatRate, formatTradingValue } from "../utils/format";
import { StockRow } from "./StockRow";

interface SectorCardProps {
  sector: Sector;
  rank: number;
  lastTickerCode?: string;
}

export const SectorCard = memo(({ sector, rank, lastTickerCode }: SectorCardProps) => {
  const avgClass =
    sector.avgTop3Rate > 0 ? "text-red-600" : sector.avgTop3Rate < 0 ? "text-blue-600" : "text-slate-500";
  const topTradingValue = sector.stocks.reduce((sum, stock) => sum + stock.tradingValue, 0);
  const topStock = sector.stocks[0];

  return (
    <section className="overflow-hidden rounded-lg border border-teal-100 bg-[#edf6f4] p-1.5 shadow-soft">
      <header className="flex h-9 items-center justify-between rounded-md bg-teal-500 px-2.5 text-white">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-5 min-w-5 items-center justify-center rounded bg-teal-700/45 px-1.5 text-[11px] font-black tabular-nums">
            {rank}
          </span>
          <h2 className="truncate text-[14px] font-black leading-none">{sector.name}</h2>
        </div>
        <span className={`rounded bg-white px-2 py-0.5 text-[13px] font-black leading-none tabular-nums ${avgClass}`}>
          {formatRate(sector.avgTop3Rate)}
        </span>
      </header>

      <div className="my-1.5 rounded-md bg-white/80 px-2 py-1.5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <p className="truncate text-[12px] font-bold text-slate-700">
            {topStock ? `${topStock.name} 주도` : "실시간 데이터 수신 대기"}
          </p>
          <span className="text-[11px] font-bold tabular-nums text-slate-500">{formatTradingValue(topTradingValue)}</span>
        </div>
        <div className="mt-1 h-1.5 rounded-full bg-slate-100">
          <div
            className="h-1.5 rounded-full bg-teal-500"
            style={{ width: `${Math.max(10, Math.min(100, Math.abs(sector.avgTop3Rate) * 4))}%` }}
          />
        </div>
      </div>

      <ul className="space-y-1">
        {sector.stocks.map((stock, index) => (
          <StockRow key={stock.code} stock={stock} rank={index + 1} isHot={stock.code === lastTickerCode} />
        ))}
      </ul>
    </section>
  );
});

SectorCard.displayName = "SectorCard";
