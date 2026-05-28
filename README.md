# 티마 마켓중심 카피 웹앱

LS증권 OpenAPI의 `t1102` REST snapshot과 `US3` 실시간 체결 WebSocket을 백엔드에서 수신하고, 정규화된 ticker를 프론트엔드에 broadcast하는 실시간 섹터 대시보드입니다.

## 구조

```text
tima_backend/
  src/config/env.ts
  src/config/sectors.ts
  src/ls/authClient.ts
  src/ls/restClient.ts
  src/ls/realtimeClient.ts
  src/services/tickerNormalizer.ts
  src/services/sectorRankingService.ts
  src/services/broadcastService.ts
  src/server.ts
tima_front/
  src/hooks/useMarketSocket.ts
  src/store/marketStore.ts
  src/components/
  src/App.tsx
```

## 실행

```bash
cd tima_backend
cp .env.example .env
# .env에 LS_APP_KEY, LS_APP_SECRET 입력
npm install
npm run dev
```

```bash
cd tima_front
cp .env.example .env
npm install
npm run dev
```

프론트엔드: `http://localhost:5173`  
백엔드: `http://localhost:4000`

## 백엔드 API

`GET /api/sectors`

현재 서버가 보유한 섹터 ranking snapshot을 반환합니다.

`WS /ws`

서버 이벤트:

```ts
type ServerEvent =
  | { type: "snapshot"; payload: MarketSnapshot }
  | { type: "ticker"; payload: { ticker: NormalizedTicker; sectors: Sector[]; updatedAt: string } }
  | { type: "status"; payload: { lsConnected: boolean; clientCount: number; reconnectAttempt: number; reason?: string } };
```

## LS증권 연동

백엔드만 LS증권 OpenAPI에 연결합니다.

- OAuth: `POST /oauth2/token`
- REST snapshot: `POST /stock/market-data`, TR `t1102`
- Realtime: `wss://openapi.ls-sec.co.kr:9443/websocket`, TR `US3`
- Subscribe key: `"U" + 종목코드`, 10자리 공백 padding

프론트엔드는 LS credentials나 LS endpoint를 알지 않습니다.

## 정렬 규칙

1. 종목은 섹터 내부에서 `changeRate` 내림차순 정렬
2. 섹터별 상위 3개 종목의 `changeRate` 평균 계산
3. 섹터는 `avgTop3Rate` 내림차순 정렬
4. ticker 수신 즉시 partial merge 후 재정렬

## 환경변수

Backend `.env`

```bash
NODE_ENV=development
PORT=4000
CORS_ORIGIN=http://localhost:5173
LS_BASE_URL=https://openapi.ls-sec.co.kr:8080
LS_WS_URL=wss://openapi.ls-sec.co.kr:9443/websocket
LS_APP_KEY=APP_KEY
LS_APP_SECRET=APP_SECRET
LS_RECONNECT_MIN_MS=1000
LS_RECONNECT_MAX_MS=30000
LS_HEARTBEAT_MS=25000
LS_STALE_MS=70000
```

Frontend `.env`

```bash
VITE_API_BASE_URL=http://localhost:4000
VITE_WS_URL=ws://localhost:4000/ws
```

## 주의

장중 데이터는 LS증권 OpenAPI 인증 정보와 실시간 권한이 정상일 때 수신됩니다.
