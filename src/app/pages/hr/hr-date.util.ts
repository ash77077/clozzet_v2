// Date helpers for binding p-datepicker to YYYY-MM-DD strings.
//
// Two rules keep the datepicker stable:
// 1. Return the SAME Date instance for the same string. A getter that builds a
//    new Date on every change-detection pass makes ngModel see a "new" value
//    each time, which re-triggers the datepicker and freezes the page.
// 2. Format with local fields, never toISOString(): in Yerevan (UTC+4) local
//    midnight is 20:00 of the previous day in UTC, so toISOString() saves the
//    day before the one that was picked.

const cache = new Map<string, Date>();

export function ymdToDate(v: string | null | undefined): Date | null {
  if (!v) return null;
  let d = cache.get(v);
  if (!d) {
    d = new Date(v + 'T00:00:00');
    cache.set(v, d);
  }
  return d;
}

export function dateToYmd(d: Date | Date[] | null | undefined): string {
  const date = Array.isArray(d) ? d[0] : d;
  if (!(date instanceof Date) || isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
