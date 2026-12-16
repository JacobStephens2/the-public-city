export interface LeverPopoverSpec {
  id: string;
  title: string;
  natureBadge: string;
  natureTone?: 'mode' | 'decree';
  costLabel?: string;
  upkeepLabel?: string;
  summary: string;
  impacts: string[];
  statusNote?: string;
}

/** Attributes wiring an action button (with its own primary click action) to a hint popover. */
export function interestTriggerProps(popoverId: string): Record<string, string> {
  return {
    'aria-describedby': popoverId,
    interestfor: popoverId,
  };
}

/** Attributes wiring a dedicated metric toggletip button for hover, focus, AND click activation. */
export function toggletipTriggerProps(popoverId: string): Record<string, string> {
  return {
    interestfor: popoverId,
    popovertarget: popoverId,
    popovertargetaction: 'show',
    'aria-expanded': 'false',
  };
}

/** Structured top-layer hint popover explaining cost, reversibility, and simulation mechanics. */
export function LeverPopoverCard({
  spec,
  placement = 'left',
}: {
  spec: LeverPopoverSpec;
  placement?: 'left' | 'below';
}) {
  const badgeClasses =
    spec.natureTone === 'decree'
      ? 'bg-[#6b2d1f] text-[#fae9e2] border-[#9d4a36]'
      : 'bg-[#214235] text-[#e6f1ea] border-[#43725d]';

  return (
    <div
      id={spec.id}
      role="tooltip"
      className={`lever-popover ${
        placement === 'below' ? 'lever-popover-below' : ''
      } text-left text-[11px] leading-snug`}
      {...({ popover: 'hint' } as Record<string, string>)}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-atlas text-xs font-bold text-[#faf6ed]">
          {spec.title}
        </span>
        {spec.costLabel && (
          <span className="shrink-0 rounded border border-[#6e5e46] bg-[#2e2820] px-1.5 py-0.5 font-mono-data text-[10px] font-semibold text-[#efe4cc]">
            {spec.costLabel}
          </span>
        )}
      </div>

      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <span
          className={`rounded border px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide ${badgeClasses}`}
        >
          {spec.natureBadge}
        </span>
        {spec.upkeepLabel && (
          <span className="text-[10px] text-[#d6c9b2]">{spec.upkeepLabel}</span>
        )}
      </div>

      <p className="mt-1.5 text-[#e6dcc8]">{spec.summary}</p>

      {spec.impacts.length > 0 && (
        <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[#f4ecdb]">
          {spec.impacts.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}

      {spec.statusNote && (
        <div className="mt-1.5 border-t border-[#494034] pt-1 text-[10px] font-medium text-[#d4e7da]">
          {spec.statusNote}
        </div>
      )}
    </div>
  );
}
