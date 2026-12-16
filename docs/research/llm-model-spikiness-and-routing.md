# LLM & Specialized Model Spikiness and Routing for `philly-city-game`

> **Snapshot date:** December 16, 2026
> **Scope:** Primary-source evaluation of available workstation subscriptions (`agy`, `claude`, `codex`, `grok`, `muse`) and server-side API keys (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GROK_API_KEY`, `GROQ_API_KEY`, `FIREWORKS_API_KEY`, `OPENROUTER_API_KEY`, `RECRAFT_AI_API_KEY`, `IDEOGRAM_API_KEY`, `BLACK_FOREST_LABS_API_KEY`, `ELEVENLABS_API_KEY`) for `philly-city-game` development and Milestone 2 runtime routing.
> **Security invariant:** No secret values are inspected or printed anywhere in this document; per [ADR 0003](../adr/0003-deterministic-core-with-bounded-llm-narrative-layer.md), all runtime API keys remain strictly server-side in `process.env`.

---

## Executive Summary: Where Current Frontier Models Are "Spiky"

Frontier models in late 2026 are tightly clustered on headline aggregate indices, so routing by **capability spikes**, **latency**, **context-retention curves**, and **unit cost** matters more than picking a single flagship:

| Provider / Subscription | Local CLI & Verified Models | Distinct Capability Spikes (Primary Sources) | API Pricing (USD / 1M tokens) |
| :--- | :--- | :--- | :--- |
| **Google (`agy` / Gemini API)** | `agy 1.5.31` (`gemini-4-carbon`, `gemini-4-neon`, `gemini-4-hydrogen`, `gemini-pro-orchestrator-*`, plus `claude-opus-5-5` / `claude-sonnet-5-5`); API adds `gemini-4-argon`, `gemini-3.5-flash-lite`, `gemini-decision-1`, `gemini-nano-banana-2.1` | **Carbon:** deep build-and-verify loops, UI/3D code, security patching (CWE-bench ~71%). **Neon:** balanced frontier speed + GPQA Diamond (~96.3%) & LiveBench (~87.4%). **Hydrogen:** >5x fewer fabricated claims vs 3.8 Flash; parallel tool batching. **Flash-Lite:** sub-second JSON. **Decision 1:** 0-output-token calibrated rubric scoring. | Carbon/Argon: `$4.00 / $20.00` (from Dec 1, 2026)<br>Neon: `$3.00 / $15.00`<br>Hydrogen: `$1.50 / $7.50` (Free tier avail.)<br>Flash-Lite: `$0.30 / $2.50` (Free tier avail.)<br>Decision 1: `$0.10 / $0` |
| **Anthropic (`claude` / API)** | `claude 2.1.348` (`claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`) | **Opus 5.5:** SWE-bench Pro **89.9%**, Multilingual **93.9%**, Multimodal **61.4%**, plus top-tier literary cadence, subtext, and humanities synthesis. **Sonnet 5.5:** Terminal-Bench 4.0 **70.6%** (30%+ faster than Sonnet 5). **Haiku 5.5:** tunable adaptive thinking at `$0.10/$0.50` (≤100K). Native `output_config.format` JSON Schema + `strict: true` tools. | Opus 5.5: `$4.00 / $20.00` (`$0.20` cache)<br>Sonnet 5.5: `$2.00 / $10.00` (`$0.10` cache)<br>Haiku 5.5 (≤100K): `$0.10 / $0.50` (`$0.01` cache) |
| **OpenAI (`codex` / API)** | `codex-cli 0.177.4` (`gpt-5.6-sol`, `gpt-5.6-terra`, `gpt-5.6-luna`, Codex series) | **GPT-5.6 Sol:** Terminal-Bench 2.1 **~88.8%** (**>91.9%** Ultra), BrowseComp **~92.2%**, spatial/UI/SVG layout alignment, strict `json_schema` `response_format`. **Terra/Luna:** stepped throughput & cost tiers sharing 1.05M context. | Sol: `~$5.00 / $30.00` (`$0.50` cache)<br>Terra: `~$2.50 / $15.00`<br>Luna: `~$1.00 / $6.00` (with efficiency cuts) |
| **xAI (`grok` / API)** | `grok 1.0.92` (`grok-4.7`, `grok-4.6`, `grok-4.1-fast`) | **Grok 4.6/4.7:** **95.6%** SWE-bench Verified (`grok-4.6`), 500K context, `$2/$6` (<200K) undercuts competing reasoning flagships for adversarial/second-opinion audits; `grok-4.1-fast` for low-latency non-thinking calls. Native Pydantic/`response_format` schemas. | Grok 4.6/4.7 (<200K): `$2.00 / $6.00` (`$0.50` cache; 2x >200K; Batch -20%) |
| **Meta (`muse`)** | `Muse Code 1.4.24` (`muse-spark-1.3`, `--contributor-mode on/off`) | **Long-context & whole-repo QnA spike:** MRCR **98.5%** (256K–512K) & **98.1%** (512K–1M, vs Sol 73.8%), **DeepSWE v1.1 75.4** (ahead of Opus 5 74.0 & Sol 73.0), **Terminal-Bench 2.1 88.8**, **SWEAtlas CodeBase QnA 59.4**. Note: Contributor tier trains on prompts; keep `--contributor-mode off` for proprietary/sensitive work. | Standard: `~$1.25 / $4.25` (`$0.15` cache)<br>Contributor: `~$0.10 / $0.20` (training opt-in, tighter RPM) |

---

## 1. Development-Time Routing Matrix (`philly-city-game`)

### (a) Deep Systems Architecture & Sociological Domain Modeling
*Task profile: Designing deterministic District/Cohort state transitions, Inflection Point branching graphs, Plausibility Structure equations, and multi-era data schemas ([GLOSSARY.md](../../GLOSSARY.md), [ADR 0001](../adr/0001-district-scale-sociology-first-simulation.md)).*

- **Primary:** **`claude` (`claude-opus-5-5`, high effort)** or **`agy` (`claude-opus-5-5-high` / `gemini-4-carbon-high`)**
  - *Why:* Anthropic's Opus 5.5 combines an 89.9% SWE-bench Pro score with standout qualitative humanities reasoning and conceptual precision—critical when translating Durkheim, Berger, Weber, Marx, and Foucault into clean TypeScript interfaces without flattening sociological nuance.
  - *When to switch to `gemini-4-carbon`:* When you need long-horizon build-and-verify loops across the whole repo + dense PDF/research synthesis in a single 1M unified context window, or want Google's deeper verification pass over concurrency/invariant edge cases.
- **Secondary / Codebase-Wide Context Check:** **`muse` (`muse-spark-1.3`, `--contributor-mode off`, high/max effort)**
  - *Why:* Muse Spark 1.3 leads on SWEAtlas CodeBase QnA (59.4) and holds **98.1% MRCR retrieval at 512K–1M tokens**, making it unusually strong at ingesting the entire `docs/research/`, `src/sim/`, and `GLOSSARY.md` corpus simultaneously without losing cross-file constraints.

### (b) Deterministic TypeScript Simulation & Vitest TDD Coding
*Task profile: Implementing pure deterministic functions in `src/sim/`, writing strict Vitest suites (`npm run test`, `npm run typecheck`), and running rapid red-green-refactor loops.*

- **Primary:** **`claude` (`claude-sonnet-5-5`)** or **`agy` (`gemini-4-hydrogen` / `gemini-4-neon`)**
  - *Why:* `claude-sonnet-5-5` tops **Terminal-Bench 4.0 at 70.6%** (30%+ faster than Sonnet 5) and scores **81.3% SWE-bench Pro**, making it the sharpest daily TDD workhorse. On `agy`, **`gemini-4-hydrogen`** (`high`/`xhigh`) batches parallel read/search calls, cuts fabricated claims by **>5x** vs `gemini-3.8-flash` (flagging missing context instead of guessing), and keeps turn latency low; escalate to **`gemini-4-neon`** for multi-file refactors.
- **Alternative (Parallel Patch / Terminal Execution):** **`codex` (`gpt-5.6-sol` / Codex)** or **`muse` (`muse-spark-1.3`)**
  - *Why:* `gpt-5.6-sol` and `muse-spark-1.3` tie at **88.8% on Terminal-Bench 2.1**, and `muse-spark-1.3` scores **75.4 on DeepSWE v1.1**—well-suited for self-contained multi-file implementation sprints against an existing Vitest suite.

### (c) SVG Historical Cartography & UI Visual Taste/Polish
*Task profile: Authoring SVG polygons and topological corridors for Philadelphia Districts (`svgPath` in `src/sim/era1Data.ts`), Sociological Lens overlays, typography, and Playwright visual verification ([ADR 0002](../adr/0002-headless-typescript-and-svg-cartography.md)).*

- **Primary:** **`codex` (`gpt-5.6-sol`)** + **`agy` (`gemini-4-carbon`)**
  - *Why:* Independent and vendor evaluations note **GPT-5.6 Sol** (and **Muse Spark 1.3**) for layout-token alignment and nested SVG coordinate math, while **Gemini 4 Carbon** explicitly targets frontend UI design and visual verification loops. **Claude Opus 5.5** adds strong visual-code issue comprehension (**61.4% SWE-bench Multimodal**) when iterating against Playwright screenshots.
- **Recommended 2-Step Pair:** Draft District SVG geometry and Tailwind/CSS visual polish with `codex` (`gpt-5.6-sol`) or `agy` (`gemini-4-carbon`), then critique layout/readability screenshots with `claude-opus-5-5` or `gemini-4-neon`.

### (d) Primary-Source Historical & Sociological Research
*Task profile: Verifying Philadelphia archival records (1682–2050), demographic/institutional history, and primary sociological texts for `Sources Codex` and Inflection Points.*

- **Primary:** **`agy` (`gemini-4-neon` / `gemini-4-carbon` with Google Search grounding)** + **`claude` (`claude-opus-5-5`)**
  - *Why:* Gemini 4 models pair built-in **Google Search grounding** and **URL Context** with >5x lower hallucination rates (Hydrogen/Neon/Carbon) and strong GPQA/LiveBench synthesis—ideal for locating and grounding primary historical citations. Pass synthesized primary excerpts to **Claude Opus 5.5** when framing delicate sociological interpretations (e.g., Lenape dispossession, Free African Society mutual aid, 1844 Nativist Riots) to avoid anachronism or flattening.

### (e) Adversarial Code Review & Simulation Balance Auditing
*Task profile: Hunting hidden nondeterminism (`Math.random`, `Date.now`), equilibrium exploits in Human Flourishing formulas, silent UI/LLM fallbacks, and spec drift.*

- **Primary (Cross-Family Reviewer):** **`grok` (`grok-4.7` / `grok-4.6` at `high`/`xhigh`)** or **`codex` (`gpt-5.6-sol`)** against code written by Claude/Gemini.
  - *Why:* Avoiding single-model blind spots is the highest-leverage review rule. `grok-4.6` posts **95.6% SWE-bench Verified** and `grok-4.7` sits at the top tier of reasoning effort (`xhigh`) with independent training priors at `$2/$6` (<200K). Pairing a `claude`/`gemini` author with a `grok-4.7` or `gpt-5.6-sol` reviewer catches implicit assumptions and formula edge cases reliably.
- **Long-Horizon Full-Repo Audit:** **`muse` (`muse-spark-1.3`, max reasoning)** or **`gemini-4-carbon`** when auditing invariants across the full codebase + ADRs + tests in one pass.

---

## 2. In-Game Runtime Routing Matrix

Current state in [src/llm/serverMiddleware.ts](../../src/llm/serverMiddleware.ts): Vite middleware hits `@google/genai` (`^3.10.0`) via `ai.interactions.create` with `store: false`, strict JSON Schema `response_format`, and deterministic fallbacks (`VOICE_MODEL = 'gemini-3.5-flash-lite'` with 8s timeout; `DISPATCH_MODEL = 'gemini-4-hydrogen'` with 10s timeout).

### (a) Ultra-Low-Latency Cohort Street Voices
*Requirements: Sub-second response (<1s target), strict JSON `{ voices: [{ cohortId, quote }] }`, zero stereotyping, high lexical variety across turns.*

| Option | Model / Provider | Latency & Throughput | Cost / 1M Tokens (In / Out) | Schema & Quality Assessment |
| :--- | :--- | :--- | :--- | :--- |
| **1. Direct Gemini Default (Current)** | `gemini-3.5-flash-lite` (`GEMINI_API_KEY`, `thinking_level: "minimal"`) | Fastest Gemini tier; built for sub-second JSON extraction | `$0.30 / $2.50` (Free tier available) | Native `interactions.create` JSON schema, already wired, zero new SDK dependency. Slight prose blandness at `minimal` thinking if system prompt lacks concrete dialect/material anchors. |
| **2. Ultra-Fast LPU / Open-Weight** | `openai/gpt-oss-120b` or `qwen/qwen3.8-27b` on **Groq** (`GROQ_API_KEY`) or **Fireworks** (`FIREWORKS_API_KEY`) | Groq LPU: **~500 tok/s** (`gpt-oss-120b`), **~450 tok/s** (`qwen3.8-27b`), **~1,000 tok/s** (`gpt-oss-20b`); Fireworks FireAttention: minimal TTFT, bare-metal grammar decoding | Groq `gpt-oss-120b`: `~$0.15–$0.33 / $0.60–$0.71`; `qwen3.8-27b`: `$0.80 / $4.00` | Fastest raw wall-clock generation for 2-quote JSON (~150 tokens in <350 ms). Fireworks offers tighter native grammar-constrained JSON than generic OpenRouter backends; Groq gives unbeatable burst speed. |
| **3. Anthropic Fast Tier** | `claude-haiku-5-5` (`ANTHROPIC_API_KEY`) | Fastest Claude 5.5 tier; tunable low thinking | `$0.10 / $0.50` (≤100K prompt) | **Best prose-per-dollar** when Street Voices risk sounding formulaic: Haiku 5.5 at `$0.10/$0.50` beats Flash-Lite on price *and* brings Anthropic's stronger voice/character phrasing with native `output_config.format` JSON Schema. |

**Recommendation:** Keep **`gemini-3.5-flash-lite`** as the zero-config Gemini baseline, and support **`claude-haiku-5-5`** (best literary voice per dollar) or **Groq `openai/gpt-oss-120b` / Fireworks** (sub-400 ms LPU/bare-metal speed) as drop-in runtime adapter options.

### (b) Nuanced Sociological Dispatches
*Requirements: Sharp 2-sentence turn commentary interpreting `meanFlourishing`, `equityFloor`, `solidarityIndex`, `bureaucraticRationality`, and `activeCurrents` via Berger, Durkheim, Weber, Marx, Foucault, or Simmel without jargon overload.*

| Option | Model / Provider | Latency Profile | Cost / 1M Tokens (In / Out) | Quality Assessment |
| :--- | :--- | :--- | :--- | :--- |
| **1. Anthropic Mid-Tier (Best Sociological Prose)** | `claude-sonnet-5-5` (`ANTHROPIC_API_KEY`, low/medium effort) | Fast (30%+ faster than Sonnet 5) | `$2.00 / $10.00` (`$0.10` cache) | **Best-in-class humanities voice and restraint:** avoids textbook jargon dumps and hits subtle institutional irony cleanly while guaranteeing `{ note: string }` via `output_config.format`. |
| **2. Direct Gemini Default (Current)** | `gemini-4-hydrogen` (`GEMINI_API_KEY`, `thinking_level: "low"` or `"medium"`) | Fast | `$1.50 / $7.50` (Free tier available) | Already configured in `serverMiddleware.ts`. Lower hallucination rate (>5x fewer fabricated claims vs 3.8 Flash) keeps dispatches faithful to telemetry. **Tip:** explicitly set `thinking_level: "low"` (default is `high`) so 2-sentence dispatches stay snappy under the 10s timeout. |
| **3. xAI Cost-Efficient Reasoning** | `grok-4.7` (`GROK_API_KEY`, `low` effort) or `grok-4.1-fast` | Fast at `low` / non-reasoning | `$2.00 / $6.00` (<200K) | Punchy, unsentimental prose; good alternative if `ANTHROPIC_API_KEY` or `GEMINI_API_KEY` quota is constrained. |

### (c) Bounded Qualitative Reasoning for Inflection Points & Open-Ended Steward Proclamations
*Requirements (Milestone 2+): Interpreting a player's open-ended Steward proclamation or Inflection Point stance into **schema-clamped, bounded numeric deltas** + narrative consequences without breaking simulation balance or determinism (once logged in chronicle/seed).*

| Role | Recommended Model | Why It Fits |
| :--- | :--- | :--- |
| **Primary Structured Judge (Nuance + Schema)** | **`claude-sonnet-5-5`** (`strict: true` tool / `output_config.format`) or **`gpt-5.6-terra` / `gpt-5.6-sol`** (`response_format: json_schema`) or **`gemini-4-neon` (`medium`)** | All three enforce strict JSON Schema decoding and reason reliably over competing Cohort standpoints, Historical Currents, and institutional constraints before emitting clamped integer deltas (e.g., `anomieDelta: [-8..8]`, `legitimacyDelta`). `claude-sonnet-5-5` (`$2/$10`) offers the best balance of sociological fairness and cost. |
| **Ultra-Cheap Rubric Classifier / Pre-Router** | **`gemini-decision-1`** (`GEMINI_API_KEY`) | Emits **0 output tokens** (`$0.10` / 1M input tokens) and returns **calibrated probabilities** for yes/no, categorical choice, and rubric scoring (up to 1,000 questions/request). Ideal for classifying an open-ended Steward proclamation into existing Faction/Policy axes (e.g., coercive vs mutual-aid, rent-protecting vs speculative) in milliseconds before either deterministic resolution or a heavier narrative pass. |
| **Unified Multi-Provider Fallback** | **OpenRouter (`OPENROUTER_API_KEY`)** | Useful strictly as an optional failover adapter (e.g., `:nitro` routing or cross-provider fallback), though direct provider SDKs are preferred in production to avoid OpenRouter's 25–150 ms gateway hop, 5.5%–8% credit fee, and provider-dependent grammar decoding. |

### (d) Period-Authentic Woodcut, Copperplate Engraving & Historical Broadside Art (Optional Asset Pipeline)
*Note: Per [ADR 0002](../adr/0002-headless-typescript-and-svg-cartography.md), the live tactical map stays crisp interactive SVG. These models are best used for **build-time asset generation** (or cached Inflection Point broadsides/woodcut vignettes), not per-turn blocking calls.*

| Provider (`ENV_VAR`) | Model & Pricing | Aesthetic & Technical Spikes | Best Use in `philly-city-game` |
| :--- | :--- | :--- | :--- |
| **Recraft (`RECRAFT_AI_API_KEY`)** | **Recraft V4 / V4.1** (`$0.035–$0.04` raster, `$0.08` SVG; V4.1 Flash V2 `$0.007` raster; Pro `$0.21–$0.30`) | **Native clean SVG vector output**, built-in woodcut/engraving/linocut style presets, and reference-image style locking across a whole Era pack. | **#1 choice for scalable UI emblems, Civic Institution icons, District seals, and vector woodcut vignettes** that match our SVG cartography cleanly. |
| **Ideogram (`IDEOGRAM_API_KEY`)** | **Ideogram 4.5 / 4.6** (`$0.03–$0.10`/img); **Ideogram Vector 1.0** (`$0.10–$0.32`/SVG) | **Unmatched in-image typography** (accurate spelling, 18th/19th-century broadside headlines, banners, mastheads, placards). | **#1 choice for historical broadsides, pamphlets, and Philadelphia newspaper masthead plates** where legible period lettering is central. |
| **Black Forest Labs (`BLACK_FOREST_LABS_API_KEY`)** | **FLUX** (`FLUX.2` / `FLUX 3`: Fast/Klein `$0.008–$0.015`, Standard/Pro/Flex `~$0.04–$0.05`/MP, Ultra `$0.17+`) | **Richest raster tactile texture**—copperplate cross-hatching, aged rag paper, ink bleed, atmospheric lighting; `[flex]` tunes typography. Raster only (needs tracing for SVG). | **#1 choice for richly textured raster Inflection Point plates / copperplate illustrations** pre-baked into `public/assets/`. |
| **Google Gemini (`GEMINI_API_KEY`)** | **Nano Banana 2.1** (`gemini-nano-banana-2.1`, `$0.0336`/1K, `$0.0504`/2K; Batch 50% off) & **Nano Banana Pro** (`gemini-3-pro-image`, `$0.134`/1K–2K) | **Conversational multi-turn editing**, multi-reference character/architectural consistency, **Google Search grounding** for real Philadelphia landmarks (Independence Hall, Elfreth's Alley, Eastern State Penitentiary), and Pro Thinking-guided composition. | **#1 choice for grounded Philadelphia landmark illustrations & iterative visual edits** using the already-installed `@google/genai` SDK. |

*Brief note on `ELEVENLABS_API_KEY`:* If Milestone 3+ adds optional spoken Street Criers or archival audio dispatches, **ElevenLabs Flash v2.5** delivers ~75 ms TTFA (`$0.04–$0.05`/1K chars) and **v3/v4** delivers richer expressive narration (`$0.08–$0.10`/1K chars), competing directly with `gemini-3.8-flash-lite-tts` / `gemini-3.8-flash-tts`.

---

## 3. Concrete Recommended Routing Table for Milestone 2

### 3A. Development Workflow Routing (Subscriptions)

| Milestone 2 Workstream | Primary CLI & Model | Effort / Mode | Secondary / Cross-Check |
| :--- | :--- | :--- | :--- |
| **Era 2 / Simulation Architecture & Schema Design** | `claude` (`claude-opus-5-5`) or `agy` (`gemini-4-carbon`) | `high` | `muse` (`muse-spark-1.3`, `--contributor-mode off`) for 1M whole-repo consistency check |
| **Engine TypeScript + Vitest TDD (`src/sim/`)** | `claude` (`claude-sonnet-5-5`) or `agy` (`gemini-4-hydrogen`) | `high` (`medium` for fast loops) | `codex` (`gpt-5.6-sol`) for parallel implementation |
| **District SVG Cartography & CSS/UI Polish** | `codex` (`gpt-5.6-sol`) or `agy` (`gemini-4-carbon`) | `medium`/`high` | `claude` (`claude-opus-5-5`) visual review of Playwright screenshots |
| **Philadelphia Era 2 Primary-Source Research** | `agy` (`gemini-4-neon` w/ Search grounding) | `high` | `claude` (`claude-opus-5-5`) sociological framing audit |
| **Adversarial Review & Balance Audit** | `grok` (`grok-4.7`) | `high`/`xhigh` | `codex` (`gpt-5.6-sol`) |

### 3B. `src/llm/serverMiddleware.ts` Multi-Provider Adapter Architecture

Keep [src/llm/client.ts](../../src/llm/client.ts) and the `/api/llm/*` HTTP contract unchanged (strict JSON schema, `?ai=off`, deterministic fallback on timeout/error, zero client-bundle secrets). Refactor `src/llm/serverMiddleware.ts` behind a small `LlmAdapter` interface (`generateJson<T>(task, prompt, schema, timeoutMs)`), selectable via `PHILLY_LLM_PROFILE` (defaulting cleanly to whatever keys exist in `process.env`):

| Runtime Endpoint / Feature | Profile A: **Zero-Config Gemini** (`GEMINI_API_KEY` only — current default) | Profile B: **Best-of-Breed Spiky Multi-Provider** (recommended when multiple keys are present) | Profile C: **Ultra-Low-Latency / Budget Burst** |
| :--- | :--- | :--- | :--- |
| **`POST /api/llm/voices`** (Street Voices, 8s timeout) | `gemini-3.5-flash-lite` (`thinking_level: "minimal"`) | `claude-haiku-5-5` (`ANTHROPIC_API_KEY`, `$0.10/$0.50` ≤100K — top prose/dollar + `output_config.format`) | **Groq** `openai/gpt-oss-120b` (`GROQ_API_KEY`, ~500 tok/s) or **Fireworks** `qwen3.8-27b` (`FIREWORKS_API_KEY`) |
| **`POST /api/llm/dispatch`** (Sociological Dispatches, 10s timeout) | `gemini-4-hydrogen` (`thinking_level: "low"` — lower from default `high` for speed) | `claude-sonnet-5-5` (`ANTHROPIC_API_KEY`, `$2/$10` — sharpest classical sociology prose) | `grok-4.7` (`GROK_API_KEY`, `low` effort, `$2/$6`) |
| **`POST /api/llm/proclamation`** *(Milestone 2 bounded Inflection / Steward action)* | `gemini-decision-1` (rubric pre-score, `$0.10/1M`, 0 out tokens) → `gemini-4-neon` (`medium`) | `claude-sonnet-5-5` (`strict: true` schema) or `gpt-5.6-terra` (`OPENAI_API_KEY`) | `gemini-3.5-flash-lite` (`medium`) or **OpenRouter** (`OPENROUTER_API_KEY`) fallback |
| **Build-Time Art Script** *(optional `scripts/gen-broadsides.ts`)* | `gemini-nano-banana-2.1` (landmarks) / `gemini-3-pro-image` | **Recraft V4** (`RECRAFT_AI_API_KEY`, SVG woodcuts/seals) + **Ideogram 4.6** (`IDEOGRAM_API_KEY`, broadside type) + **FLUX.2** (`BLACK_FOREST_LABS_API_KEY`, raster plates) | Recraft V4.1 Flash V2 (`$0.007`/img) or Nano Banana 2.1 Batch (`$0.0168`/1K) |

---

## Primary Sources Cited

- **Google Gemini API Docs & Model Cards (via live MCP docs, Dec 2026):** `choosing-a-model.md`, `pricing.md`, `models/gemini-4-carbon.md`, `models/gemini-4-neon.md`, `models/gemini-4-argon.md`, `models/gemini-4-hydrogen.md`, `models/gemini-3.5-flash-lite.md`, `models/gemini-decision-1.md`, `image-generation.md`, `whats-new-gemini-4-{carbon,neon,hydrogen}.md`; `agy models` CLI (`1.5.31`).
- **Anthropic:** Official Claude 5.5 release docs & System Cards (`anthropic.com`, `claude.com` Structured Outputs / `output_config.format` & `strict: true` tool use, SWE-bench Pro / Multilingual / Multimodal, Terminal-Bench 4.0/4.1); `claude` CLI (`2.1.348`).
- **OpenAI:** Official `openai.com` GPT-5.6 (`Sol`, `Terra`, `Luna`) documentation, system cards, pricing, and OpenAI Structured Outputs (`response_format` `json_schema`) & SWE-bench Pro transition notes; `codex-cli` (`0.177.4`).
- **xAI:** Official `docs.x.ai` / `grok.com` Grok 4.6 / 4.7 model specifications, pricing tiers, Batch API, and `response_format` structured output docs; `grok` CLI (`1.0.92`).
- **Meta Superintelligence Labs:** Official `meta.ai` / `meta.com` Muse Spark 1.3 benchmarks (DeepSWE v1.1, MRCR, Terminal-Bench 2.1, SWEAtlas CodeBase QnA, JobBench) and `Muse Code` CLI (`1.4.24`, `muse model-profile show muse-spark-1.3`).
- **Inference, Art & Voice APIs:** Official documentation & pricing pages for `groq.com`, `fireworks.ai`, `openrouter.ai`, `recraft.ai`, `ideogram.ai`, `bfl.ai`, and `elevenlabs.io`.
