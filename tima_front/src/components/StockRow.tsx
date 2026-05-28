import { memo } from "react";
import type { Stock } from "../types/market";
import { formatPrice, formatRate, formatTime, formatTradingValue } from "../utils/format";

interface StockRowProps {
  stock: Stock;
  rank: number;
  isHot: boolean;
}

export const StockRow = memo(({ stock, rank, isHot }: StockRowProps) => {
  const rateClass = stock.changeRate > 0 ? "text-red-600" : stock.changeRate < 0 ? "text-blue-600" : "text-slate-500";
  const flashClass = isHot ? (stock.changeRate >= 0 ? "animate-flashUp" : "animate-flashDown") : "";
  const barClass = stock.changeRate >= 0 ? "bg-red-500" : "bg-blue-600";
  const barWidth = `${Math.max(8, Math.min(100, Math.abs(stock.changeRate) * 4))}%`;

  return (
    <li className={`rounded-md border border-slate-100 bg-white px-2.5 py-2 shadow-[0_1px_0_rgba(15,23,42,0.04)] ${flashClass}`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-teal-50 text-[10px] font-black tabular-nums text-teal-700">
              {rank}
            </span>
            <span className="truncate text-[13px] font-extrabold leading-4 text-slate-950">{stock.name}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] leading-3">
            <span className="font-bold tabular-nums text-red-500">{formatPrice(stock.price)}</span>
            <span className="tabular-nums text-slate-500">{formatTime(stock.updatedAt)}</span>
          </div>
        </div>
        <div className="text-right">
          <div className={`text-[13px] font-black leading-4 tabular-nums ${rateClass}`}>{formatRate(stock.changeRate)}</div>
          <div className="mt-0.5 text-[11px] font-semibold leading-3 tabular-nums text-slate-700">
            {formatTradingValue(stock.tradingValue)}
          </div>
        </div>
      </div>

      <div className="mt-1.5 h-2 rounded-full bg-slate-100">
        <div className="relative h-2 overflow-hidden rounded-full">
          <span className="absolute left-1/2 top-0 h-2 w-px bg-slate-500/70" />
          <span
            className={`absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full ${barClass}`}
            style={{
              width: barWidth,
              left: stock.changeRate >= 0 ? "50%" : undefined,
              right: stock.changeRate < 0 ? "50%" : undefined,
            }}
          />
        </div>
      </div>
    </li>
  );
});

StockRow.displayName = "StockRow";
