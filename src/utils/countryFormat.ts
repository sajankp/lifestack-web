const regionNames =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

/**
 * Format an ISO-3166-1 alpha-2 country code (or special bucket key) into a readable label.
 */
export const formatCountryCode = (
  code: string | null | undefined,
  fallbackLabel?: string | null,
): string => {
  const cleaned = (code ?? '').trim();
  if (!cleaned) return fallbackLabel || 'Unknown';
  if (cleaned === 'not_itemised') return fallbackLabel || 'Not itemised';
  if (cleaned.toLowerCase() === 'unknown') return 'Unknown';
  const upper = cleaned.toUpperCase();
  if (/^[A-Z]{2}$/.test(upper) && regionNames) {
    try {
      return regionNames.of(upper) || fallbackLabel || upper;
    } catch {
      return fallbackLabel || upper;
    }
  }
  return fallbackLabel || cleaned;
};
