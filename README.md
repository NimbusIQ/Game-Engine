# Game Studio: Sovereign Earth // Nexus & Illuminati: The Evidence Game

A deterministic civilization strategy simulator and historical investigation suite built with React, Vite, TypeScript, Tailwind CSS, Express, and server-side Gemini 4 (`gemini-4-hydrogen`) advisory integration.

## Flagship Workspaces

1. **Sovereign Earth // Nexus** (`/src/components/sovereignEarth/SovereignEarthGame.tsx`)
   - **20-Year Campaign**: Govern **Aurion Imperium** against **Valkar Dominion**, authorizing up to **3 directives per year**.
   - **Core Systems**: Track `Treasury`, `Population`, `Food`, `Water`, and `Energy` alongside `Stability`, `Loyalty`, `Economy`, `Technology`, and `Military` across **3 specialized cities** and **8 strategic projects** (*Aqua Grid*, *Helios Reactor Array*, *Terraced Agrisystems*, *Aegis Perimeter Bastion*, *Imperial Civic Charter*, *Border Enclave Accord*, *TruthLayer Sovereign Archive*, *Emergency Reserve Mobilization*).
   - **Nexus Replay & SHA-256 Bar**: Step Year, Run/Pause, Speed (`0.5x–5x`), Replay from Start, Verify Replay (per-year canonical SHA-256 checkpoint verification), Event Chronicle, and JSON Replay Manifest Export.
   - **Server-Side Advisor**: Optional read-only Gemini 4 analysis (`POST /api/advice`) strictly filtered against server-computed eligible Action IDs.

2. **Illuminati: The Evidence Game** (`/src/components/evidenceGame/IlluminatiEvidenceGame.tsx`)
   - **Smallpox & Mesoamerica Investigation**: Multi-tab historical dossier (*Summary*, *Evidence*, *Contradictions*, *Experts*, *My Analysis*) with `Add to Evidence Board`.
   - **8-Card Visual Inventory & Synthesis**: Interactive Chaco Canyon parser paired with an 8-card primary artifact inventory and `Combine Items` deductions.
   - **The Archives**: Searchable primary-source repository across 8 categories backed by shared **TruthLayer** provenance and SHA-256 content digests.
   - Preserves World Map, 1893 World's Fair Blueprint Examiner, Vatican Console, Hypothesis Corkboard, Lore of Giants & Newton *Opticks*, and 4-Pillar Verdict Board.

3. **Additional Studio Modules**: *Babel Expedition*, *Match Replay*, *Tesla Eco-Sim*, and *Arcade Flight*.

## Schemas & Contracts

- `WorldState`, `Action`, `Event`, `Advice`, `AgentDecision`, `GameCommand`, `ReplayManifest`, `CheckpointHash`: `/src/game/types.ts`
- `TruthLayerRecord`, `TruthLayerClaim`, `ProvenanceStatus`: `/src/truthLayer/types.ts`

## Local Run, Verification & Deploy

```bash
# Install dependencies
npm install

# Run full-stack Express + Vite dev server on port 3000
npm run dev

# Verify TypeScript & production build
npm run lint
npm run build

# Run deterministic kernel & allowlist verification suite
npx tsx src/game/__tests__/verifyKernel.ts

# Production start (after npm run build)
NODE_ENV=production npm start
```

Configure `GEMINI_API_KEY` in environment secrets to enable server-side Gemini 4 endpoints (`/api/advice`, `/api/gemini/*`). All simulation mechanics run 100% deterministically offline when `GEMINI_API_KEY` is unset.
