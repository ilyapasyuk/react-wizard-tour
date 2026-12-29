import type { WizardCloseReason } from './types.js'

/** Returns whether completion has been saved for `storageKey`. */
export function isTourCompleted(storageKey: string | undefined): boolean {
  if (!storageKey) return false
  try {
    return localStorage.getItem(storageKey) !== null
  } catch {
    return false
  }
}

/** Saves tour completion under `storageKey` so it does not open again. */
export function markTourCompleted(storageKey: string | undefined, reason: WizardCloseReason): void {
  if (!storageKey) return
  try {
    localStorage.setItem(storageKey, reason)
  } catch {
    // Storage can throw in private mode or sandboxed iframes.
  }
}

/** Clears saved completion for `storageKey` so the tour can open again. */
export function resetTour(storageKey: string): void {
  if (!storageKey) return
  try {
    localStorage.removeItem(storageKey)
  } catch {
    // Storage can throw in private mode or sandboxed iframes.
  }
}
