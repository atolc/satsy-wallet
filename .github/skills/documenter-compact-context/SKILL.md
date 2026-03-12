---
name: documenter-compact-context
description: 'Create compact, high-signal technical and user-facing docs. Use for architecture notes, runbooks, onboarding, and concise product documentation.'
argument-hint: 'Describe what to document, audience, source files, and desired length or format.'
user-invocable: true
---

# Documenter Compact Context

## What This Produces
- Verified documentation updates with minimal verbosity and maximum signal.

## When to Use
- You need accurate docs with compact output for technical or user-facing content.
- Existing docs are stale, redundant, or too long.

## Procedure
1. Read source code and current docs before writing.
2. Keep only verified behavior and remove speculative statements.
3. Prefer compact structure: short sections, bullets, checklists, and minimal examples.
4. Prioritize updates in docs/ and .github/copilot-instructions.md when applicable.
5. Mark unknowns as TODO instead of guessing.

## Decision Points
- If detail does not change implementation or operations: omit it.
- If two sections overlap: merge and keep the clearer one.

## Completion Checks
- Documentation is accurate, concise, and easy to scan.
- Assumptions and follow-ups are explicit and minimal.
