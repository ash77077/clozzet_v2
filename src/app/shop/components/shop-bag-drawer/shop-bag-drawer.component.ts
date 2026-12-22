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
import { TranslateModule } from '@ngx-translate/core';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { ShopApiService } from '../../services/shop-api.service';
import { formatAmd } from '../../utils/money';
import { BagDrawerService } from '../../services/bag-drawer.service';
import { ShopPriceComponent } from '../../ui/shop-price/shop-price.component';
import {
  cartItems,
  cartTotal,
  removeFromCart,
  updateCartQuantity,
} from '../../store/cart.store';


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

  readonly lang = this.route.snapshot.paramMap.get('lang') ?? this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';

  /** Threshold comes from the admin settings (same value the cart uses). */
  private readonly settings = toSignal(inject(ShopApiService).getPublicSettings(), { initialValue: null });
  readonly freeDeliveryThreshold = computed(() => this.settings()?.freeDeliveryThreshold ?? 0);

  readonly remaining = computed(() =>
    Math.max(0, this.freeDeliveryThreshold() - this.total()),
  );
  readonly remainingText = computed(() => formatAmd(this.remaining()));

  readonly freeDeliveryUnlocked = computed(
    () => this.freeDeliveryThreshold() > 0 && this.total() >= this.freeDeliveryThreshold(),
  );

  readonly progressPct = computed(() => {
    const t = this.freeDeliveryThreshold();
    return t > 0 ? Math.min(100, (this.total() / t) * 100) : 0;
  });

  // Focus management: element to return focus to after drawer closes.
  private triggerEl: HTMLElement | null = null;
  private listenerAdded = false;

  // Drawer panel ref for focus trap
  readonly panelRef = viewChild<ElementRef<HTMLElement>>('drawerPanel');

  constructor() {
    afterNextRender(() => {
      document.addEventListener('keydown', this.onKeydown);
      this.listenerAdded = true;
    });
  }

  ngOnDestroy(): void {
    if (this.listenerAdded) {
      document.removeEventListener('keydown', this.onKeydown);
    }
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
