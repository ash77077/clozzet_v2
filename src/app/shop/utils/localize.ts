import { Localized } from '../services/shop-api.service';

/**
 * Resolve a localized field. Falls back to Armenian (hy) when the requested
 * language is not present, then to an empty string.
 */
export function loc(obj: Localized | null | undefined, lang: string): string {
  if (!obj) return '';
  const v = (obj as unknown as Record<string, string | undefined>)[lang];
  return v ?? obj.hy ?? '';
}
