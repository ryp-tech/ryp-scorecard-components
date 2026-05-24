import type { TileContext, ViewerRole } from './types';

const BAND_LABEL: Record<string, string> = {
  'top-tertile': 'Top tertile',
  'middle-tertile': 'Middle tertile',
  'bottom-tertile': 'Bottom tertile',
};

/**
 * Format the peer-context line per viewerRole. Returns `null` when there's no
 * usable context.
 *
 * Defensive: if a `self` view receives a `ManagerContext` (or vice versa), we
 * strip back to median-only — celebrate in public, coach in private; we never
 * accidentally leak a rank into a self view, even if the caller wires the
 * wrong shape.
 */
export function formatTileContext(
  viewerRole: ViewerRole,
  context: TileContext | null | undefined,
): string | null {
  if (!context) return null;
  if (viewerRole === 'manager' && 'rank' in context) {
    return `Team median: ${context.median}. Rank ${context.rank} of ${context.n}.`;
  }
  if (viewerRole === 'self' && 'band' in context) {
    return `Team median: ${context.median}. ${BAND_LABEL[context.band]}.`;
  }
  if ('median' in context) return `Team median: ${context.median}.`;
  return null;
}
