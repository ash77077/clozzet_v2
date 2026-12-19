export const ORDER_STATUSES = [
  'new',
  'payment_pending',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
] as const;

export type ShopOrderStatus = (typeof ORDER_STATUSES)[number];

/** Maps an order status to a PrimeNG tag severity. */
export function orderStatusSeverity(
  status: string,
): 'success' | 'warn' | 'secondary' | 'info' | 'danger' {
  switch (status) {
    case 'new':
      return 'secondary';
    case 'payment_pending':
      return 'warn';
    case 'paid':
      return 'success';
    case 'processing':
      return 'info';
    case 'shipped':
      return 'info';
    case 'delivered':
      return 'success';
    case 'cancelled':
      return 'danger';
    case 'refunded':
      return 'warn';
    default:
      return 'secondary';
  }
}
