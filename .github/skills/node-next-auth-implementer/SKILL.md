---
name: node-next-auth-implementer
description: 'Implement Node.js, TypeScript, and Next.js authentication safely. Use for credentials auth, Google or GitHub OAuth, sessions, tokens, and access control.'
argument-hint: 'Describe the auth change, target modules, auth method, and validation commands.'
user-invocable: true
---

# Node Next Auth Implementer

## What This Produces
- Secure auth implementation updates with compact validation and risk reporting.

## When to Use
- Credentials sign-in, OAuth callbacks, session handling, or route authorization tasks.
- Next.js route handlers and Prisma-backed auth persistence updates.

## Procedure
1. Map auth flow across UI, route handlers, services, and data model.
2. Prefer custom auth via Next.js route handlers plus Prisma-backed persistence unless existing framework dictates otherwise.
3. Enforce typed request and response contracts.
4. Implement validation, explicit error mapping, and secure cookie or session defaults.
5. Add tests for success, failure, expiry, replay, and callback error paths.
6. Validate via lint, build, and test commands.

## Decision Points
- If process.env access appears in auth code: replace with getServerEnv().
- If new Prisma client instances appear: replace with shared Prisma client.
- If security and DX conflict: choose secure default and document tradeoff.
- If critical session or auth integrity checks fail: mark BLOCKER and stop release recommendation.

## Completion Checks
- No plaintext secrets or weak defaults introduced.
- Auth behavior is deterministic under failure scenarios.
- Risks and assumptions are captured in short bullets.
