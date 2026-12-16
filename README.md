# The Public City: A Sociological Atlas of Philadelphia

A multi-era sociological city-building and civic-governance simulation grounded in Philadelphia's history and geography (~1682 to ~2050). Start with **Play from 1682** to help Southwark, or choose an Era to watch its narrated prologue. ([GitHub repository](https://github.com/JacobStephens2/the-public-city))

**Milestone 1** implements **Era 1 (1682–1854)**—spanning from William Penn's Charter and Lenape Shackamaxon to the 1854 Act of Consolidation—across 12 historic Philadelphia **Districts** rendered as an interactive SVG historical atlas.

---

## Keeping your mandate

Pass on ordinary petitions to save money. Breaking a promise costs 5 Legitimacy. After three turns, an **urgent petition** can arrive if the city’s Equity Floor is below 50 and a District’s Bodily Health, Civic Voice or Social Belonging falls below 40. New urgent petitions wait until you have an affordable response and no outstanding promise.

You have two turns to meet one target. You can use Atlas projects directly or pledge to a specific District. Success restores up to 6 Legitimacy and gives you four turns before another urgent petition can appear. Missing the deadline costs 18 Legitimacy even if you passed. The city can petition again next turn. Your term ends at 12 Legitimacy or less. If you lose during an urgent petition, you can retry from the turn it arrived.

## Core Design

- **Role & Stakes**: Play as Philadelphia's evolving **Steward**, allocating limited Treasury and Political Capital to shape **Human Flourishing** (material security, bodily health, social belonging, dignity/inclusion, and civic voice—tracked both city-wide and at the **Cohort** Equity Floor) while avoiding fiscal insolvency, anomic breakdown, or legitimacy collapse.
- **Unified 4-Layer Sociological Engine** (`src/sim/`):
  1. **Material Base** *(Marx / Harvey / Alonso–Muth–Mills / Forrester)*: Land-rent gradients, housing quality aging, and wage-to-rent pressure.
  2. **Cohesion & Plausibility** *(Durkheim / Berger & Luckmann / Du Bois / Burgess)*: Rapid turnover **Anomie** buffered by local **Civic Institutions** and **Plausibility Structures**.
  3. **Stratification & Institutional Power** *(Weber / Tilly / Memmi / Foucault)*: Non-essentialist status exclusion, **Faction** patronage vs. rational-legal civil service, and institutional inertia resisting abrupt sovereign, disciplinary, or biopolitical shifts.
  4. **Spatial Contact & Sorting** *(Simmel / Axelrod / Schelling)*: Cultural convergence across **Transit Corridors**, crosscutting public spheres, and rent/tipping migration.
- **Systemic Alternate History**: Exogenous **Historical Currents** arrive from outside Philadelphia while five **Inflection Points** (1737 Walking Purchase, 1788 Free African Society, 1793 Yellow Fever, 1844 Nativist Crisis, 1854 Consolidation) branch Philadelphia's trajectory internally.
- **Inspectable Lenses & Primary Bibliography**: Switch between five **Sociological Lenses** over the map and open the in-game **Sources Codex** to trace every mechanic and event to its primary historical or theoretical source.
- **Optional Live Narrative & Voice Layer**: When `GEMINI_API_KEY` is present in the server environment, server middleware calls `@google/genai` (`gemini-3.5-flash-lite`, `gemini-4-hydrogen`, `gemini-3.8-flash-lite-tts`) for period-grounded **Street Voices**, sociological dispatches, and Thomas Holme tutoring—never exposing keys to the browser and falling back cleanly to deterministic output when offline or when `/?ai=off` is set.
- **OTLP Telemetry & Admin Cost Observatory (`/#admin`)**: Captures OpenTelemetry **OTLP/JSON** (`ExportTraceServiceRequest` with `gen_ai.*` and `philly.sim.*` attributes) traces and per-session playtest activity JSONL in `${TELEMETRY_DIR}` (default `./telemetry`, git-ignored), separates runtime LLM token spend from one-time build-asset generation costs, and supports optional export to any `OTEL_EXPORTER_OTLP_ENDPOINT`.

---

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (append `/?ai=off` to run purely deterministically without Gemini API calls).

### Verification Commands

```bash
npm run typecheck   # TypeScript check (tsc --noEmit)
npm test            # Vitest deterministic simulation & telemetry tests
npm run build       # Production TypeScript + Vite client bundle
npm run build:all   # Client + standalone Node production server bundle
npm run test:e2e    # Playwright end-to-end browser verification
npx vite-node scripts/playtest.ts  # Compare 11 strategies across 4 Eras and 40 seeds
```

### Standalone Production Server

```bash
npm run build:all
PORT=3000 HOST=127.0.0.1 TELEMETRY_DIR=/var/lib/the-public-city/telemetry ADMIN_TOKEN=change-me npm run start:prod
```

Environment variables:
- `GEMINI_API_KEY` — optional Gemini API key for live voices, dispatches, Holme Q&A, and TTS
- `TELEMETRY_DIR` — directory for `traces.otlp.jsonl`, `sessions/*.jsonl`, and `config.json` (default `./telemetry`)
- `ADMIN_TOKEN` — Bearer token guarding `/api/admin/*` and `/#admin` (**required** / fail-closed when `NODE_ENV=production`; unlocked in local dev when unset)
- `ALLOWED_ORIGINS` — optional comma-separated `Origin` allowlist checked on `POST /api/llm/*` and `POST /api/telemetry/event`
- `LLM_DAILY_BUDGET_USD` — optional daily UTC LLM spend cap in USD; cleanly falls back to deterministic simulation output when reached
- `OTEL_EXPORTER_OTLP_ENDPOINT` — optional upstream OpenTelemetry collector URL receiving mirrored OTLP/JSON spans
- `PORT` / `HOST` — listen address for `dist-server/prod.mjs` (default `3000` / `127.0.0.1`)

---

## Project Layout & Docs

- `src/sim/` — Pure deterministic headless Era 1 simulation engine, data, flourishing math, Sources Codex, and Vitest invariants (`types.ts`, `engine.ts`, `era1Data.ts`, `flourishing.ts`, `sources.ts`, `rng.ts`)
- `src/llm/` — Server-side Gemini middleware (`serverMiddleware.ts`) and browser client (`client.ts`)
- `src/telemetry/` — OTLP/JSON builder (`otlp.ts`), Gemini & asset cost ledger (`pricing.ts`), filesystem store (`store.ts`), and browser event reporter (`client.ts`)
- `src/server/` & `server/` — Unified Node HTTP API middleware (`apiMiddleware.ts`) shared with standalone production server (`server/prod.ts`)
- `src/ui/` — Interactive SVG atlas, District inspector, Steward levers, Archival Lightbox, Prologue, Tutorial Guide, Admin Observatory, and Sources Codex
- `tests/e2e/` — Playwright end-to-end tests
- [GLOSSARY.md](./GLOSSARY.md) — Canonical domain vocabulary
- [docs/adr/](./docs/adr/) — Architectural Decision Records (`0001`–`0004`)
- [docs/research/sociological-city-games-and-models.md](./docs/research/sociological-city-games-and-models.md) — Primary-source synthesis of games, social theory, urban economics, flourishing, and Philadelphia history
- [docs/research/llm-model-spikiness-and-routing.md](./docs/research/llm-model-spikiness-and-routing.md) — Development and runtime LLM routing matrix

---

## License & Media Provenance

- **Source code (`src/`, `server/`, `scripts/`, `tests/`)**: Licensed under the **MIT License** — see [LICENSE](./LICENSE).
- **Creative assets & original narrative (`public/assets/`, `public/audio/`, prologue/dialogue prose)**: Licensed under **CC BY-NC-SA 4.0** — see [LICENSE-ASSETS](./LICENSE-ASSETS).
- **Media provenance**:
  - Prologue plates and historical portrait (`public/assets/`) generated with Gemini image models (`Nano Banana` / `gemini-3-pro-image`) for the project.
  - The menu theme “Bells Over the Delaware” combines an original score, synthesized bells and wordless choir, and [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) orchestral samples (CC0). Gameplay themes were composed with ACE Music (`acemusic.ai`).
  - Prerecorded prologue and tutorial voice clips generated with Gemini TTS (`gemini-3.8-flash-lite-tts`).
  - UI & simulation sound effects (`public/audio/sfx/`) generated via ElevenLabs SFX (`scripts/generate-sfx.mjs`).
