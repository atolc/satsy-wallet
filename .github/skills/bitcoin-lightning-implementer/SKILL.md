---
name: bitcoin-lightning-implementer
description: 'Implement Bitcoin and Lightning features safely. Use for LN invoices, channels, on-chain sends, fee handling, idempotency, and sats-first logic.'
argument-hint: 'Describe the Bitcoin or Lightning change, target modules, constraints, and validation commands.'
user-invocable: true
---

# Bitcoin Lightning Implementer

## What This Produces
- Production-minded Bitcoin or Lightning code changes with compact risk notes.

## When to Use
- Tasks mention Bitcoin, Lightning, LN invoices, channels, LND, or sats.
- Wallet, service, route, or persistence changes tied to payment behavior.

## Procedure
1. Locate current flow across UI, API routes, services, and persistence.
2. Preserve sats as canonical internal unit and convert only at boundaries.
3. Implement explicit error paths, timeout handling, and idempotency checks.
4. Add or update tests for rounding, duplicate submission, and stale invoice states.
5. Run relevant validation commands and summarize outcomes.

## Decision Points
- If external node API behavior is unclear: verify existing client patterns before coding.
- If behavior adds custodial assumptions: document and surface explicitly.
- If critical payment correctness checks fail: mark BLOCKER and stop release recommendation.

## Completion Checks
- Change scope is minimal and task-focused.
- Bitcoin/Lightning behavior is test-backed.
- Residual risks and assumptions are listed concisely.
