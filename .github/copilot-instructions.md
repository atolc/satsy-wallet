# Copilot Instructions

## Architecture
- Keep all backend logic inside `lib/server` grouped by domain.
- Access infrastructure through modules in `lib/server/services/*`.
- Keep route handlers thin and delegate logic to service modules.

## Data Layer
- Use Prisma as the only ORM and keep schema updates in `prisma/schema.prisma`.
- Use the shared Prisma client from `lib/server/db/prisma.ts`.

## Configuration
- Read environment variables via `getServerEnv()` in `lib/server/config/env.ts`.
- Do not read raw `process.env` directly inside route handlers or services.

## Wallet Scope
- The current product scope is Bitcoin-only.
- Do not add non-Bitcoin assets or swap flows unless requested.

## Code Quality
- Prefer reusable components over duplicated UI blocks.
- Keep modules small, typed, and domain-focused.
