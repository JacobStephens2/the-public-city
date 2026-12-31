/** The demo covers 1682 to 1794: the founding, the Revolution and the fever. */
export const DEMO_LAST_YEAR = 1794;

/** True once a saved city has gone past what the demo includes. */
export function isPastDemo(autosave: string): boolean {
  try {
    const { state } = JSON.parse(autosave) as { state?: { eraId?: string; year?: number } };
    return (state?.eraId ?? 'era1') !== 'era1' || (state?.year ?? 0) > DEMO_LAST_YEAR;
  } catch {
    return false;
  }
}
