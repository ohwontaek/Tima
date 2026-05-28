import { CalendarDays, Menu, Search, Settings, Wifi } from "lucide-react";
import { useMemo, useState } from "react";
import { useMarketSocket } from "./hooks/useMarketSocket";
import { useMarketStore } from "./store/marketStore";
import { SectorCard } from "./components/SectorCard";
import { StatusBar } from "./components/StatusBar";
import { formatRate } from "./utils/format";

export default function App() {
  useMarketSocket();
  const [query, setQuery] = useState("");

  const sortedSectors = useMarketStore((state) => state.sortedSectors);
  const wsStatus = useMarketStore((state) => state.wsStatus);
  const lsConnected = useMarketStore((state) => state.lsConnected);
  const clientCount = useMarketStore((state) => state.clientCount);
  const reconnectAttempt = useMarketStore((state) => state.reconnectAttempt);
  const lastTickerCode = useMarketStore((state) => state.lastTickerCode);
  const lastUpdatedAt = useMarketStore((state) => state.lastUpdatedAt);
  const leader = sortedSectors[0];
  const normalizedQuery = query.trim().toLowerCase();
  const visibleSectors = useMemo(() => {
    if (!normalizedQuery) return sortedSectors;

    return sortedSectors
      .map((sector) => ({
        ...sector,
        stocks: sector.stocks.filter(
          (stock) =>
            sector.name.toLowerCase().includes(normalizedQuery) ||
            stock.name.toLowerCase().includes(normalizedQuery) ||
            stock.code.includes(normalizedQuery),
        ),
      }))
      .filter((sector) => sector.name.toLowerCase().includes(normalizedQuery) || sector.stocks.length > 0);
  }, [normalizedQuery, sortedSectors]);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#e7f1ef] text-slate-900">
      <div className="mx-auto flex min-h-screen w-full max-w-[1500px] flex-col px-3 py-3 sm:px-4">
        <header className="sticky top-0 z-10 -mx-3 border-b border-teal-100 bg-[#e7f1ef]/95 px-3 pb-3 backdrop-blur sm:-mx-4 sm:px-4">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-[32px] font-black leading-none tracking-normal text-teal-600">티마</h1>
            <div className="hidden text-sm font-bold tabular-nums text-slate-600 sm:block">
              {new Date().toLocaleDateString("ko-KR", { month: "2-digit", day: "2-digit", weekday: "short" })}{" "}
              {new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false })}
            </div>
            <div className="flex items-center gap-1.5">
              <button className="flex h-8 w-8 items-center justify-center rounded-md border border-teal-200 bg-white text-teal-600">
                <CalendarDays className="h-4 w-4" />
              </button>
              <button className="flex h-8 w-8 items-center justify-center rounded-md border border-teal-200 bg-white text-teal-600">
                <Settings className="h-4 w-4" />
              </button>
              <button className="flex h-8 w-8 items-center justify-center rounded-md bg-teal-500 text-white">
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="mt-3 grid gap-2 lg:grid-cols-[minmax(280px,460px)_1fr] lg:items-center">
            <label className="flex h-10 items-center gap-2 rounded-full bg-white px-3 shadow-[0_1px_8px_rgba(20,148,136,0.12)]">
              <Search className="h-5 w-5 shrink-0 text-teal-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-slate-700 outline-none placeholder:text-slate-400"
                placeholder="종목, 테마명을 입력하세요."
              />
            </label>
            <StatusBar
              wsStatus={wsStatus}
              lsConnected={lsConnected}
              clientCount={clientCount}
              reconnectAttempt={reconnectAttempt}
              lastUpdatedAt={lastUpdatedAt}
            />
          </div>
        </header>

        <section className="grid flex-1 auto-rows-max grid-cols-1 gap-2.5 pt-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {visibleSectors.map((sector, index) => (
            <SectorCard key={sector.id} sector={sector} rank={index + 1} lastTickerCode={lastTickerCode} />
          ))}
        </section>

        <footer className="sticky bottom-0 mt-3 grid gap-1.5 border-t border-teal-100 bg-[#e7f1ef]/95 py-2 text-xs font-bold backdrop-blur">
          <div className="rounded bg-amber-50 px-3 py-1.5 text-amber-800">
            {leader
              ? `현재 1위 섹터 ${leader.name} ${formatRate(leader.avgTop3Rate)}`
              : "LS증권 실시간 데이터 수신 대기"}
          </div>
          <div className="flex items-center gap-2 rounded bg-violet-100 px-3 py-1.5 text-violet-700">
            <Wifi className="h-3.5 w-3.5" />
            <span className="truncate">
              {lsConnected ? "LS 실시간 체결 연결됨" : "LS 실시간 체결 연결 대기"} · {wsStatus}
            </span>
          </div>
        </footer>
      </div>
    </main>
  );
}
