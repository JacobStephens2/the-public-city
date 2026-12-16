interface VoiceMicButtonProps {
  supported: boolean;
  listening: boolean;
  disabled?: boolean;
  guideName?: string;
  onClick: () => void;
}

/**
 * Compact archival microphone toggle button for dictating messages to the active Era Guide.
 */
export function VoiceMicButton({
  supported,
  listening,
  disabled = false,
  guideName = 'your Guide',
  onClick,
}: VoiceMicButtonProps) {
  const isDisabled = disabled || !supported;
  return (
    <button
      type="button"
      data-testid="holme-mic-btn"
      disabled={isDisabled}
      aria-pressed={listening}
      aria-label={listening ? 'Stop voice input' : `Speak to ${guideName}`}
      title={
        !supported
          ? 'Voice dictation requires Chrome, Edge, or Safari speech recognition'
          : listening
            ? 'Listening… click to stop voice dictation'
            : `Click to speak and transcribe your question to ${guideName}`
      }
      onClick={onClick}
      className={`shrink-0 inline-flex items-center justify-center rounded border px-2 py-1 text-xs font-semibold transition-colors ${
        listening
          ? 'border-[#943724] bg-[#943724] text-[#faf6ed] cursor-pointer'
          : 'border-[#c8b89b] bg-[#faf6ed] text-[#3a332b] hover:bg-[#e8dec9] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed'
      }`}
    >
      <svg
        viewBox="0 0 16 16"
        className="h-3.5 w-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <rect x="5.5" y="1.75" width="5" height="8" rx="2.5" />
        <path
          d="M3.25 7.5a4.75 4.75 0 0 0 9.5 0M8 12.25v2.25M5.75 14.5h4.5"
          strokeLinecap="round"
        />
      </svg>
      {listening && (
        <span
          aria-hidden="true"
          className="ml-1 h-1.5 w-1.5 rounded-full bg-[#faf6ed] animate-pulse"
        />
      )}
    </button>
  );
}
