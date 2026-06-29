# AGENTS.md — Dompet Bitget

> Instruksi untuk AI agent yang bekerja di project ini.

---

## Project Overview

**Dompet Bitget** — Aplikasi cek saldo wallet Bitget di BNB Chain dan Tron dengan estimasi nilai USD.

- **Live**: https://dompet.lelangu.my.id
- **Backend**: NestJS + TypeScript (port 3456)
- **Frontend**: React + Vite
- **Process Manager**: PM2 (app name: `dompet-bitget`)

---

## Aturan Wajib

### 1. Shell Command: Pakai `rtk`

Semua shell command HARUS diawali dengan `rtk`:

```bash
rtk npm run build
rtk npm test
rtk curl -s http://localhost:3456/api/health
rtk pm2 restart dompet-bitget
rtk find . -name '*.ts'
```

Lihat `/home/ubuntu/.codex/RTK.md` untuk detail.

### 2. Working Directory untuk Sub-Agent

Sub-agent TIDAK inherit working directory dari parent. SELALU cantumkan path absolut:

```
# Backend commands
cd /var/www/dompet.lelangu.my.id/backend && rtk npm run build

# Frontend commands  
cd /var/www/dompet.lelangu.my.id/frontend && rtk npm run build

# Project root
cd /var/www/dompet.lelangu.my.id && rtk pm2 restart dompet-bitget
```

### 3. Debugging Workflow

Ketika ada error atau hal yang tidak diketahui:

1. **Engram dulu** — `mem_context` atau `mem_search` untuk cek pengalaman sebelumnya
2. **Firecrawl** — Kalau Engram tidak ada, `firecrawl_search` atau `firecrawl_scrape` untuk cari di internet
3. **Baru implementasi** — Jangan langsung tebak

### 4. Bahasa

- User berbicara Bahasa Indonesia → Balas Bahasa Indonesia
- Kode, komentar, dan variable name → Bahasa Inggris
- Error messages di UI → Bahasa Indonesia
- Console logs → Bahasa Inggris

---

## Sprint Workflow

Setiap sprint mengikuti 5 fase ini secara berurutan:

```
┌─────────────────────────────────────────────┐
│  1. TRIAGE       ← Orchestrator             │
│     ↓ Scope, prioritas, acceptance criteria  │
├─────────────────────────────────────────────┤
│  2. WORKER       ← Sub-agent (implementasi) │
│     ↓ Kode berubah, fitur terbangun         │
├─────────────────────────────────────────────┤
│  3. QA CHECKS    ← Sub-agent (testing)      │
│     ↓ Verifikasi fungsi, edge cases         │
├─────────────────────────────────────────────┤
│  4. SECURITY     ← Sub-agent (review)       │
│     ↓ Audit vulnerabilities, headers, etc   │
├─────────────────────────────────────────────┤
│  5. UPDATE DOCS  ← Sub-agent (dokumentasi)  │
│     ↓ README, changelog, comments           │
└─────────────────────────────────────────────┘
```

### Fase Detail

| Fase | Siapa | Tugas |
|------|-------|-------|
| Triage | Orchestrator | Analisa task, definisi scope, tulis acceptance criteria |
| Worker | Sub-agent | Implementasi kode, build, verifikasi |
| QA Checks | Sub-agent | Jalankan test, cek response API, verifikasi build |
| Security | Sub-agent | Review headers, CORS, validation, data leakage |
| Update Docs | Sub-agent | Update SPRINT-LOG.md, komentar kode |

### Rules

- Task dalam sprint HARUS dikerjakan sub-agent
- Orchestrator koordinasi, review, dan approve
- Sub-agent gunakan `context: "fresh"` untuk review independen
- Setelah sub-agent selesai, orchestrator restart PM2 jika perlu

---

## Project Structure

```
/var/www/dompet.lelangu.my.id/
├── README.md              # Knowledge base lengkap
├── SPRINT-LOG.md          # Log per sprint
├── AGENTS.md              # ← Kamu di sini
├── ecosystem.config.cjs   # PM2 config
├── public/                # Frontend build (served by backend)
├── backend/               # NestJS + TypeScript
│   ├── src/
│   │   ├── main.ts        # Entry point, security headers
│   │   ├── app.module.ts  # Root module
│   │   ├── balance/       # Core: saldo wallet
│   │   ├── history/       # Riwayat transaksi
│   │   ├── bitget/        # Bitget API client
│   │   ├── tokens/        # Token metadata & pricing
│   │   ├── rpc/           # BSC/Tron RPC fallback
│   │   ├── cache/         # In-memory TTL cache
│   │   ├── chains/        # Chain config (BNB, TRX)
│   │   ├── config/        # App config endpoint
│   │   ├── validation/    # Address validation
│   │   └── common/        # HttpErrorFilter
│   ├── test/              # Unit tests (vitest)
│   └── .env               # Environment variables
└── frontend/              # React + Vite
    ├── src/
    │   ├── App.jsx        # Root component
    │   ├── components/    # UI components
    │   ├── hooks/         # Custom hooks
    │   └── lib/           # Utilities
    └── vite.config.js
```

---

## API Endpoints

| Method | Path | Rate Limit | Deskripsi |
|--------|------|------------|-----------|
| GET | `/api/health` | 120/min | Health check |
| GET | `/api/config` | 120/min | App config (WC projectId, refresh interval) |
| POST | `/api/balance` | 30/min | Saldo wallet (chain, address) |
| POST | `/api/history` | 30/min | Riwayat transaksi (chain, address, limit) |
| POST | `/api/token-info` | 30/min | Info token |

Error response format: `{ "error": "Pesan dalam Bahasa Indonesia" }`

---

## Chain Support

| Chain | ID | Native | Address Format | WalletConnect |
|-------|-----|--------|----------------|---------------|
| BNB Chain | `bnb` | BNB | `0x` + 40 hex chars | ✅ |
| Tron | `trx` | TRX | `T` + 32-33 base58 chars | ❌ (native only) |

---

## Wallet Connection

| Metode | Kode | Kapan Pakai |
|--------|------|-------------|
| Bitget Extension | `native-bitget` | Desktop dengan Bitget browser extension |
| BKConnect Deeplink | `native-bitget` | Mobile → buka di Bitget Wallet app |
| WalletConnect | `wc-bnb` | Desktop fallback untuk BNB |
| Manual | `manual` | Input alamat langsung |

### BKConnect Flow (Mobile)

```
User klik "Buka di Bitget Wallet"
→ https://bkcode.vip?action=dapp&url=...
→ Bitget buka web di browser internal
→ Auto-detect window.bitkeep.ethereum
→ User approve → connected
```

---

## Tech Stack Key Points

### Backend

- **NestJS 11** dengan Express adapter
- **TypeScript 6** dengan ESM modules (`.js` extension in imports)
- **@nestjs/throttler** untuk rate limiting (IP-based)
- **class-validator** untuk DTO validation
- **Vitest** untuk unit testing
- **HMAC-SHA256** untuk Bitget API signing

### Frontend

- **React 19** dengan hooks
- **Vite 6** untuk build
- **WalletConnect v2** (EthereumProvider untuk BNB, SignClient untuk Tron)
- **localStorage** untuk multi-wallet & theme preference
- **Lazy loading** untuk ConnectWallet component

### Security

- 8 security headers (X-Frame-Options, CSP, HSTS, dll)
- CORS whitelist (bukan wildcard)
- Rate limiting per-endpoint (30 req/min)
- Address validation regex (EVM & Tron)
- No `X-Powered-By` header

---

## Environment Variables

```bash
# backend/.env
PORT=3456
BITGET_API_KEY=              # Required untuk multi-token + USD prices
BITGET_API_SECRET=           # Required untuk Bitget API signing
BITGET_BASE_URL=https://bopenapi.bgwapi.io
BSC_RPC_URL=https://bsc-dataseed.binance.org
TRONGRID_URL=https://api.trongrid.io
WALLETCONNECT_PROJECT_ID=    # Reown Cloud project ID
AUTO_REFRESH_SECONDS=60
```

---

## Common Commands

```bash
# Development
cd /var/www/dompet.lelangu.my.id/frontend && rtk npm run dev
cd /var/www/dompet.lelangu.my.id/backend && rtk npm run dev

# Build
cd /var/www/dompet.lelangu.my.id/frontend && rtk npm run build
cd /var/www/dompet.lelangu.my.id/backend && rtk npm run build

# Test
cd /var/www/dompet.lelangu.my.id/frontend && rtk npm test
cd /var/www/dompet.lelangu.my.id/backend && rtk npm test

# Deploy
cd /var/www/dompet.lelangu.my.id/frontend && rtk npm run build
cd /var/www/dompet.lelangu.my.id/backend && rtk npm run build
rtk pm2 restart dompet-bitget

# Logs
rtk pm2 logs dompet-bitget --lines 20 --nostream
rtk pm2 monit

# Health check
rtk curl -s http://localhost:3456/api/health
rtk curl -s http://localhost:3456/api/config
```

---

## Sprint Status

| Sprint | Focus | Status |
|--------|-------|--------|
| 1 | Quick Wins (security headers, error boundary) | ✅ |
| 2 | Mobile Polish (dark mode, pull-to-refresh) | ✅ |
| 3 | Testing & Reliability (unit tests, CORS) | ✅ |
| 4 | Multi-Wallet & History | ✅ |
| 5 | Advanced Features | ⏳ |
| 6 | DevOps (CI/CD, monitoring) | ⏳ |

---

## Referensi

- **Knowledge base**: [README.md](./README.md)
- **Sprint log**: [SPRINT-LOG.md](./SPRINT-LOG.md)
- **RTK docs**: `/home/ubuntu/.codex/RTK.md`
- **Bitget API docs**: https://web3.bitget.com/en/docs
- **WalletConnect docs**: https://docs.walletconnect.com
