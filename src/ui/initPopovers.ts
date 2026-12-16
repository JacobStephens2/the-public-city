/**
 * Conditionally load the `interestfor` polyfill when native Interest Invoker
 * support is absent, and wire `beforetoggle`/`toggle` accessibility listeners
 * for interactive toggletips across browsers.
 */
export function initInterestPopovers(): void {
  if (typeof window === 'undefined' || typeof HTMLButtonElement === 'undefined') {
    return;
  }

  if (!('interestForElement' in HTMLButtonElement.prototype)) {
    void import('interestfor');
  }

  if (typeof document === 'undefined') return;

  // Fallback for browsers without native popover="hint" (e.g. Safari):
  // switch activated toggletips to popover="auto" before opening so click-outside / Esc closes them.
  const probe = document.createElement('div') as HTMLDivElement & {
    popover?: string;
  };
  try {
    probe.popover = 'hint';
  } catch {
    // Ignore read-only errors on legacy engines
  }

  if (probe.popover !== 'hint') {
    document.addEventListener(
      'beforetoggle',
      (evt) => {
        const event = evt as Event & { newState?: string };
        const target = evt.target as (HTMLElement & { popover?: string }) | null;
        if (!target || event.newState !== 'open') return;
        const isToggletip =
          target.getAttribute('popover') === 'hint' &&
          Boolean(
            target.id &&
              document.querySelector(
                `[popovertarget="${CSS.escape(target.id)}"]`,
              ),
          );
        if (isToggletip) {
          target.popover = 'auto';
        }
      },
      true,
    );
  }

  // Keep aria-expanded synced on click-capable toggletips via capturing toggle listener
  document.addEventListener(
    'toggle',
    (evt) => {
      const event = evt as Event & { newState?: string };
      const target = evt.target as HTMLElement | null;
      if (!target?.id || !event.newState) return;
      const expanded = event.newState === 'open' ? 'true' : 'false';
      document
        .querySelectorAll<HTMLElement>(
          `[popovertarget="${CSS.escape(target.id)}"]`,
        )
        .forEach((trigger) => {
          trigger.setAttribute('aria-expanded', expanded);
        });
    },
    true,
  );
}
