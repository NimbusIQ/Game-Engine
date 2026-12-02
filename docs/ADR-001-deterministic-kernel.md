# ADR-001: Deterministic Simulation Kernel, Read-Only Gemini Advisor, and TruthLayer Bridge

## Status
Accepted — December 2026 (`rulesetVersion: 1.0.0-nexus`)

## Context
**Game Studio** unifies two flagship experiences—**Sovereign Earth // Nexus** (a 20-year civilization strategy simulation) and **Illuminati: The Evidence Game** (a historical investigation and archival forensics platform). Combining deterministic game systems, external LLM advisory, and historical claims introduces three structural risks:
1. Non-deterministic drift (`Math.random()`, timer coupling, or mutable external state) breaking campaign reproducibility.
2. LLM hallucination of unavailable actions, invented metrics, or direct mutation of simulation state.
3. Conflation of generative AI commentary with verified primary historical evidence.

## Decision

### 1. Pure Deterministic Kernel (`/src/game/engine.ts`)
- All state transitions flow through `dispatchCommand(state, command)` over immutable `WorldState` snapshots.
- Randomness is derived exclusively via a seeded Mulberry32 generator (`nextDeterministicFloat(seed, rngCursor)`) advancing `rngCursor` deterministically. Zero `Math.random()` calls exist in the kernel.
- Playback speed (`0.5x`, `1x`, `2x`, `5x`) regulates only the UI step cadence timer and never enters state transitions.
- Every checkpoint supports canonical key-sorted JSON serialization (`canonicalStringify`) and Web Crypto `SHA-256` hashing via `replayAndVerifyCampaign`.

### 2. Server-Side Read-Only Gemini 4 Advisor (`/server/advisor.ts`)
- Gemini (`gemini-4-hydrogen`) runs strictly server-side behind `POST /api/advice`; zero API keys exist in client bundles.
- The advisor receives a read-only `WorldState` snapshot and server-derived `ELIGIBLE_ACTION_IDS`.
- Every returned recommendation passes through `validateAndFilterDecision`, stripping any action ID not currently unlocked, affordable, and within the 3-directive annual quota.
- If Gemini is offline or unconfigured, the simulation remains 100% playable deterministically.

### 3. Shared TruthLayer Registry (`/src/truthLayer/registry.ts`)
- Historical records are frozen immutable entries containing publisher, source date, retrieval timestamp, license, claim-level classifications (`documented`, `disputed`, `unsupported`, `symbolic`), and explicit provenance (`verified`, `contested`, `unknown`, `fictionalized`).
- Only `verified` or `contested` primary records compile into Sovereign Earth scenario events (`getCompiledBridgeEvents`). AI-generated text is strictly excluded from TruthLayer evidence records.
