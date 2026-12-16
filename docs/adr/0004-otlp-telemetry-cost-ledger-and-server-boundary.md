# OTLP Telemetry, Cost Ledger, and Server Boundary

Every LLM request and gameplay telemetry event is recorded as OpenTelemetry-compatible **OTLP/JSON** (`ExportTraceServiceRequest`) spans alongside per-session JSONL activity logs on the server, separated into a framework-agnostic Node `http` middleware shared across Vite dev/preview and a standalone production entry point (`server/prod.ts`) for deployment to `stephens.page`.

## Considered Options

- **Browser-only IndexedDB logging**: Requires zero backend storage, but misses exact server-side token usage metadata, cannot persist across devices for centralized playtesting analysis, and cannot forward OTLP spans directly to collectors.
- **Native OpenTelemetry SDK + SQLite**: Rich queryability, but pulls heavy native/exporter dependency trees and build toolchain friction for a single-node server deployment.
- **Zero-dependency OTLP/JSON + JSONL flat-file store behind a shared Node HTTP middleware (chosen)**: Emits standard `ExportTraceServiceRequest` records (`gen_ai.*` semantic conventions + `philly.sim.*` game attributes) to `${TELEMETRY_DIR}/traces.otlp.jsonl` and chronological session logs to `${TELEMETRY_DIR}/sessions/<sessionId>.jsonl`, supports optional forwarding to `OTEL_EXPORTER_OTLP_ENDPOINT`, and isolates server filesystem I/O from the pure simulation core (`src/sim/`).

## Consequences

- Runtime LLM token spend (computed from live Gemini usage metadata and an editable model rate table) and one-time build asset generation spend remain in separate ledgers exposed at `#admin` and `/api/admin/*`.
- Local development requires no credentials (`ADMIN_TOKEN` unset), while setting `ADMIN_TOKEN` and `TELEMETRY_DIR` in production protects `/api/admin/*` and stores durable traces on disk.
- Prompt/completion capture defaults to `true` inside local git-ignored `telemetry/` and can be toggled off at runtime without modifying game code.
