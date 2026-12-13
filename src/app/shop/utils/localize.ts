import { Localized } from '../services/shop-api.service';

/**
 * Resolve a localized field. Accepts either a Localized object or a plain
 * string (the public API pre-resolves localized fields before sending them).
 */
export function loc(obj: Localized | string | null | undefined, lang: string): string {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  const v = (obj as unknown as Record<string, string | undefined>)[lang];
  return v ?? obj.hy ?? '';
}
