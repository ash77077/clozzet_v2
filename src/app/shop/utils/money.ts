/** Formats an AMD amount as "12 500 ֏" (plain space thousands separator). */
export function formatAmd(amount: number | null | undefined): string {
  const n = Math.round(Number(amount) || 0);
  const num = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${n < 0 ? '-' : ''}${num} ֏`;
}
