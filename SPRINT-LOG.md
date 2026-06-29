# Sprint Log — Dompet Bitget

## Sprint 1: Quick Wins ✅ (2026-06-29)

### Changes
1. **Security Headers** — `backend/src/main.ts`
   - X-Frame-Options: DENY
   - X-Content-Type-Options: nosniff
   - X-XSS-Protection: 1; mode=block
   - Referrer-Policy: strict-origin-when-cross-origin
   - Permissions-Policy: camera=(), microphone=(), geolocation=()
   - Strict-Transport-Security (production only)
   - Removed X-Powered-By header

2. **Copy Address Button** — `frontend/src/components/ConnectWallet.jsx`
   - Tombol 📋 di address pill
   - Feedback visual ✅ selama 2 detik

3. **Error Boundary** — `frontend/src/components/ErrorBoundary.jsx`
   - Menangkap React crash
   - Tampilkan pesan error + tombol "Coba Lagi"
   - Wrap App di `main.jsx`

4. **Environment Validation** — `backend/src/main.ts`
   - Startup warning jika BITGET_API_KEY/BITGET_API_SECRET kosong
   - Startup warning jika WALLETCONNECT_PROJECT_ID kosong

### Security Findings (for future sprints)
- ⚠️ CSP (Content-Security-Policy) belum ditambahkan — Sprint 2/3
- 📝 CORS masih allow all origins — bisa dibatasi ke domain sendiri

## Sprint 2: Mobile Polish ✅ (2026-06-29)

### Changes
1. **Dark Mode** — `frontend/src/index.css`, `frontend/src/components/ThemeToggle.jsx`, `frontend/src/App.jsx`
   - CSS variables untuk tema gelap (`[data-theme="dark"]`)
   - Auto-detect `prefers-color-scheme` dari OS
   - Toggle 🌙/☀️ di header
   - Preference tersimpan di localStorage

2. **Pull-to-Refresh** — `frontend/src/hooks/usePullToRefresh.js`, `frontend/src/App.jsx`
   - Touch gesture swipe-down untuk refresh saldo
   - Visual indicator "Tarik ke bawah..." / "Lepas untuk refresh..."
   - Damped distance, scroll guard, re-entry lock
   - Hanya aktif di mobile + ada alamat aktif

3. **Code Splitting** — `frontend/src/App.jsx`
   - ConnectWallet lazy-loaded via `React.lazy()`
   - WalletConnect modules di chunk terpisah
   - Suspense fallback "Memuat wallet connector..."

4. **CSP Header** — `backend/src/main.ts`
   - Content-Security-Policy header ditambahkan
   - Covers: self, fonts.googleapis.com, bopenapi.bgwapi.io, bsc-dataseed.binance.org, trongrid.io, walletconnect.com/.org

### Security Notes
- CSP `style-src 'unsafe-inline'` — acceptable untuk app ini (no innerHTML)
- CORS masih wildcard — bisa dibatasi di sprint berikut

## Sprint 3: Testing & Reliability ✅ (2026-06-30)

### Changes
1. **Frontend Tests** — `frontend/vitest.config.ts`, `frontend/src/lib/*.test.js`
   - Vitest + jsdom environment configured
   - 25 unit tests: wallet validation, format utils, chain config
   - `npm test` dan `npm run test:watch` scripts

2. **Rate Limit per-IP** — `backend/src/app.module.ts`
   - Sudah aktif via @nestjs/throttler default (req.ip tracking)
   - Global: 120 req/min
   - Balance endpoint: 30 req/min
   - Token-info endpoint: 30 req/min

3. **PM2 Log Rotation** — `ecosystem.config.cjs`
   - JSON log format
   - max_size: 10MB, retain: 5 files
   - Paths: /home/ubuntu/.pm2/logs/

4. **CORS Restriction** — `backend/src/main.ts`
   - Whitelist: dompet.lelangu.my.id + localhost dev ports
   - Methods: GET, POST only
   - credentials: false

### Security Notes
- Rate limit headers (X-RateLimit-*) not returned by default — bisa ditambah jika perlu
- PM2 log rotation perlu pm2-logrotate module untuk rotasi aktual di disk
- CORS localhost entries hanya untuk development

## Sprint 4: Multi-Wallet & History ✅ (2026-06-30)

### Changes
1. **Multi-wallet Hook** — `frontend/src/hooks/useWallets.js`
   - localStorage persistence (key: dompet-wallets)
   - Max 5 wallets, add/remove/select
   - Auto-save on connect/manual address input

2. **Wallet Switcher UI** — `frontend/src/components/WalletSwitcher.jsx`
   - Dropdown dengan daftar wallet
   - Highlight wallet aktif
   - Tombol hapus per wallet
   - Label + shortened address

3. **Share Link** — `frontend/src/App.jsx`
   - URL params: ?address=...&chain=...
   - Auto-load wallet dari URL
   - Tombol "Bagikan Link" copy URL ke clipboard
   - URL update via history.replaceState

4. **Transaction History** — `backend/src/history/`, `frontend/src/components/TxHistory.jsx`
   - Backend: HistoryService + HistoryController + HistoryModule
   - BNB: Etherscan v2 API
   - TRX: TronGrid API
   - Cache 60 detik, rate limit 30 req/min
   - Frontend: 10 tx terakhir, skeleton loading, relative time

### Notes
- Etherscan API pakai placeholder key (YourApiKeyToken) — perlu key asli untuk production
- Tron hex-to-base58 belum diimplementasi (return hex as-is)
- Belum ada unit test untuk useWallets dan TxHistory
