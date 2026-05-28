export const formatPrice = (value: number): string => {
  if (!Number.isFinite(value) || value === 0) return "-";
  return new Intl.NumberFormat("ko-KR").format(value);
};

export const formatRate = (value: number): string => {
  if (!Number.isFinite(value)) return "0.00%";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
};

export const formatTradingValue = (value: number): string => {
  if (!Number.isFinite(value) || value <= 0) return "-";
  const hundredMillion = value / 100_000_000;
  if (hundredMillion >= 1) {
    return `${hundredMillion.toFixed(hundredMillion >= 100 ? 0 : 1)}억`;
  }
  return `${Math.round(value / 10_000).toLocaleString("ko-KR")}만`;
};

export const formatTime = (iso: string): string => {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
};
