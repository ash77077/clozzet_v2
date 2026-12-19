import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  afterNextRender,
  computed,
  inject,
} from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { TranslateModule } from '@ngx-translate/core';

import {
  CartItem,
  cartCount,
  cartHydrated,
  cartItems,
  cartTotal,
  loadCartFromStorage,
  removeFromCart,
  updateCartQuantity,
} from '../../store/cart.store';
import { loc } from '../../utils/localize';
import { ShopPriceComponent } from '../../ui/shop-price/shop-price.component';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ShopApiService,
  ShopPublicSettings,
} from '../../services/shop-api.service';

@Component({
  selector: 'app-shop-cart',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    TranslateModule,
    ShopPriceComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-cart.component.html',
  styleUrls: ['./shop-cart.component.scss'],
})
export class ShopCartComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private meta = inject(Meta);
  private titleSvc = inject(Title);
  private api = inject(ShopApiService);

  readonly lang = this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';

  /** Default to the published 15 000 ֏ threshold until settings resolve. */
  private static readonly DEFAULT_FREE_DELIVERY_THRESHOLD = 15000;

  readonly settings = toSignal<ShopPublicSettings | null, ShopPublicSettings | null>(
    this.api.getPublicSettings(),
    { initialValue: null },
  );

  readonly freeDeliveryThreshold = computed(
    () =>
      this.settings()?.freeDeliveryThreshold ??
      ShopCartComponent.DEFAULT_FREE_DELIVERY_THRESHOLD,
  );

  readonly freeDeliveryRemaining = computed(() =>
    Math.max(0, this.freeDeliveryThreshold() - cartTotal()),
  );

  /** "5 000" — formatted, without the currency sign (the i18n string adds ֏). */
  readonly freeDeliveryRemainingText = computed(() =>
    String(Math.round(this.freeDeliveryRemaining())).replace(/\B(?=(\d{3})+(?!\d))/g, ' '),
  );

  readonly freeDeliveryPct = computed(() =>
    Math.min(100, (cartTotal() / Math.max(1, this.freeDeliveryThreshold())) * 100),
  );

  readonly freeDeliveryReached = computed(
    () => cartTotal() >= this.freeDeliveryThreshold(),
  );

  constructor() {
    // On a direct refresh the header hasn't run yet, so the cart signal is
    // empty until we rehydrate from localStorage. `loadCartFromStorage` is
    // idempotent, so calling it from multiple surfaces is safe.
    afterNextRender(() => loadCartFromStorage());
  }

  ngOnInit(): void {
    // Private surface — crawlers should never index a cart page.
    this.meta.updateTag({ name: 'robots', content: 'noindex,nofollow' });
    this.titleSvc.setTitle('Cart | Clozzet Shop');
  }

  readonly items = cartItems;
  readonly count = cartCount;
  readonly total = cartTotal;
  readonly hydrated = cartHydrated;

  readonly loc = loc;

  updateQty(sku: string, qty: number): void {
    updateCartQuantity(sku, qty);
  }

  increment(item: CartItem): void {
    this.updateQty(item.sku, item.quantity + 1);
  }

  decrement(item: CartItem): void {
    if (item.quantity <= 1) return;
    this.updateQty(item.sku, item.quantity - 1);
  }

  remove(sku: string): void {
    removeFromCart(sku);
  }

  trackBySku(_: number, item: CartItem): string {
    return item.sku;
  }
}
