import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { ActivatedRoute } from '@angular/router';
import { BagDrawerService } from '../../services/bag-drawer.service';
import { ShopPriceComponent } from '../../ui/shop-price/shop-price.component';
import {
  cartItems,
  cartTotal,
  removeFromCart,
  updateCartQuantity,
} from '../../store/cart.store';

/** Free-delivery threshold in AMD. Owner must confirm. */
const FREE_DELIVERY_THRESHOLD = 30_000;

@Component({
  selector: 'app-shop-bag-drawer',
  standalone: true,
  imports: [RouterLink, TranslateModule, ShopPriceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-bag-drawer.component.html',
  styleUrls: ['./shop-bag-drawer.component.scss'],
})
export class ShopBagDrawerComponent implements OnDestroy {
  protected readonly drawer = inject(BagDrawerService);
  private readonly route = inject(ActivatedRoute);

  readonly isOpen = this.drawer.isOpen;
  readonly items = cartItems;
  readonly total = cartTotal;

  readonly lang = this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';

  readonly freeDeliveryThreshold = FREE_DELIVERY_THRESHOLD;

  readonly remaining = computed(() =>
    Math.max(0, FREE_DELIVERY_THRESHOLD - this.total()),
  );

  readonly freeDeliveryUnlocked = computed(
    () => this.total() >= FREE_DELIVERY_THRESHOLD,
  );

  readonly progressPct = computed(() =>
    Math.min(100, (this.total() / FREE_DELIVERY_THRESHOLD) * 100),
  );

  // Focus management: element to return focus to after drawer closes.
  private triggerEl: HTMLElement | null = null;

  // Drawer panel ref for focus trap
  readonly panelRef = viewChild<ElementRef<HTMLElement>>('drawerPanel');

  constructor() {
    afterNextRender(() => {
      document.addEventListener('keydown', this.onKeydown);
    });
  }

  ngOnDestroy(): void {
    document.removeEventListener('keydown', this.onKeydown);
  }

  open(trigger?: HTMLElement): void {
    this.triggerEl = trigger ?? null;
    this.drawer.open();
    // Move focus to the drawer after render
    queueMicrotask(() => {
      this.panelRef()?.nativeElement?.focus();
    });
  }

  close(): void {
    this.drawer.close();
    this.triggerEl?.focus();
    this.triggerEl = null;
  }

  remove(sku: string): void {
    removeFromCart(sku);
  }

  decrease(sku: string, qty: number): void {
    updateCartQuantity(sku, qty - 1);
  }

  increase(sku: string, qty: number): void {
    updateCartQuantity(sku, qty + 1);
  }

  private readonly onKeydown = (e: KeyboardEvent) => {
    if (!this.isOpen()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.close();
    }
    // Basic focus trap: keep focus inside the drawer panel
    if (e.key === 'Tab') {
      const panel = this.panelRef()?.nativeElement;
      if (!panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };
}
