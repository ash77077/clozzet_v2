import { computed, signal } from '@angular/core';
import { ShopImage } from '../services/shop-api.service';

/**
 * Pure signals-based cart store (singleton). All reads are reactive; writes
 * go through the `*Cart` helper functions below so persistence to
 * `localStorage` stays in sync with the signal state.
 *
 * SSR safety: `localStorage` is only touched after `loadCartFromStorage` is
 * called from inside `afterNextRender` (see ShopHeaderComponent). The
 * persistence helper also guards on `typeof window` to stay safe if a mutation
 * accidentally fires during SSR.
 */

export interface CartItem {
  productId: string;
  productName: string;
  productSlug: string;
  categorySlug: string;
  colorKey: string;
  colorName: string;
  colorHex: string;
  size: string;
  sku: string;
  price: number;
  image?: ShopImage;
  quantity: number;
}

const STORAGE_KEY = 'clozzet_cart';
const MAX_QTY = 99;

// --------------------------------------------------------------------------
// Signals
// --------------------------------------------------------------------------
export const cartItems = signal<CartItem[]>([]);

export const cartCount = computed(() =>
  cartItems().reduce((n, i) => n + i.quantity, 0),
);

export const cartTotal = computed(() =>
  cartItems().reduce((n, i) => n + i.price * i.quantity, 0),
);

/**
 * Becomes `true` after `loadCartFromStorage()` has run (or has decided there
 * is no browser storage to read from). Components use this to avoid
 * flashing "0 ֏" totals during the first paint on checkout/cart.
 */
export const cartHydrated = signal(false);

// --------------------------------------------------------------------------
// Persistence
// --------------------------------------------------------------------------
let hydrated = false;

function hasBrowserStorage(): boolean {
  return (
    typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
  );
}

function persist(): void {
  if (!hydrated || !hasBrowserStorage()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cartItems()));
  } catch {
    // Quota or private-mode errors are non-fatal; cart continues in memory.
  }
}

/**
 * Loads the persisted cart from `localStorage`. MUST be called from a
 * browser-only context (afterNextRender) to be SSR-safe.
 */
export function loadCartFromStorage(): void {
  if (!hasBrowserStorage()) {
    hydrated = true;
    cartHydrated.set(true);
    return;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        cartItems.set(parsed.filter(isValidCartItem));
      }
    }
  } catch {
    // Corrupt JSON — start empty rather than crash the shell.
  }
  hydrated = true;
  cartHydrated.set(true);
}

function isValidCartItem(v: unknown): v is CartItem {
  if (!v || typeof v !== 'object') return false;
  const o = v as Partial<CartItem>;
  return (
    typeof o.sku === 'string' &&
    typeof o.productId === 'string' &&
    typeof o.quantity === 'number' &&
    typeof o.price === 'number'
  );
}

// --------------------------------------------------------------------------
// Mutations — each writes to the signal then flushes to storage
// --------------------------------------------------------------------------
export function addToCart(
  item: Omit<CartItem, 'quantity'> & { quantity?: number },
): void {
  const incoming = Math.max(1, Math.min(MAX_QTY, item.quantity ?? 1));
  cartItems.update((items) => {
    const idx = items.findIndex((i) => i.sku === item.sku);
    if (idx !== -1) {
      const merged = { ...items[idx] };
      merged.quantity = Math.min(MAX_QTY, merged.quantity + incoming);
      const next = items.slice();
      next[idx] = merged;
      return next;
    }
    const { quantity: _q, ...rest } = item;
    return [...items, { ...rest, quantity: incoming } as CartItem];
  });
  persist();
}

export function updateCartQuantity(sku: string, quantity: number): void {
  const q = Math.max(0, Math.min(MAX_QTY, Math.floor(quantity)));
  if (q === 0) {
    removeFromCart(sku);
    return;
  }
  cartItems.update((items) =>
    items.map((i) => (i.sku === sku ? { ...i, quantity: q } : i)),
  );
  persist();
}

export function removeFromCart(sku: string): void {
  cartItems.update((items) => items.filter((i) => i.sku !== sku));
  persist();
}

export function clearCart(): void {
  cartItems.set([]);
  persist();
}
