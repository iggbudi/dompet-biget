# Dompet Bitget

> Cek saldo wallet Bitget di BNB Chain dan Tron dengan estimasi nilai USD.

**Live**: https://dompet.lelangu.my.id

---

## Daftar Isi

- [Arsitektur](#arsitektur)
- [Teknologi](#teknologi)
- [Struktur File](#struktur-file)
- [Backend](#backend)
- [Frontend](#frontend)
- [API Endpoints](#api-endpoints)
- [Wallet Connection Flow](#wallet-connection-flow)
- [Environment Variables](#environment-variables)
- [Development](#development)
- [Deployment](#deployment)
- [Testing](#testing)
- [Security](#security)
- [Sprint Log](#sprint-log)

---

## Arsitektur

```
┌─────────────────────────────────────────────────────────┐
│                      Frontend (React + Vite)             │
│  ┌─────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐  │
│  │ App.jsx │ │ Hooks    │ │ Lib/Utils│ │ Components │  │
│  └────┬────┘ └────┬─────┘ └────┬─────┘ └─────┬──────┘  │
│       │           │            │              │          │
│       └───────────┴────────────┴──────────────┘          │
│                          │                                │
│                    fetch('/api/...')                       │
└──────────────────────────┼────────────────────────────────┘
                           │
┌──────────────────────────┼────────────────────────────────┐
│                   Backend (NestJS + TypeScript)            │
│  ┌─────────────────────────────────────────────────────┐  │
│  │              Express Middleware Layer                 │  │
│  │  CORS │ Security Headers │ CSP │ Rate Limit          │  │
│  └─────────────────────────┬───────────────────────────┘  │
│  ┌─────────────────────────┴───────────────────────────┐  │
│  │              NestJS Module System                    │  │
│  │  ┌───────────┐ ┌──────────┐ ┌───────────────────┐  │  │
│  │  │ Balance   │ │ History  │ │ Token Info         │  │  │
│  │  │ Module    │ │ Module   │ │ Module             │  │  │
│  │  └─────┬─────┘ └────┬─────┘ └────────┬──────────┘  │  │
│  │        │            │                │              │  │
│  │  ┌─────┴────────────┴────────────────┴───────────┐  │  │
│  │  │           Shared Services                      │  │  │
│  │  │  BitgetClient │ RpcFallback │ TokenPricing     │  │  │
│  │  │  Cache │ Chains │ Validation │ HistoryService  │  │  │
│  │  └───────────────────────┬────────────────────────┘  │  │
│  └──────────────────────────┼───────────────────────────┘  │
└─────────────────────────────┼──────────────────────────────┘
                              │
         ┌────────────────────┼────────────────────┐
         │                    │                    │
    ┌────┴────┐         ┌────┴────┐         ┌────┴────┐
    │ Bitget  │         │  BSC    │         │ TronGrid│
    │ API     │         │  RPC    │         │  API    │
    └─────────┘         └─────────┘         └─────────┘
```

### Alur Data

1. **User** membuka web → frontend load
2. **User** connect wallet (Bitget/WalletConnect/manual address)
3. **Frontend** kirim `POST /api/balance` dengan `{ chain, address }`
4. **Backend** cek cache → jika miss:
   - Coba **Bitget API** (multi-token, harga USD)
   - Jika gagal, fallback ke **RPC** (BSC/TronGrid)
5. **Backend** enrich dengan harga USD dari Bitget Markets API
6. **Frontend** tampilkan saldo, token list, dan total USD
7. **Auto-refresh** setiap 60 detik

---

## Teknologi

### Backend

| Teknologi | Versi | Fungsi |
|-----------|-------|--------|
| NestJS | 11.x | Framework HTTP modular |
| TypeScript | 6.x | Type safety |
| Express | 5.x | HTTP adapter |
| @nestjs/throttler | 6.x | Rate limiting |
| class-validator | 0.15 | DTO validation |
| Vitest | 4.x | Unit testing |
| dotenv | 16.x | Environment config |

### Frontend

| Teknologi | Versi | Fungsi |
|-----------|-------|--------|
| React | 19.x | UI framework |
| Vite | 6.x | Build tool & dev server |
| @walletconnect/ethereum-provider | 2.x | WalletConnect v2 (BNB) |
| @walletconnect/sign-client | 2.x | WalletConnect v2 (Tron) |
| Vitest | latest | Unit testing |

### External APIs

| API | Fungsi | Endpoint |
|-----|--------|----------|
| Bitget Wallet API | Saldo multi-token + harga USD | `bopenapi.bgwapi.io` |
| BSC RPC | Fallback saldo BNB + BEP-20 | `bsc-dataseed.binance.org` |
| TronGrid | Fallback saldo TRX + TRC-20 | `api.trongrid.io` |
| Etherscan v2 | Transaction history BNB | `api.etherscan.io` |
| WalletConnect v2 | Wallet connection protocol | `relay.walletconnect.com` |

---

## Struktur File

```
/var/www/dompet.lelangu.my.id/
├── README.md                          # ← Kamu di sini
├── SPRINT-LOG.md                      # Log sprint
├── ecosystem.config.cjs               # PM2 config
├── public/                            # Frontend build output (served by backend)
│   ├── index.html
│   ├── manifest.json                  # PWA manifest
│   ├── icon-192.svg                   # PWA icon
│   ├── icon-512.svg                   # PWA icon
│   └── assets/                        # JS/CSS chunks
│
├── backend/                           # NestJS Backend
│   ├── src/
│   │   ├── main.ts                    # Entry point, CORS, security headers
│   │   ├── app.module.ts              # Root module, rate limiting
│   │   ├── app.controller.ts          # Health endpoint
│   │   │
│   │   ├── balance/                   # 💰 Balance module
│   │   │   ├── balance.module.ts
│   │   │   ├── balance.controller.ts  # POST /api/balance
│   │   │   ├── balance.service.ts     # Core logic: Bitget → RPC fallback
│   │   │   └── dto/
│   │   │       └── balance-request.dto.ts
│   │   │
│   │   ├── history/                   # 📜 Transaction history module
│   │   │   ├── history.module.ts
│   │   │   ├── history.controller.ts  # POST /api/history
│   │   │   └── history.service.ts     # Etherscan + TronGrid
│   │   │
│   │   ├── bitget/                    # 🔑 Bitget API client
│   │   │   ├── bitget.module.ts
│   │   │   ├── bitget.client.ts       # HTTP client + HMAC signing
│   │   │   └── bitget-sign.service.ts # HMAC-SHA256 signature
│   │   │
│   │   ├── tokens/                    # 🪙 Token metadata & pricing
│   │   │   ├── tokens.module.ts
│   │   │   ├── token-pricing.service.ts  # Harga USD dari Bitget Markets
│   │   │   ├── token-normalizer.service.ts
│   │   │   ├── bnb-tokens.ts          # BNB priority tokens (USDT, USDC, etc)
│   │   │   └── trx-tokens.ts          # TRX priority tokens
│   │   │
│   │   ├── rpc/                       # ⛓️ RPC fallback
│   │   │   ├── rpc.module.ts
│   │   │   └── rpc-fallback.service.ts # BSC JSON-RPC + TronGrid REST
│   │   │
│   │   ├── cache/                     # ⚡ In-memory cache
│   │   │   ├── cache.module.ts
│   │   │   └── memory-cache.service.ts # Map-based TTL cache
│   │   │
│   │   ├── chains/                    # 🔗 Chain config
│   │   │   ├── chains.module.ts
│   │   │   ├── chains.service.ts
│   │   │   └── chains.config.ts       # BNB + TRX definitions
│   │   │
│   │   ├── config/                    # ⚙️ App config endpoint
│   │   │   ├── config.module.ts
│   │   │   └── app-config.controller.ts # GET /api/config
│   │   │
│   │   ├── token-info/                # ℹ️ Token info endpoint
│   │   │   ├── token-info.module.ts
│   │   │   ├── token-info.controller.ts # POST /api/token-info
│   │   │   └── dto/
│   │   │       └── token-info-request.dto.ts
│   │   │
│   │   ├── validation/                # ✅ Address validation
│   │   │   ├── validation.module.ts
│   │   │   └── address-validator.service.ts
│   │   │
│   │   └── common/                    # 🛡️ Shared utilities
│   │       └── http-error.filter.ts   # Normalize error → { error: string }
│   │
│   ├── test/                          # Backend unit tests
│   │   ├── address-validator.service.spec.ts
│   │   ├── dto-validation.spec.ts
│   │   ├── http-error.filter.spec.ts
│   │   ├── memory-cache.service.spec.ts
│   │   ├── token-normalizer.service.spec.ts
│   │   └── token-pricing.service.spec.ts
│   │
│   ├── dist/                          # Compiled JS output
│   ├── .env                           # Environment variables
│   ├── .env.example                   # Env template
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.build.json
│   └── vitest.config.ts
│
└── frontend/                          # React Frontend
    ├── src/
    │   ├── main.jsx                   # Entry point, ErrorBoundary wrap
    │   ├── App.jsx                    # Root component, state management
    │   ├── index.css                  # Global styles, dark mode, mobile
    │   │
    │   ├── components/                # 🧩 UI Components
    │   │   ├── AddressInput.jsx       # Manual address input + paste button
    │   │   ├── BalanceCard.jsx        # Saldo display + token table
    │   │   ├── ChainSelector.jsx      # BNB/TRX chain pills
    │   │   ├── ConnectWallet.jsx      # Wallet connection (Bitget/WC/manual)
    │   │   ├── ErrorBoundary.jsx      # React error boundary
    │   │   ├── ThemeToggle.jsx        # 🌙/☀️ dark mode toggle
    │   │   ├── TxHistory.jsx          # Transaction history list
    │   │   └── WalletSwitcher.jsx     # Multi-wallet dropdown
    │   │
    │   ├── hooks/                     # 🪝 Custom React Hooks
    │   │   ├── useAppConfig.js        # Fetch /api/config
    │   │   ├── useAutoRefresh.js      # Auto-refresh timer
    │   │   ├── useBalance.js          # Fetch /api/balance
    │   │   ├── usePullToRefresh.js    # Mobile pull-to-refresh gesture
    │   │   └── useWallets.js          # Multi-wallet localStorage
    │   │
    │   └── lib/                       # 🔧 Utilities
    │       ├── chains.js              # Chain config (BNB, TRX)
    │       ├── chains.test.js         # Chain tests (6)
    │       ├── deeplink.js            # Bitget BKConnect deeplink
    │       ├── format.js              # USD/price formatting
    │       ├── format.test.js         # Format tests (6)
    │       ├── platform.js            # Mobile/Bitget detection
    │       ├── wallet.js              # Wallet provider + validation
    │       ├── wallet.test.js         # Wallet tests (13)
    │       └── walletconnect.js       # WalletConnect session management
    │
    ├── index.html                     # HTML entry
    ├── package.json
    ├── vite.config.js                 # Vite config
    └── vitest.config.ts               # Vitest config
```

---

## Backend

### Module Dependency Graph

```
AppModule
├── ThrottlerModule (global rate limit)
├── CacheModule (in-memory TTL cache)
├── ChainsModule (chain config)
├── ValidationModule (address validation)
├── BitgetModule (API client)
│   └── BitgetSignService (HMAC signing)
├── RpcModule (BSC/Tron RPC fallback)
├── TokensModule (metadata + pricing)
│   ├── TokenPricingService (USD prices)
│   └── TokenNormalizerService
├── BalanceModule (core feature)
│   └── BalanceService → BitgetClient, RpcFallback, TokenPricing
├── HistoryModule (transaction history)
│   └── HistoryService → Etherscan, TronGrid
├── TokenInfoModule
├── ConfigModule (app config endpoint)
└── AppController (health check)
```

### Core Service: BalanceService

```
resolveBalance(chain, address)
│
├── 1. Validate address (AddressValidatorService)
├── 2. Check cache (MemoryCacheService, TTL 30s)
├── 3. If miss:
│   ├── a. Try Bitget API (fetchBalancesV3)
│   │   ├── Fetch native + ERC-20/TRC-20 balances
│   │   └── Fetch priority tokens (USDT, USDC, etc)
│   ├── b. If Bitget fails → RPC fallback
│   │   ├── BNB: BSC JSON-RPC (eth_getBalance + eth_call)
│   │   └── TRX: TronGrid REST API
│   └── c. Normalize tokens (TokenNormalizerService)
├── 4. Enrich with USD prices (TokenPricingService)
│   └── Bitget Markets API → batchGetBaseInfo
├── 5. Cache result (TTL 30s)
└── 6. Return response
```

### API Response Shape

Semua error response mengikuti format:
```json
{ "error": "Pesan error dalam Bahasa Indonesia" }
```

Dinormalisasi oleh `HttpErrorFilter`.

---

## Frontend

### Component Hierarchy

```
<App>
├── <ErrorBoundary>
│   ├── <ThemeToggle />                    # 🌙/☀️
│   ├── <WalletSwitcher />                 # Multi-wallet dropdown
│   ├── <ChainSelector />                  # BNB / TRX pills
│   ├── <ConnectWallet /> (lazy)           # Wallet connection
│   ├── <AddressInput />                   # Manual address
│   ├── <BalanceCard />                    # Saldo + token table
│   ├── <TxHistory />                      # Transaction history
│   ├── <mobile-bar />                     # Sticky bottom bar
│   └── <share-section />                  # Share link button
└── <pull-indicator />                     # Pull-to-refresh
```

### State Management

```
App.jsx (useState)
├── chain: 'bnb' | 'trx'
├── activeAddress: string
├── connectionType: 'manual' | 'native-bitget' | 'wc-bnb' | 'wc-tron'
├── connectError: string
├── shareCopied: boolean
│
├── useAppConfig() → { config }
├── useBalance() → { data, loading, refreshing, error, fetchBalance }
├── useWallets() → { wallets, activeWallet, addWallet, removeWallet }
├── useAutoRefresh() → auto-refresh setiap N detik
└── usePullToRefresh() → gesture swipe-down di mobile
```

### Hooks

| Hook | File | Fungsi |
|------|------|--------|
| `useAppConfig` | `hooks/useAppConfig.js` | Fetch `/api/config` (WC projectId, refresh interval) |
| `useBalance` | `hooks/useBalance.js` | Fetch `/api/balance`, manage loading/error/data |
| `useAutoRefresh` | `hooks/useAutoRefresh.js` | setInterval untuk auto-refresh saldo |
| `usePullToRefresh` | `hooks/usePullToRefresh.js` | Touch gesture swipe-down untuk refresh |
| `useWallets` | `hooks/useWallets.js` | Multi-wallet localStorage (max 5) |

### Utilities

| Module | File | Fungsi |
|--------|------|--------|
| `chains` | `lib/chains.js` | Chain config (BNB, TRX) |
| `format` | `lib/format.js` | `formatUsd()`, `formatPrice()`, `shortenContract()` |
| `wallet` | `lib/wallet.js` | Provider detection, address validation, connect |
| `platform` | `lib/platform.js` | `isMobile()`, `isBitgetInAppBrowser()`, etc |
| `deeplink` | `lib/deeplink.js` | BKConnect deeplink ke Bitget Wallet |
| `walletconnect` | `lib/walletconnect.js` | WalletConnect session management |

---

## API Endpoints

### GET /api/health

Health check.

```json
{ "ok": true, "service": "dompet-bitget" }
```

### GET /api/config

App configuration.

```json
{
  "walletConnectProjectId": "bca850...",
  "autoRefreshSeconds": 60,
  "bitgetConfigured": true
}
```

### POST /api/balance

Ambil saldo wallet. Rate limit: 30 req/min per IP.

**Request:**
```json
{ "chain": "bnb", "address": "0x..." }
```

**Response:**
```json
{
  "source": "bitget",
  "chain": "bnb",
  "chainLabel": "BNB Chain",
  "address": "0x...",
  "nativeSymbol": "BNB",
  "nativeBalance": "1.234567",
  "tokens": [
    {
      "symbol": "BNB",
      "name": "BNB",
      "contract": "",
      "balance": "1.234567",
      "isNative": true,
      "priceUsd": 650.50,
      "valueUsd": 803.12,
      "icon": "https://..."
    }
  ],
  "totalUsd": 903.12,
  "pricingAvailable": true,
  "updatedAt": "2026-06-30T00:00:00.000Z"
}
```

### POST /api/history

Riwayat transaksi. Rate limit: 30 req/min per IP.

**Request:**
```json
{ "chain": "bnb", "address": "0x...", "limit": 10 }
```

**Response:**
```json
{
  "transactions": [
    {
      "hash": "0x...",
      "from": "0x...",
      "to": "0x...",
      "value": "0.123456",
      "symbol": "BNB",
      "timestamp": 1719705600000,
      "status": "success",
      "type": "send"
    }
  ]
}
```

### POST /api/token-info

Info token dari Bitget. Rate limit: 30 req/min per IP.

---

## Wallet Connection Flow

### 1. Bitget Extension (Desktop)

```
User klik "Bitget Extension"
→ window.bitkeep.ethereum.enable()
→ Dapat address
→ Selesai
```

### 2. Bitget Wallet Mobile (BKConnect)

```
User klik "Buka di Bitget Wallet"
→ Redirect ke https://bkcode.vip?action=dapp&url=...
→ Bitget Wallet buka web di browser internal
→ Auto-detect window.bitkeep.ethereum
→ Auto-connect (jika ?autoConnect=1)
→ User approve
→ Selesai
```

### 3. WalletConnect (BNB Desktop Fallback)

```
User klik "WalletConnect BNB Fallback"
→ EthereumProvider.init() dengan projectId
→ Modal QR code muncul
→ User scan dari Bitget Wallet di HP
→ Session established
→ Dapat address
→ Selesai
```

### 4. Manual Address

```
User ketik/paste alamat
→ Validasi format (EVM/Tron)
→ Langsung fetch saldo
→ Selesai
```

### Connection Types

| Type | Kode | Deskripsi |
|------|------|-----------|
| Manual | `manual` | User input alamat langsung |
| Bitget Extension | `native-bitget` | Provider Bitget di browser |
| WalletConnect BNB | `wc-bnb` | WalletConnect v2 untuk BNB |
| WalletConnect TRX | `wc-tron` | WalletConnect v2 untuk Tron |

---

## Environment Variables

File: `backend/.env`

| Variable | Required | Default | Deskripsi |
|----------|----------|---------|-----------|
| `PORT` | No | `3456` | Server port |
| `BITGET_API_KEY` | Yes* | - | Bitget Wallet API key |
| `BITGET_API_SECRET` | Yes* | - | Bitget Wallet API secret |
| `BITGET_BASE_URL` | No | `https://bopenapi.bgwapi.io` | Bitget API base URL |
| `BSC_RPC_URL` | No | `https://bsc-dataseed.binance.org` | BSC RPC endpoint |
| `TRONGRID_URL` | No | `https://api.trongrid.io` | TronGrid API endpoint |
| `WALLETCONNECT_PROJECT_ID` | No | - | Reown Cloud project ID |
| `AUTO_REFRESH_SECONDS` | No | `60` | Auto-refresh interval |

*Without Bitget API keys, the app falls back to RPC (native balance only, no USD prices).

---

## Development

### Prerequisites

- Node.js 20+
- npm

### Setup

```bash
# Clone
git clone <repo-url>
cd dompet.lelangu.my.id

# Backend
cd backend
cp .env.example .env
# Edit .env dengan API keys
npm install
npm run dev

# Frontend (terminal baru)
cd frontend
npm install
npm run dev
```

### Dev Server

- Frontend: `http://localhost:5173` (Vite dev server)
- Backend: `http://localhost:3456` (NestJS)
- Vite proxy: `/api` → `http://localhost:3456`

### Build

```bash
# Backend
cd backend
npm run build        # TypeScript → dist/

# Frontend
cd frontend
npm run build        # Vite → ../public/
```

---

## Deployment

### Production Stack

- **Server**: Ubuntu VPS
- **Process Manager**: PM2 (cluster mode)
- **Web Server**: NestJS serve static (no Nginx needed)
- **SSL**: Certbot

### PM2 Commands

```bash
pm2 start ecosystem.config.cjs    # Start
pm2 restart dompet-bitget          # Restart
pm2 logs dompet-bitget             # View logs
pm2 monit                          # Monitor
```

### Deploy Flow

```bash
# 1. Build frontend
cd frontend && npm run build

# 2. Build backend
cd ../backend && npm run build

# 3. Restart PM2
pm2 restart dompet-bitget
```

### Log Location

```
/home/ubuntu/.pm2/logs/dompet-bitget-error.log
/home/ubuntu/.pm2/logs/dompet-bitget-out.log
```

Log config: JSON format, max 10MB, keep 5 files.

---

## Testing

### Backend Tests

```bash
cd backend
npm test                  # Run once
npm run test:watch        # Watch mode
```

Coverage: 6 test files, ~30 tests
- Address validation
- DTO validation
- HTTP error filter
- Memory cache
- Token normalizer
- Token pricing

### Frontend Tests

```bash
cd frontend
npm test                  # Run once
npm run test:watch        # Watch mode
```

Coverage: 3 test files, 25 tests
- Wallet validation (EVM, Tron, shortenAddress)
- Format utils (formatUsd, formatPrice, shortenContract)
- Chain config (getChainConfig)

---

## Security

### Headers

| Header | Value | Purpose |
|--------|-------|---------|
| X-Frame-Options | DENY | Prevent clickjacking |
| X-Content-Type-Options | nosniff | Prevent MIME sniffing |
| X-XSS-Protection | 1; mode=block | Legacy XSS filter |
| Referrer-Policy | strict-origin-when-cross-origin | Control referrer |
| Permissions-Policy | camera=(), microphone=(), geolocation=() | Disable APIs |
| Strict-Transport-Security | max-age=31536000 (production) | HSTS |
| Content-Security-Policy | See main.ts | CSP whitelist |
| X-Powered-By | Removed | Hide framework |

### CORS

- Origin whitelist: `dompet.lelangu.my.id` + localhost dev
- Methods: GET, POST only
- Credentials: disabled

### Rate Limiting

| Scope | Limit | Window |
|-------|-------|--------|
| Global | 120 requests | 60 detik |
| /api/balance | 30 requests | 60 detik |
| /api/history | 30 requests | 60 detik |
| /api/token-info | 30 requests | 60 detik |

### Validation

- Address: strict regex (EVM: `0x` + 40 hex, Tron: `T` + 32-33 base58)
- DTO: `whitelist: true`, `forbidNonWhitelisted: true`
- Chain: validated against supported chains list

---

## Sprint Log

| Sprint | Focus | Status | Tanggal |
|--------|-------|--------|---------|
| 1 | Quick Wins | ✅ | 2026-06-29 |
| 2 | Mobile Polish | ✅ | 2026-06-29 |
| 3 | Testing & Reliability | ✅ | 2026-06-30 |
| 4 | Multi-Wallet & History | ✅ | 2026-06-30 |
| 5 | Advanced Features | ⏳ | - |
| 6 | DevOps | ⏳ | - |

Detail per sprint: [SPRINT-LOG.md](./SPRINT-LOG.md)

---

## License

Private — untuk penggunaan internal.
