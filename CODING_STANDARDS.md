# Coding Standards

Design **deep modules** throughout this codebase, following [`.agents/skills/codebase-design/SKILL.md`](./.agents/skills/codebase-design/SKILL.md).

## 1. Deep Modules & Shared Vocabulary

Use the exact vocabulary from `codebase-design` when designing or reviewing code:

- **Module**: Any cohesive unit with an **Interface** and an **Implementation** (function, file, package, or slice).
- **Interface**: Everything a caller must know to use a **Module**—types, invariants, ordering constraints, error modes, and performance expectations.
- **Depth**: Leverage at the **Interface**—a large amount of behavior behind a small, stable surface. Avoid shallow pass-through wrappers (apply the *deletion test*: if deleting a module makes complexity disappear, it wasn't earning its keep).
- **Seam & Adapter**: Place a **Seam** only where behavior actually varies (*"one adapter means a hypothetical seam; two adapters means a real one"*). An **Adapter** satisfies an **Interface** at a **Seam**.
- **Testability rules**:
  1. **Accept dependencies, don't create them** inside business logic.
  2. **Return results, don't mutate caller state** (`advanceTurn`, `applyStewardAction`, and `resolveInflectionChoice` return new immutable `GameState` values).
  3. **Test across the public Interface**: Tests and callers cross the same **Seam**—do not poke past a module's interface into private helpers.

## 2. Architectural Seams ([`docs/adr/`](./docs/adr/))

- **Deterministic Headless Simulation (`src/sim/`)**:
  - Pure TypeScript only: **zero** React, DOM, `fetch`, `Math.random()`, or `Date.now()` calls. All randomness advances explicit `rngState` via `nextRandom()`.
  - Keep `createInitialState`, `applyStewardAction`, `resolveInflectionChoice`, and `advanceTurn` as the narrow, deep **Interface** of the simulation engine.
- **Bounded LLM Narrative Seam (`src/llm/`)**:
  - Two real **Adapters** sit across this **Seam**: live server-side Gemini (`serverMiddleware.ts`) and deterministic simulation fallback (`client.ts` / `engine.ts`).
  - API keys (`GEMINI_API_KEY`, etc.) remain strictly server-side in `process.env`—never exposed to browser bundles.
  - Every LLM endpoint enforces a timeout, strict JSON schema or bounded contract, and graceful `{ fallback: true }` degradation so gameplay never breaks offline or under `?ai=off`.
- **Atlas UI (`src/ui/`)**:
  - Interactive SVG cartography + React + Tailwind v4 + native `<dialog>` modals following **Modern Web Guidance** (top-layer focus/Esc handling, `overscroll-behavior: contain`, pointer-bounds light-dismiss fallback, non-blocking guided tours).

## 3. Domain Language & Primary-Source Discipline

- Use exact canonical terms from [`GLOSSARY.md`](./GLOSSARY.md) (`Steward`, `District`, `Cohort`, `Civic Institution`, `Faction`, `Transit Corridor`, `Anomie`, `Plausibility Structure`, `Historical Current`, `Inflection Point`, `Sociological Lens`, `Street Voice`, `Sources Codex`, `Human Flourishing`) across types, UI copy, tests, and issues. Avoid `_Avoid_` synonyms.
- Never hard-code essentialist traits onto racial, ethnic, or religious **Cohorts**; behaviors must emerge from material conditions, institutions, cultural value vectors, and status exclusion.
- Ground every sociological mechanic, Historical Current, and Inflection Point in [`src/sim/sources.ts`](./src/sim/sources.ts) with verified primary citations.

## 4. Verification Bar

Before committing any change, run and verify cleanly:

```bash
npm run typecheck   # tsc --noEmit
npm test            # Vitest determinism & sociological invariants
npm run build       # Production TypeScript + Vite bundle
npm run test:e2e    # Playwright end-to-end flow (inspect screenshots on UI changes)
```
