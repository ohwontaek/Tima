import type { SectorDefinition } from "../types/market.js";

export const SECTOR_DEFINITIONS: SectorDefinition[] = [
  {
    id: "semiconductor",
    name: "반도체",
    stocks: [
      { code: "005930", name: "삼성전자" },
      { code: "000660", name: "SK하이닉스" },
      { code: "042700", name: "한미반도체" },
      { code: "039030", name: "이오테크닉스" },
      { code: "058470", name: "리노공업" },
    ],
  },
  {
    id: "shipbuilding",
    name: "조선",
    stocks: [
      { code: "329180", name: "HD현대중공업" },
      { code: "010140", name: "삼성중공업" },
      { code: "042660", name: "한화오션" },
      { code: "009540", name: "HD한국조선해양" },
      { code: "010620", name: "HD현대미포" },
    ],
  },
  {
    id: "defense",
    name: "방산",
    stocks: [
      { code: "012450", name: "한화에어로스페이스" },
      { code: "047810", name: "한국항공우주" },
      { code: "064350", name: "현대로템" },
      { code: "079550", name: "LIG넥스원" },
      { code: "272210", name: "한화시스템" },
    ],
  },
  {
    id: "bio",
    name: "바이오",
    stocks: [
      { code: "068270", name: "셀트리온" },
      { code: "207940", name: "삼성바이오로직스" },
      { code: "128940", name: "한미약품" },
      { code: "196170", name: "알테오젠" },
      { code: "145020", name: "휴젤" },
    ],
  },
  {
    id: "power",
    name: "전력기기",
    stocks: [
      { code: "010120", name: "LS ELECTRIC" },
      { code: "267260", name: "HD현대일렉트릭" },
      { code: "103590", name: "일진전기" },
      { code: "298040", name: "효성중공업" },
      { code: "001440", name: "대한전선" },
    ],
  },
  {
    id: "finance",
    name: "금융",
    stocks: [
      { code: "055550", name: "신한지주" },
      { code: "105560", name: "KB금융" },
      { code: "086790", name: "하나금융지주" },
      { code: "316140", name: "우리금융지주" },
      { code: "024110", name: "기업은행" },
    ],
  },
];

export const STOCK_CODE_SET = new Set(
  SECTOR_DEFINITIONS.flatMap((sector) => sector.stocks.map((stock) => stock.code)),
);
