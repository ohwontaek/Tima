import { Activity, Circle, RadioTower, RefreshCcw } from "lucide-react";
import { memo } from "react";
import type { WsStatus } from "../types/market";
import { formatTime } from "../utils/format";

interface StatusBarProps {
  wsStatus: WsStatus;
  lsConnected: boolean;
  clientCount: number;
  reconnectAttempt: number;
  lastUpdatedAt?: string;
}

export const StatusBar = memo(
  ({ wsStatus, lsConnected, clientCount, reconnectAttempt, lastUpdatedAt }: StatusBarProps) => {
    return (
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-600 lg:justify-end">
        <div className="inline-flex h-8 items-center gap-2 rounded-md border border-teal-100 bg-white px-2.5">
          <Circle className={`h-2.5 w-2.5 fill-current ${wsStatus === "open" ? "text-emerald-500" : "text-amber-500"}`} />
          <span>Client {wsStatus}</span>
        </div>
        <div className="inline-flex h-8 items-center gap-2 rounded-md border border-teal-100 bg-white px-2.5">
          <RadioTower className={`h-4 w-4 ${lsConnected ? "text-emerald-500" : "text-slate-400"}`} />
          <span>LS {lsConnected ? "connected" : "disconnected"}</span>
        </div>
        <div className="inline-flex h-8 items-center gap-2 rounded-md border border-teal-100 bg-white px-2.5">
          <Activity className="h-4 w-4 text-slate-500" />
          <span>{clientCount} clients</span>
        </div>
        {reconnectAttempt > 0 ? (
          <div className="inline-flex h-8 items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 text-amber-700">
            <RefreshCcw className="h-4 w-4" />
            <span>reconnect {reconnectAttempt}</span>
          </div>
        ) : null}
        <div className="inline-flex h-8 items-center rounded-md border border-teal-100 bg-white px-2.5 tabular-nums">
          {lastUpdatedAt ? formatTime(lastUpdatedAt) : "-"}
        </div>
      </div>
    );
  },
);

StatusBar.displayName = "StatusBar";
