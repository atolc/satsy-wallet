---
name: bitcoin-finance-auditor
description: 'Audit financial correctness for Bitcoin and decentralized flows. Use when validating balances, ledger invariants, fees, settlement logic, accounting mappings, and implementation integrity.'
argument-hint: 'Describe the feature or flow, source files, accounting expectations, and acceptable risk tolerance.'
user-invocable: true
---

# Bitcoin Finance Auditor

## What This Produces
- A compact financial correctness assessment for Bitcoin and decentralized payment flows.
- A pass/fail checklist with concrete fixes for accounting and implementation gaps.
- BLOCKER status when critical checks fail.

## When to Use
- New wallet or payment features touching balances, fees, or settlement.
- Refactors affecting transaction state transitions or ledger persistence.
- Reviews where financial accuracy and decentralization assumptions must be explicit.

## Procedure
1. Map money movement end to end.
2. Identify units and conversions at each boundary; enforce sats as canonical internal unit.
3. Apply double-entry accounting and link each financial movement to its corresponding system event and, when applicable, Bitcoin on-chain transaction evidence.
4. Verify accounting invariants:
- Assets minus liabilities equals equity movement consistency.
- Debits and credits are complete and balanced for each state transition.
- Fees are separated from principal and never double-counted.
5. Validate settlement lifecycle states (created, pending, confirmed, failed, reversed if supported).
6. Check decentralization assumptions:
- No hidden custodial dependency without explicit documentation.
- Node and network failures are handled without silent balance corruption.
7. Produce remediation steps ordered by severity.

## Decision Points
- If source data is incomplete: mark as TODO and block final sign-off.
- If rounding or conversion ambiguity exists: require deterministic rule and test coverage.
- If reconciliation cannot be reproduced: fail audit until reproducible.
- If a critical invariant fails: mark BLOCKER and require remediation before release.

## Completion Checks
- All monetary paths are mapped and reconciled.
- Invariants hold in normal and failure paths.
- Known assumptions and residual risks are documented in compact bullets.
