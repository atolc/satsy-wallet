# Copilot Instructions

## Architecture
- Keep all backend logic inside `lib/server` grouped by domain.
- Access infrastructure through modules in `lib/server/services/*`.
- Keep route handlers thin and delegate logic to service modules.
- Export every server module from the barrel `lib/server/index.ts`.

## Data Layer
- Use Prisma as the only ORM and keep schema updates in `prisma/schema.prisma`.
- Use the shared Prisma client from `lib/server/db/prisma.ts`.
- Models: `User`, `Session`, `Wallet` (one-per-user via `@unique userId`), `WalletAddress`, `Transaction`, `LnInvoice`.
- Use `BigInt` for sats amounts in the database; serialize as strings in API responses.

## Configuration
- Read environment variables via `getServerEnv()` in `lib/server/config/env.ts`.
- Do not read raw `process.env` directly inside route handlers or services.

## Wallet Scope
- The current product scope is Bitcoin-only (on-chain + Lightning Network).
- Do not add non-Bitcoin assets or swap flows unless requested.

## Wallet Architecture
- Custodial model: Bitcoin Core holds private keys, LND handles Lightning.
- **Sats-first**: all internal amounts use satoshis as the canonical unit.
- Ledger-based balance: calculated from the `Transaction` table, not from node queries.
- Wallets are created lazily on first access via `getOrCreateWallet(userId)`.
- On-chain addresses are labelled `user_{userId}` in Bitcoin Core for transaction tracking.

## Service Layer
- `lib/server/services/bitcoin/service.ts` — typed wrappers around Bitcoin Core JSON-RPC.
- `lib/server/services/lightning/service.ts` — typed wrappers around ln-service (LND gRPC).
- `lib/server/services/wallet/service.ts` — orchestration: wallet CRUD, balance, send/receive, sync, fee estimation.
- `lib/server/services/auth/service.ts` — auth logic + `getAuthenticatedUser()` helper for route handlers.
- `lib/server/services/qrcode/service.ts` — QR code generation via the `qrcode` package.

## API Routes
- Wallet routes live under `app/api/wallet/`:
  - `GET /api/wallet` — wallet info (balance, address).
  - `POST /api/wallet/address` — generate new on-chain address.
  - `POST /api/wallet/send` — send on-chain transaction.
  - `GET /api/wallet/transactions` — paginated transaction history.
  - `GET /api/wallet/fees` — fee estimates (low/medium/high).
  - `POST /api/wallet/lightning/invoice` — create Lightning invoice.
  - `POST /api/wallet/lightning/pay` — pay Lightning invoice.
  - `POST /api/wallet/lightning/decode` — decode bolt11 payment request.
  - `POST /api/wallet/qrcode` — generate QR code data URL.
- All wallet routes use `getAuthenticatedUser()` for session-based auth.

## Frontend Conventions
- Wallet state is provided via `context/wallet-context.tsx` (React context).
- Frontend fetches from `/api/wallet/*` endpoints with `credentials: 'include'`.
- Display amounts in BTC at UI boundaries; pass sats internally.
- BTC price is fetched client-side from CoinGecko for USD conversion.
- Receive view supports both on-chain (QR of `bitcoin:` URI) and Lightning (invoice creation).
- Send view auto-detects Lightning invoices (lnbc/lntb/lnbcrt prefix).

## Code Quality
- Prefer reusable components over duplicated UI blocks.
- Keep modules small, typed, and domain-focused.
