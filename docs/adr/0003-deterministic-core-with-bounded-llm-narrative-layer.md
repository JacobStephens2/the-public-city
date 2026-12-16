# Deterministic Simulation Core with Bounded Server-Side LLM Narrative Layer

All simulation math, Cohort transitions, Inflection Point state, and Human Flourishing calculations execute 100% deterministically inside the TypeScript engine, while an optional server-side LLM adapter (`src/llm/`, invoked via Vite middleware using `@google/genai` so API keys never enter client bundles) generates dynamic Street Voices and sociological turn dispatches with instant deterministic fallback.

## Considered Options

- **Pure scripted templates only**: Reliable and fast, but repetitive across long multi-era runs and less responsive to emergent combinations of District events.
- **Client-side or simulation-mutating LLM calls**: Rejected because exposing API keys to the browser is unsafe and letting non-deterministic calls mutate core numerical state breaks Vitest determinism and reproducibility.
- **Deterministic core + optional server-side LLM narrative/qualitative layer (chosen)**: Preserves offline playability and test determinism while opening rich on-the-fly Street Voices, sociological interpretation, and future schema-clamped qualitative reasoning.

## Consequences

- Every LLM-backed feature must declare a strict JSON schema or bounded contract and degrade gracefully to deterministic simulation output when offline or `?ai=off` is set.
- LLM API keys remain strictly in `process.env` on the Node middleware side.
