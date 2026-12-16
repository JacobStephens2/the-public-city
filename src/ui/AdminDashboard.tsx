import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SpanSummary } from '../telemetry/otlp';
import { DEFAULT_MODEL_PRICING, type ModelRate } from '../telemetry/pricing';
import type { AdminSnapshot, StoredGameActivityEvent } from '../telemetry/store';

interface AdminOverviewResponse extends AdminSnapshot {
  authRequired?: boolean;
}

interface AdminDashboardProps {
  onBack: () => void;
}

type AdminTab = 'costs' | 'traces' | 'sessions';

const ADMIN_TOKEN_KEY = 'public-city-admin-token';

function formatUsd(n: number): string {
  if (n === 0) return '$0.0000';
  if (n < 0.01) return `$${n.toFixed(6)}`;
  return `$${n.toFixed(4)}`;
}

function formatTime(ms: number): string {
  if (!ms) return '—';
  return new Date(ms).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatDateTime(ms: number): string {
  if (!ms) return '—';
  return new Date(ms).toLocaleString();
}

export function AdminDashboard({ onBack }: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('costs');
  const [token, setToken] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.sessionStorage.getItem(ADMIN_TOKEN_KEY) ?? '';
  });
  const [tokenInput, setTokenInput] = useState('');
  const [authNeeded, setAuthNeeded] = useState(false);

  const [snapshot, setSnapshot] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Traces filter state
  const [spanFilter, setSpanFilter] = useState<'all' | 'llm' | 'sim'>('all');
  const [spanSearch, setSpanSearch] = useState('');
  const [selectedSpan, setSelectedSpan] = useState<SpanSummary | null>(null);

  // Sessions explorer state
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [sessionEvents, setSessionEvents] = useState<StoredGameActivityEvent[]>([]);
  const [loadingSession, setLoadingSession] = useState(false);

  // Editable pricing draft
  const [rateDrafts, setRateDrafts] = useState<Record<string, ModelRate>>({});
  const [confirmClear, setConfirmClear] = useState(false);

  const authHeaders = useCallback((): Record<string, string> => {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [token]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: authHeaders(),
      });
      if (res.status === 401) {
        setAuthNeeded(true);
        setLoading(false);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as AdminOverviewResponse;
      setAuthNeeded(false);
      setSnapshot(data);
      setRateDrafts(data.effectivePricing);
      if (data.sessions.length > 0) {
        setSelectedSessionId((prev) => prev ?? data.sessions[0].sessionId);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load telemetry overview');
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!selectedSessionId || authNeeded) {
      setSessionEvents([]);
      return;
    }
    let cancelled = false;
    setLoadingSession(true);
    void fetch(`/api/admin/sessions/${encodeURIComponent(selectedSessionId)}`, {
      headers: authHeaders(),
    })
      .then((res) => (res.ok ? res.json() : { events: [] }))
      .then((data: { events?: StoredGameActivityEvent[] }) => {
        if (!cancelled) {
          setSessionEvents(Array.isArray(data.events) ? data.events : []);
        }
      })
      .catch(() => {
        if (!cancelled) setSessionEvents([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSessionId, authNeeded, authHeaders]);

  const handleToggleCapturePrompts = async () => {
    if (!snapshot) return;
    const nextVal = !snapshot.config.capturePrompts;
    const res = await fetch('/api/admin/config', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify({ capturePrompts: nextVal }),
    });
    if (res.ok) {
      setNotice(
        nextVal
          ? 'Prompt & completion capture enabled inside telemetry logs.'
          : 'Prompt capture redacted (metadata, tokens, and costs only).',
      );
      await loadOverview();
    }
  };

  const handleSaveRates = async () => {
    const res = await fetch('/api/admin/config', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify({ pricingOverrides: rateDrafts }),
    });
    if (res.ok) {
      setNotice('Saved updated USD/1M model rate table.');
      await loadOverview();
    }
  };

  const handleResetDefaultRates = async () => {
    const res = await fetch('/api/admin/config', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify({ pricingOverrides: {} }),
    });
    if (res.ok) {
      setNotice('Restored default model rate table.');
      await loadOverview();
    }
  };

  const handleClearTelemetry = async () => {
    const res = await fetch('/api/admin/clear', {
      method: 'POST',
      headers: authHeaders(),
    });
    if (res.ok) {
      setConfirmClear(false);
      setSelectedSpan(null);
      setSelectedSessionId(null);
      setSessionEvents([]);
      setNotice('Cleared traces and session activity logs.');
      await loadOverview();
    }
  };

  const exportUrl = (path: string) =>
    token ? `${path}?token=${encodeURIComponent(token)}` : path;

  const filteredSpans = useMemo(() => {
    if (!snapshot) return [];
    const q = spanSearch.trim().toLowerCase();
    return snapshot.recentSpans.filter((s) => {
      if (spanFilter !== 'all' && s.category !== spanFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.traceId.toLowerCase().includes(q) ||
        (s.model ?? '').toLowerCase().includes(q) ||
        (s.endpoint ?? '').toLowerCase().includes(q) ||
        (s.sessionId ?? '').toLowerCase().includes(q)
      );
    });
  }, [snapshot, spanFilter, spanSearch]);

  if (authNeeded) {
    return (
      <div
        data-era-phase="industrial"
        className="atlas-surface min-h-screen flex items-center justify-center p-6"
      >
        <div className="atlas-card max-w-md w-full rounded-lg p-6 space-y-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--philly-brick)]">
              Protected Observatory
            </div>
            <h1 className="font-atlas text-xl font-bold text-[var(--ink-primary)]">
              The Public City · Admin Access
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Enter your server&rsquo;s <code>ADMIN_TOKEN</code> to view OTLP traces,
              LLM spend ledgers, and playtest session logs.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (typeof window !== 'undefined') {
                window.sessionStorage.setItem(ADMIN_TOKEN_KEY, tokenInput.trim());
              }
              setToken(tokenInput.trim());
            }}
            className="space-y-3"
          >
            <input
              id="admin-token-input"
              name="adminToken"
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Bearer ADMIN_TOKEN"
              className="w-full rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-3 py-2 text-xs"
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onBack}
                className="rounded border border-[var(--paper-rule)] px-3 py-1.5 text-xs hover:bg-[var(--paper-inset)] cursor-pointer"
              >
                ← Return to Atlas
              </button>
              <button
                type="submit"
                className="rounded bg-[var(--philly-accent)] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Unlock Admin
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div data-era-phase="industrial" className="atlas-surface min-h-screen pb-10">
      {/* Masthead */}
      <header className="atlas-masthead-rule bg-[var(--paper-card)] px-4 py-3.5 shadow-xs">
        <div className="mx-auto max-w-[1400px] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--philly-brick)]">
              OpenTelemetry OTLP/JSON &amp; Cost Ledger
            </div>
            <h1 className="font-atlas text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              The Public City · Telemetry &amp; Admin Observatory
            </h1>
            {snapshot && (
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5 font-mono-data">
                Store: {snapshot.telemetryDir} · External OTLP Collector:{' '}
                {snapshot.otlpEndpointConfigured ? 'Configured' : 'Local JSONL'}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={onBack}
              className="rounded border border-[var(--paper-rule)] bg-[var(--paper-card)] px-3 py-1.5 font-semibold hover:bg-[var(--paper-inset)] cursor-pointer"
            >
              ← Return to Atlas
            </button>
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="rounded border border-[var(--paper-rule)] bg-[var(--paper-inset)] px-3 py-1.5 font-medium hover:bg-[var(--paper-bg)] cursor-pointer"
            >
              Refresh
            </button>
            {snapshot && (
              <button
                type="button"
                onClick={() => void handleToggleCapturePrompts()}
                className={`rounded border px-3 py-1.5 font-medium cursor-pointer ${
                  snapshot.config.capturePrompts
                    ? 'border-[var(--philly-pine)] bg-[#e3ece7] text-[#1d382d]'
                    : 'border-[var(--paper-rule)] bg-[var(--paper-card)] text-[var(--ink-secondary)]'
                }`}
              >
                Capture Prompts: {snapshot.config.capturePrompts ? 'On' : 'Off'}
              </button>
            )}
            <a
              href={exportUrl('/api/admin/export/otlp')}
              className="rounded bg-[var(--philly-pine)] px-3 py-1.5 font-semibold text-white hover:opacity-90"
            >
              Export OTLP JSON
            </a>
            <a
              href={exportUrl('/api/admin/export/sessions')}
              className="rounded border border-[var(--philly-pine)] bg-[var(--paper-card)] px-3 py-1.5 font-semibold text-[var(--philly-pine)] hover:bg-[var(--paper-inset)]"
            >
              Export Sessions JSONL
            </a>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="rounded border border-[#b4503a] px-2.5 py-1.5 text-[#8c2f1b] hover:bg-[#f8e6e1] cursor-pointer"
              >
                Clear Logs
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void handleClearTelemetry()}
                  className="rounded bg-[#943724] px-2.5 py-1.5 font-semibold text-white cursor-pointer"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded border border-[var(--paper-rule)] px-2 py-1.5 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] p-4 space-y-4">
        {notice && (
          <div className="rounded border border-[var(--philly-pine)] bg-[#e3ece7] px-3 py-2 text-xs text-[#1d382d] flex items-center justify-between">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="underline cursor-pointer"
            >
              dismiss
            </button>
          </div>
        )}
        {errorMsg && (
          <div className="rounded border border-[#b4503a] bg-[#f8e6e1] px-3 py-2 text-xs text-[#602114]">
            {errorMsg}
          </div>
        )}

        {loading && !snapshot ? (
          <div className="atlas-card rounded-lg p-8 text-center text-sm text-[var(--ink-secondary)]">
            Loading OpenTelemetry traces and cost ledgers...
          </div>
        ) : (
          snapshot && (
            <>
              {/* Summary KPI Strip */}
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
                <div className="atlas-card rounded p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    Runtime LLM Spend
                  </div>
                  <div className="mt-1 font-mono-data text-lg font-bold text-[var(--ink-primary)]">
                    {formatUsd(snapshot.runtimeStats.totalSpendUsd)}
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    {snapshot.runtimeStats.llmCalls} LLM calls
                  </div>
                </div>

                <div className="atlas-card rounded p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    Build Asset Spend
                  </div>
                  <div className="mt-1 font-mono-data text-lg font-bold text-[var(--ink-primary)]">
                    ${snapshot.assetSpendTotalUsd.toFixed(2)}
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    One-time plates &amp; audio
                  </div>
                </div>

                <div className="atlas-card rounded p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    Token Volume
                  </div>
                  <div className="mt-1 font-mono-data text-lg font-bold text-[var(--ink-primary)]">
                    {(
                      snapshot.runtimeStats.totalInputTokens +
                      snapshot.runtimeStats.totalOutputTokens +
                      snapshot.runtimeStats.totalThoughtTokens
                    ).toLocaleString()}
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)] font-mono-data">
                    {snapshot.runtimeStats.totalInputTokens.toLocaleString()} in ·{' '}
                    {snapshot.runtimeStats.totalOutputTokens.toLocaleString()} out
                  </div>
                </div>

                <div className="atlas-card rounded p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    Mean Latency
                  </div>
                  <div className="mt-1 font-mono-data text-lg font-bold text-[var(--ink-primary)]">
                    {snapshot.runtimeStats.avgLatencyMs} ms
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    Across Gemini endpoints
                  </div>
                </div>

                <div className="atlas-card rounded p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    Fallback Rate
                  </div>
                  <div className="mt-1 font-mono-data text-lg font-bold text-[var(--ink-primary)]">
                    {snapshot.runtimeStats.llmCalls > 0
                      ? `${Math.round(
                          (snapshot.runtimeStats.fallbackCalls /
                            snapshot.runtimeStats.llmCalls) *
                            100,
                        )}%`
                      : '0%'}
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    {snapshot.runtimeStats.fallbackCalls} fallback responses
                  </div>
                </div>

                <div className="atlas-card rounded p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    Playtest Sessions
                  </div>
                  <div className="mt-1 font-mono-data text-lg font-bold text-[var(--ink-primary)]">
                    {snapshot.sessions.length}
                  </div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    {snapshot.runtimeStats.simEvents} logged game events
                  </div>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div
                role="tablist"
                aria-label="Observatory Views"
                className="flex flex-wrap gap-2 border-b border-[var(--paper-rule)] pb-2 text-xs"
              >
                {[
                  { id: 'costs' as const, label: 'Cost & Pricing Ledger' },
                  {
                    id: 'traces' as const,
                    label: `OTLP Trace & Span Inspector (${snapshot.recentSpans.length})`,
                  },
                  {
                    id: 'sessions' as const,
                    label: `Playtest Sessions & Activity Log (${snapshot.sessions.length})`,
                  },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`rounded-md px-3.5 py-1.5 font-semibold cursor-pointer ${
                      tab === t.id
                        ? 'bg-[var(--ink-primary)] text-[var(--paper-card)]'
                        : 'border border-[var(--paper-rule)] bg-[var(--paper-card)] text-[var(--ink-secondary)] hover:bg-[var(--paper-inset)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: COST & PRICING LEDGER */}
              {tab === 'costs' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <section className="atlas-card rounded-lg p-4 space-y-3">
                      <h2
                        id="runtime-by-model-caption"
                        className="font-atlas text-base font-bold text-[var(--ink-primary)]"
                      >
                        Runtime LLM Spend by Model
                      </h2>
                      <div
                        tabIndex={0}
                        role="region"
                        aria-labelledby="runtime-by-model-caption"
                        className="admin-table-wrap"
                      >
                        <table className="admin-table text-xs">
                          <thead>
                            <tr className="text-left text-[11px] uppercase text-[var(--ink-secondary)]">
                              <th className="p-2">Model</th>
                              <th className="p-2 text-right">Calls</th>
                              <th className="p-2 text-right">In Tok</th>
                              <th className="p-2 text-right">Out Tok</th>
                              <th className="p-2 text-right">Avg ms</th>
                              <th className="p-2 text-right">Spend</th>
                            </tr>
                          </thead>
                          <tbody>
                            {snapshot.runtimeStats.byModel.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={6}
                                  className="p-4 text-center text-[var(--ink-muted)] italic"
                                >
                                  No live LLM calls recorded yet (running in deterministic sim or awaiting first call).
                                </td>
                              </tr>
                            ) : (
                              snapshot.runtimeStats.byModel.map((m) => (
                                <tr
                                  key={m.model}
                                  className="border-b border-[var(--paper-rule)]"
                                >
                                  <th className="p-2 font-mono-data font-semibold">
                                    {m.model}
                                  </th>
                                  <td className="p-2 text-right font-mono-data">
                                    {m.calls}
                                    {m.fallbacks > 0 && (
                                      <span className="ml-1 text-[10px] text-[var(--philly-brick)]">
                                        ({m.fallbacks} fb)
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-2 text-right font-mono-data">
                                    {m.inputTokens.toLocaleString()}
                                  </td>
                                  <td className="p-2 text-right font-mono-data">
                                    {m.outputTokens.toLocaleString()}
                                  </td>
                                  <td className="p-2 text-right font-mono-data">
                                    {m.avgLatencyMs}
                                  </td>
                                  <td className="p-2 text-right font-mono-data font-semibold">
                                    {formatUsd(m.spendUsd)}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </section>

                    <section className="atlas-card rounded-lg p-4 space-y-3">
                      <h2
                        id="runtime-by-endpoint-caption"
                        className="font-atlas text-base font-bold text-[var(--ink-primary)]"
                      >
                        Runtime Spend by Endpoint
                      </h2>
                      <div
                        tabIndex={0}
                        role="region"
                        aria-labelledby="runtime-by-endpoint-caption"
                        className="admin-table-wrap"
                      >
                        <table className="admin-table text-xs">
                          <thead>
                            <tr className="text-left text-[11px] uppercase text-[var(--ink-secondary)]">
                              <th className="p-2">Endpoint</th>
                              <th className="p-2 text-right">Calls</th>
                              <th className="p-2 text-right">Fallbacks</th>
                              <th className="p-2 text-right">Avg ms</th>
                              <th className="p-2 text-right">Spend</th>
                            </tr>
                          </thead>
                          <tbody>
                            {snapshot.runtimeStats.byEndpoint.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={5}
                                  className="p-4 text-center text-[var(--ink-muted)] italic"
                                >
                                  No endpoint calls recorded yet.
                                </td>
                              </tr>
                            ) : (
                              snapshot.runtimeStats.byEndpoint.map((ep) => (
                                <tr
                                  key={ep.endpoint}
                                  className="border-b border-[var(--paper-rule)]"
                                >
                                  <th className="p-2 font-mono-data font-semibold">
                                    {ep.endpoint}
                                  </th>
                                  <td className="p-2 text-right font-mono-data">
                                    {ep.calls}
                                  </td>
                                  <td className="p-2 text-right font-mono-data">
                                    {ep.fallbacks}
                                  </td>
                                  <td className="p-2 text-right font-mono-data">
                                    {ep.avgLatencyMs}
                                  </td>
                                  <td className="p-2 text-right font-mono-data font-semibold">
                                    {formatUsd(ep.spendUsd)}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  </div>

                  {/* Editable Pricing Rate Table */}
                  <section className="atlas-card rounded-lg p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2
                          id="pricing-rates-caption"
                          className="font-atlas text-base font-bold text-[var(--ink-primary)]"
                        >
                          Model Rate Table (USD per 1M Tokens)
                        </h2>
                        <p className="text-xs text-[var(--ink-secondary)]">
                          Edit rates as vendor pricing evolves; saved overrides apply to all future OTLP span cost calculations.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => void handleResetDefaultRates()}
                          className="rounded border border-[var(--paper-rule)] px-3 py-1.5 hover:bg-[var(--paper-inset)] cursor-pointer"
                        >
                          Reset Defaults
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSaveRates()}
                          className="rounded bg-[var(--philly-accent)] px-3 py-1.5 font-semibold text-white cursor-pointer"
                        >
                          Save Rates
                        </button>
                      </div>
                    </div>

                    <div
                      tabIndex={0}
                      role="region"
                      aria-labelledby="pricing-rates-caption"
                      className="admin-table-wrap"
                    >
                      <table className="admin-table text-xs">
                        <thead>
                          <tr className="text-left text-[11px] uppercase text-[var(--ink-secondary)]">
                            <th className="p-2">Model</th>
                            <th className="p-2">Input $/1M</th>
                            <th className="p-2">Output $/1M</th>
                            <th className="p-2">Thought $/1M</th>
                            <th className="p-2">Cached $/1M</th>
                            <th className="p-2">Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.keys(DEFAULT_MODEL_PRICING).map((modelKey) => {
                            const row =
                              rateDrafts[modelKey] ?? DEFAULT_MODEL_PRICING[modelKey];
                            return (
                              <tr
                                key={modelKey}
                                className="border-b border-[var(--paper-rule)]"
                              >
                                <th className="p-2 font-mono-data font-semibold">
                                  {modelKey}
                                </th>
                                {(
                                  [
                                    'inputPer1M',
                                    'outputPer1M',
                                    'thoughtPer1M',
                                    'cachedPer1M',
                                  ] as const
                                ).map((field) => (
                                  <td key={field} className="p-2">
                                    <input
                                      type="number"
                                      step="0.005"
                                      min="0"
                                      aria-label={`${modelKey} ${field}`}
                                      value={row[field]}
                                      onChange={(e) => {
                                        const val = Number(e.target.value);
                                        setRateDrafts((prev) => ({
                                          ...prev,
                                          [modelKey]: {
                                            ...row,
                                            [field]: Number.isFinite(val) ? val : 0,
                                          },
                                        }));
                                      }}
                                      className="w-24 rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2 py-1 font-mono-data text-xs"
                                    />
                                  </td>
                                ))}
                                <td className="p-2 text-[11px] text-[var(--ink-secondary)]">
                                  {row.notes}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  {/* Separate One-Time Build Asset Cost Ledger */}
                  <section className="atlas-card rounded-lg p-4 space-y-3">
                    <div>
                      <h2
                        id="asset-ledger-caption"
                        className="font-atlas text-base font-bold text-[var(--ink-primary)]"
                      >
                        One-Time Build &amp; Creative Asset Ledger (Separate from Runtime)
                      </h2>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Static historical portraits, Prologue plates, ElevenLabs voiceover clips, and ACE Music tracks pre-generated in{' '}
                        <code>public/</code>.
                      </p>
                    </div>
                    <div
                      tabIndex={0}
                      role="region"
                      aria-labelledby="asset-ledger-caption"
                      className="admin-table-wrap"
                    >
                      <table className="admin-table text-xs">
                        <thead>
                          <tr className="text-left text-[11px] uppercase text-[var(--ink-secondary)]">
                            <th className="p-2">Asset</th>
                            <th className="p-2">Provider / Model</th>
                            <th className="p-2">Path</th>
                            <th className="p-2 text-right">Est. USD</th>
                            <th className="p-2">Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {snapshot.assetLedger.map((a) => (
                            <tr
                              key={a.id}
                              className="border-b border-[var(--paper-rule)]"
                            >
                              <th className="p-2 font-semibold">{a.label}</th>
                              <td className="p-2 text-[var(--ink-secondary)]">
                                {a.provider} ({a.modelOrVoice})
                              </td>
                              <td className="p-2 font-mono-data text-[11px]">
                                {a.assetPath}
                              </td>
                              <td className="p-2 text-right font-mono-data font-semibold">
                                ${a.estimatedUsd.toFixed(2)}
                              </td>
                              <td className="p-2 text-[11px] text-[var(--ink-secondary)]">
                                {a.notes}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}

              {/* TAB 2: OTLP TRACE & SPAN INSPECTOR */}
              {tab === 'traces' && (
                <div className="space-y-4">
                  <div className="atlas-card rounded-lg p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs">
                        {(
                          [
                            ['all', 'All Spans'],
                            ['llm', 'LLM Spans (gen_ai.*)'],
                            ['sim', 'Sim Activity (philly.sim.*)'],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setSpanFilter(val)}
                            className={`rounded border px-2.5 py-1 font-medium cursor-pointer ${
                              spanFilter === val
                                ? 'border-[var(--philly-accent)] bg-[var(--philly-accent-soft)] text-[var(--ink-primary)]'
                                : 'border-[var(--paper-rule)] bg-[var(--paper-bg)] text-[var(--ink-secondary)]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <input
                        id="span-search-input"
                        name="spanSearch"
                        type="search"
                        value={spanSearch}
                        onChange={(e) => setSpanSearch(e.target.value)}
                        placeholder="Filter by traceId, model, endpoint, session..."
                        aria-label="Filter OTLP spans"
                        className="w-full sm:w-72 rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-3 py-1.5 text-xs"
                      />
                    </div>

                    <div
                      tabIndex={0}
                      role="region"
                      aria-labelledby="otlp-spans-caption"
                      className="admin-table-wrap"
                    >
                      <table className="admin-table text-xs">
                        <caption id="otlp-spans-caption" className="sr-only">
                          Recent OpenTelemetry OTLP spans
                        </caption>
                        <thead>
                          <tr className="text-left text-[11px] uppercase text-[var(--ink-secondary)]">
                            <th className="p-2">Time</th>
                            <th className="p-2">Span Name</th>
                            <th className="p-2">Session</th>
                            <th className="p-2 text-right">Duration</th>
                            <th className="p-2 text-right">Tokens (In/Out)</th>
                            <th className="p-2 text-right">Cost</th>
                            <th className="p-2">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredSpans.length === 0 ? (
                            <tr>
                              <td
                                colSpan={7}
                                className="p-4 text-center text-[var(--ink-muted)] italic"
                              >
                                No matching OTLP spans recorded yet.
                              </td>
                            </tr>
                          ) : (
                            filteredSpans.map((sp) => (
                              <tr
                                key={`${sp.traceId}-${sp.spanId}`}
                                onClick={() => setSelectedSpan(sp)}
                                className={`border-b border-[var(--paper-rule)] cursor-pointer hover:bg-[var(--paper-inset)] ${
                                  selectedSpan?.spanId === sp.spanId
                                    ? 'bg-[var(--philly-accent-soft)]'
                                    : ''
                                }`}
                              >
                                <td className="p-2 font-mono-data whitespace-nowrap">
                                  {formatTime(sp.startMs)}
                                </td>
                                <th className="p-2 font-mono-data font-semibold">
                                  <div>{sp.name}</div>
                                  <div className="text-[10px] font-normal text-[var(--ink-muted)]">
                                    {sp.endpoint ?? sp.traceId.slice(0, 12)}
                                  </div>
                                </th>
                                <td className="p-2 font-mono-data text-[11px]">
                                  {sp.sessionId ?? '—'}
                                </td>
                                <td className="p-2 text-right font-mono-data">
                                  {sp.durationMs} ms
                                </td>
                                <td className="p-2 text-right font-mono-data">
                                  {sp.category === 'llm'
                                    ? `${sp.inputTokens} / ${sp.outputTokens}`
                                    : '—'}
                                </td>
                                <td className="p-2 text-right font-mono-data">
                                  {sp.category === 'llm' ? formatUsd(sp.costUsd) : '—'}
                                </td>
                                <td className="p-2">
                                  <span
                                    className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                      sp.fallback || sp.statusCode === 2
                                        ? 'bg-[#f6e3dc] text-[#8c2f1b]'
                                        : 'bg-[#e3ece7] text-[#1d382d]'
                                    }`}
                                  >
                                    {sp.fallback
                                      ? `FALLBACK (${sp.reason ?? 'error'})`
                                      : 'OK'}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {selectedSpan && (
                    <section className="atlas-card rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-atlas text-sm font-bold text-[var(--ink-primary)]">
                          Span Detail · <code className="font-mono-data">{selectedSpan.name}</code>
                        </h3>
                        <button
                          type="button"
                          onClick={() => setSelectedSpan(null)}
                          className="text-xs underline cursor-pointer"
                        >
                          close
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] p-3 font-mono-data text-[11px] overflow-x-auto">
                          <div className="font-sans font-semibold text-xs mb-1 text-[var(--ink-primary)]">
                            OpenTelemetry Attributes (traceId: {selectedSpan.traceId})
                          </div>
                          <pre className="whitespace-pre-wrap break-all">
                            {JSON.stringify(selectedSpan.attributes, null, 2)}
                          </pre>
                        </div>
                        {(selectedSpan.promptPreview || selectedSpan.responsePreview) && (
                          <div className="space-y-2 text-xs">
                            {selectedSpan.promptPreview && (
                              <div className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] p-3">
                                <div className="font-semibold text-[11px] uppercase text-[var(--ink-muted)] mb-1">
                                  gen_ai.input.messages
                                </div>
                                <pre className="whitespace-pre-wrap text-[11px] max-h-48 overflow-y-auto">
                                  {selectedSpan.promptPreview}
                                </pre>
                              </div>
                            )}
                            {selectedSpan.responsePreview && (
                              <div className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] p-3">
                                <div className="font-semibold text-[11px] uppercase text-[var(--ink-muted)] mb-1">
                                  gen_ai.output.messages
                                </div>
                                <pre className="whitespace-pre-wrap text-[11px] max-h-48 overflow-y-auto">
                                  {selectedSpan.responsePreview}
                                </pre>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* TAB 3: PLAYTEST SESSIONS & ACTIVITY LOG */}
              {tab === 'sessions' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <section className="lg:col-span-5 atlas-card rounded-lg p-4 space-y-2">
                    <h2 className="font-atlas text-base font-bold text-[var(--ink-primary)]">
                      Recorded Sessions ({snapshot.sessions.length})
                    </h2>
                    {snapshot.sessions.length === 0 ? (
                      <p className="text-xs italic text-[var(--ink-muted)]">
                        Play a turn or ask Thomas Holme in the Atlas to record session activity.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                        {snapshot.sessions.map((ses) => {
                          const active = ses.sessionId === selectedSessionId;
                          return (
                            <button
                              key={ses.sessionId}
                              type="button"
                              onClick={() => setSelectedSessionId(ses.sessionId)}
                              className={`w-full text-left rounded border p-2.5 text-xs cursor-pointer ${
                                active
                                  ? 'border-[var(--philly-accent)] bg-[var(--philly-accent-soft)]'
                                  : 'border-[var(--paper-rule)] bg-[var(--paper-bg)] hover:bg-[var(--paper-inset)]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono-data font-semibold">
                                  {ses.sessionId}
                                </span>
                                <span className="text-[11px] text-[var(--ink-secondary)] font-mono-data">
                                  1682 → {ses.maxYear} (T{ses.maxTurn})
                                </span>
                              </div>
                              <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-[var(--ink-secondary)]">
                                <span>Portrait: {ses.latestArchetype}</span>
                                {typeof ses.latestFlourishing === 'number' && (
                                  <span>· Flr {ses.latestFlourishing}</span>
                                )}
                                {typeof ses.latestEquityFloor === 'number' && (
                                  <span>(Floor {ses.latestEquityFloor})</span>
                                )}
                              </div>
                              <div className="mt-1 text-[10px] font-mono-data text-[var(--ink-muted)]">
                                {ses.eventCount} events · {ses.actionCount} actions ·{' '}
                                {ses.llmCalls} LLM ({formatUsd(ses.llmSpendUsd)}) ·{' '}
                                {formatDateTime(ses.lastActivityMs)}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <section className="lg:col-span-7 atlas-card rounded-lg p-4 space-y-2">
                    <h2 className="font-atlas text-base font-bold text-[var(--ink-primary)]">
                      Session Timeline{' '}
                      {selectedSessionId && (
                        <code className="font-mono-data text-xs font-normal text-[var(--ink-secondary)]">
                          ({selectedSessionId})
                        </code>
                      )}
                    </h2>
                    {loadingSession ? (
                      <p className="text-xs text-[var(--ink-muted)]">Loading timeline...</p>
                    ) : sessionEvents.length === 0 ? (
                      <p className="text-xs italic text-[var(--ink-muted)]">
                        Select a session to inspect its chronological event stream.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                        {sessionEvents.map((ev, idx) => (
                          <div
                            key={`${ev.timestampMs}-${idx}`}
                            className="rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] p-2.5 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono-data font-semibold text-[var(--philly-brick)]">
                                {ev.type}
                              </span>
                              <span className="font-mono-data text-[10px] text-[var(--ink-muted)]">
                                {ev.year} · Turn {ev.turn} · {formatTime(ev.timestampMs)}
                              </span>
                            </div>
                            {(ev.actionSummary || ev.choiceTitle || ev.districtId || ev.lens) && (
                              <div className="mt-1 text-[11px] text-[var(--ink-primary)]">
                                {ev.actionSummary && (
                                  <span className="mr-2 font-semibold">{ev.actionSummary}</span>
                                )}
                                {ev.choiceTitle && (
                                  <span className="mr-2 font-semibold">
                                    Choice: {ev.choiceTitle}
                                  </span>
                                )}
                                {ev.districtId && (
                                  <span className="mr-2 text-[var(--ink-secondary)]">
                                    District: {ev.districtId}
                                  </span>
                                )}
                                {ev.lens && (
                                  <span className="text-[var(--ink-secondary)]">
                                    Lens: {ev.lens}
                                  </span>
                                )}
                              </div>
                            )}
                            {ev.prompt && (
                              <div className="mt-1 rounded bg-[var(--paper-card)] p-2 text-[11px] border border-[var(--paper-rule)]">
                                <strong>Steward:</strong> {ev.prompt}
                                {ev.reply && (
                                  <div className="mt-1 text-[var(--ink-secondary)]">
                                    <strong>Holme ({ev.note ?? 'sim'}):</strong> {ev.reply}
                                  </div>
                                )}
                              </div>
                            )}
                            {typeof ev.meanFlourishing === 'number' && (
                              <div className="mt-1 font-mono-data text-[10px] text-[var(--ink-muted)]">
                                Flr {ev.meanFlourishing} · Floor {ev.equityFloor ?? '—'} ·
                                Treasury £{ev.treasury ?? '—'} · {ev.archetype ?? ''}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              )}
            </>
          )
        )}
      </main>
    </div>
  );
}
