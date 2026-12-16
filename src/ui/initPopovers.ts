/**
 * Conditionally load the `interestfor` polyfill only when native Interest Invoker
 * support is absent in the current browser.
 */
export function initInterestPopovers(): void {
  if (typeof window === 'undefined' || typeof HTMLButtonElement === 'undefined') {
    return;
  }
  if (!('interestForElement' in HTMLButtonElement.prototype)) {
    void import('interestfor');
  }
}
