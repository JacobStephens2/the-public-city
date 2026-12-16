# philly-sociology-game

A multi-era sociological city-building and civic-governance simulation grounded in Philadelphia's history and geography (~1682 to ~2050).

**Milestone 1** implements **Era 1 (1682–1854)**—spanning from William Penn's Charter and Lenape Shackamaxon to the 1854 Act of Consolidation—across 12 historic Philadelphia **Districts** rendered as an interactive SVG historical atlas.

---

## Core Design

- **Role & Stakes**: Play as Philadelphia's evolving **Steward**, allocating limited Treasury and Political Capital to shape **Human Flourishing** (material security, bodily health, social belonging, dignity/inclusion, and civic voice—tracked both city-wide and at the **Cohort** Equity Floor) while avoiding fiscal insolvency, anomic breakdown, or legitimacy collapse.
- **Unified 4-Layer Sociological Engine** (`src/sim/`):
  1. **Material Base** *(Marx / Harvey / Alonso–Muth–Mills / Forrester)*: Land-rent gradients, housing quality aging, and wage-to-rent pressure.
  2. **Cohesion & Plausibility** *(Durkheim / Berger & Luckmann / Du Bois / Burgess)*: Rapid turnover **Anomie** buffered by local **Civic Institutions** and **Plausibility Structures**.
  3. **Stratification & Institutional Power** *(Weber / Tilly / Memmi / Foucault)*: Non-essentialist status exclusion, **Faction** patronage vs. rational-legal civil service, and institutional inertia resisting abrupt sovereign, disciplinary, or biopolitical shifts.
  4. **Spatial Contact & Sorting** *(Simmel / Axelrod / Schelling)*: Cultural convergence across **Transit Corridors**, crosscutting public spheres, and rent/tipping migration.
- **Systemic Alternate History**: Exogenous **Historical Currents** arrive from outside Philadelphia while five **Inflection Points** (1737 Walking Purchase, 1788 Free African Society, 1793 Yellow Fever, 1844 Nativist Crisis, 1854 Consolidation) branch Philadelphia's trajectory internally.
- **Inspectable Lenses & Primary Bibliography**: Switch between five **Sociological Lenses** over the map and open the in-game **Sources Codex** to trace every mechanic and event to its primary historical or theoretical source.
- **Optional Live Narrative Layer**: When `GEMINI_API_KEY` is present in the server environment, Vite middleware calls `@google/genai` (`gemini-3.5-flash-lite` / `gemini-4-hydrogen`) for period-grounded **Street Voices** and sociological dispatches—never exposing keys to the browser and falling back cleanly to deterministic output when offline or when `/?ai=off` is set.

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
npm test            # Vitest deterministic simulation & invariant tests
npm run build       # Production TypeScript + Vite bundle
npm run test:e2e    # Playwright end-to-end browser verification
```

---

## Project Layout & Docs

- `src/sim/` — Pure deterministic headless Era 1 simulation engine, data, flourishing math, Sources Codex, and Vitest invariants (`types.ts`, `engine.ts`, `era1Data.ts`, `flourishing.ts`, `sources.ts`, `rng.ts`)
- `src/llm/` — Server-side Vite Gemini middleware (`serverMiddleware.ts`) and browser client (`client.ts`)
- `src/ui/` — Interactive SVG atlas, District inspector, Steward levers, Inflection modal, and Sources Codex (`App.tsx`, `PhillyMap.tsx`, `DistrictInspector.tsx`, `StewardControls.tsx`, `InflectionModal.tsx`, `SourcesCodexModal.tsx`)
- `tests/e2e/` — Playwright end-to-end tests
- [GLOSSARY.md](./GLOSSARY.md) — Canonical domain vocabulary
- [docs/adr/](./docs/adr/) — Architectural Decision Records (`0001`–`0003`)
- [docs/research/sociological-city-games-and-models.md](./docs/research/sociological-city-games-and-models.md) — Primary-source synthesis of games, social theory, urban economics, flourishing, and Philadelphia history
- [docs/research/llm-model-spikiness-and-routing.md](./docs/research/llm-model-spikiness-and-routing.md) — Development and runtime LLM routing matrix
