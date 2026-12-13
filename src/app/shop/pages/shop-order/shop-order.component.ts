import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Meta } from '@angular/platform-browser';
import { TranslateModule } from '@ngx-translate/core';

import {
  ShopApiService,
  ShopOrderResponse,
} from '../../services/shop-api.service';
import { clearCart } from '../../store/cart.store';
import { loc } from '../../utils/localize';
import { ShopPriceComponent } from '../../ui/shop-price/shop-price.component';

@Component({
  selector: 'app-shop-order',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    TranslateModule,
    ShopPriceComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-order.component.html',
  styleUrls: ['./shop-order.component.scss'],
})
export class ShopOrderComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private api = inject(ShopApiService);
  private platformId = inject(PLATFORM_ID);
  private meta = inject(Meta);

  readonly lang = this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';
  readonly orderNumber =
    this.route.snapshot.paramMap.get('orderNumber') ?? '';
  readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';

  readonly order = signal<ShopOrderResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string>('');
  readonly loc = loc;

  readonly paymentStatus = computed<string>(
    () => this.order()?.payment.status ?? 'pending',
  );

  private pollInterval: ReturnType<typeof setInterval> | null = null;
  private pollCount = 0;
  private readonly POLL_MAX = 20;
  private readonly POLL_MS = 3000;

  ngOnInit(): void {
    // Private surface — token-gated order page, must never be indexed.
    this.meta.updateTag({ name: 'robots', content: 'noindex,nofollow' });

    // Only load (and poll) in the browser — this page is user-specific and
    // gated by a token in the URL, so SSR has nothing useful to render.
    if (!isPlatformBrowser(this.platformId)) {
      this.loading.set(false);
      return;
    }
    if (!this.orderNumber || !this.token) {
      this.loading.set(false);
      this.error.set('shop.order.notFound');
      return;
    }
    this.loadOrder();
  }

  loadOrder(): void {
    this.api.getOrder(this.orderNumber, this.token).subscribe({
      next: (order) => {
        this.order.set(order);
        this.loading.set(false);
        if (order.payment.status === 'paid') {
          clearCart();
          this.stopPolling();
        } else if (
          order.payment.status === 'pending' &&
          this.pollCount < this.POLL_MAX
        ) {
          this.startPolling();
        } else {
          this.stopPolling();
        }
      },
      error: () => {
        this.loading.set(false);
        this.error.set('shop.order.notFound');
        this.stopPolling();
      },
    });
  }

  retryPayment(): void {
    const url = this.order()?.payment.redirectUrl;
    if (!url || !isPlatformBrowser(this.platformId)) return;
    window.location.assign(url);
  }

  private startPolling(): void {
    if (this.pollInterval || !isPlatformBrowser(this.platformId)) return;
    this.pollInterval = setInterval(() => {
      this.pollCount++;
      if (this.pollCount >= this.POLL_MAX) {
        this.stopPolling();
      } else {
        this.loadOrder();
      }
    }, this.POLL_MS);
  }

  private stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  deliveryLabelKey(method: string): string {
    switch (method) {
      case 'courier_yerevan':
        return 'shop.checkout.deliveryCourier';
      case 'haypost':
        return 'shop.checkout.deliveryHaypost';
      case 'pickup':
        return 'shop.checkout.deliveryPickup';
      default:
        return method;
    }
  }

  marzLabelKey(value: string): string {
    return `shop.marzes.${value}`;
  }
}
