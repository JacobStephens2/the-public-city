import { NARRATION_SPEEDS, type NarrationSpeed } from './storage';

export interface NarrationSpeedProps {
  narrationSpeed: NarrationSpeed;
  onNarrationSpeedChange: (speed: NarrationSpeed) => void;
}

export function NarrationSpeedSelect({
  narrationSpeed,
  onNarrationSpeedChange,
  compact = false,
}: NarrationSpeedProps & { compact?: boolean }) {
  const style = compact
    ? 'border-[var(--paper-rule)] bg-[var(--paper-card)] text-[10px] text-[var(--ink-primary)]'
    : 'border-[#cbb894]/65 bg-[#14100d]/88 pl-2 text-xs text-[#faf6ed]';
  return (
    <label className={`inline-flex shrink-0 items-center gap-1 rounded border ${style}`}>
      {!compact && 'Speed'}
      <select
        aria-label="Narration speed"
        title="Narration speed"
        className="cursor-pointer rounded bg-transparent py-0.5 pl-1"
        value={narrationSpeed}
        onChange={(event) => {
          const speed = NARRATION_SPEEDS.find((option) => String(option) === event.target.value);
          if (speed !== undefined) onNarrationSpeedChange(speed);
        }}
      >
        {NARRATION_SPEEDS.map((speed) => (
          <option key={speed} value={speed}>{speed}×</option>
        ))}
      </select>
    </label>
  );
}
