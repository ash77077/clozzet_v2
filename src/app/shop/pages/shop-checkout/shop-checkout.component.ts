import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  PLATFORM_ID,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { HttpErrorResponse } from '@angular/common/http';

import {
  cartItems,
  CartItem,
  cartCount,
  cartHydrated,
  loadCartFromStorage,
} from '../../store/cart.store';
import { loc } from '../../utils/localize';
import { ShopPriceComponent } from '../../ui/shop-price/shop-price.component';
import {
  CartQuoteResponse,
  QuoteLineResult,
  ShopApiService,
  ShopPublicSettings,
} from '../../services/shop-api.service';
import { toSignal } from '@angular/core/rxjs-interop';

type DeliveryMethod = 'courier_yerevan' | 'haypost' | 'pickup';

interface DeliveryOption {
  value: DeliveryMethod;
  labelKey: string;
}

interface Marz {
  value: string;
  label: string;
}

@Component({
  selector: 'app-shop-checkout',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    TranslateModule,
    ShopPriceComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-checkout.component.html',
  styleUrls: ['./shop-checkout.component.scss'],
})
export class ShopCheckoutComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private api = inject(ShopApiService);
  private platformId = inject(PLATFORM_ID);
  private meta = inject(Meta);
  private titleSvc = inject(Title);

  readonly lang = this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';

  readonly cartItems = cartItems;
  readonly cartCount = cartCount;
  readonly loc = loc;

  readonly deliveryOptions: DeliveryOption[] = [
    { value: 'courier_yerevan', labelKey: 'shop.checkout.deliveryCourier' },
    { value: 'haypost', labelKey: 'shop.checkout.deliveryHaypost' },
    { value: 'pickup', labelKey: 'shop.checkout.deliveryPickup' },
  ];

  readonly armenianMarzes: Marz[] = [
    { value: 'yerevan', label: 'shop.marzes.yerevan' },
    { value: 'aragatsotn', label: 'shop.marzes.aragatsotn' },
    { value: 'ararat', label: 'shop.marzes.ararat' },
    { value: 'armavir', label: 'shop.marzes.armavir' },
    { value: 'gegharkunik', label: 'shop.marzes.gegharkunik' },
    { value: 'kotayk', label: 'shop.marzes.kotayk' },
    { value: 'lori', label: 'shop.marzes.lori' },
    { value: 'shirak', label: 'shop.marzes.shirak' },
    { value: 'syunik', label: 'shop.marzes.syunik' },
    { value: 'tavush', label: 'shop.marzes.tavush' },
    { value: 'vayots_dzor', label: 'shop.marzes.vayots_dzor' },
  ];

  /**
   * The phone control stores only the 8 digits that follow the fixed `+374`
   * prefix. We rebuild the full `+374XXXXXXXX` value in `submit()` before
   * sending it to the backend.
   */
  readonly form = this.fb.nonNullable.group({
    firstName: ['', [Validators.required, Validators.minLength(1)]],
    lastName: ['', [Validators.required, Validators.minLength(1)]],
    phone: [
      '',
      [Validators.required, Validators.pattern(/^\d{8}$/)],
    ],
    email: ['', [Validators.required, Validators.email]],
    deliveryMethod: ['courier_yerevan' as DeliveryMethod, Validators.required],
    region: [''],
    address: [''],
    city: [''],
  });

  /**
   * Google / Apple OAuth isn't live yet (ACBA + OAuth credentials pending).
   * Keeping this as a signal lets us flip it on without touching the
   * template once the integration is ready.
   */
  readonly googleSignInEnabled = signal(false);

  readonly settings = toSignal<ShopPublicSettings | null, ShopPublicSettings | null>(
    this.api.getPublicSettings(),
    { initialValue: null },
  );

  readonly deliveryMethod = signal<DeliveryMethod>('courier_yerevan');
  readonly promoCode = signal<string>('');
  readonly quote = signal<CartQuoteResponse | null>(null);
  readonly quoteLoading = signal(false);
  readonly submitting = signal(false);
  readonly lineErrors = signal<Record<string, string>>({});
  readonly submitError = signal<string>('');
  /** `true` once we've attempted to rehydrate the cart from localStorage. */
  readonly hydrated = cartHydrated;

  readonly hasMadeToOrder = computed(() => {
    const q = this.quote();
    if (!q) return false;
    return q.lines.some((l) => !l.error && l.fulfilment === 'made_to_order');
  });

  readonly hasQuoteErrors = computed(() => {
    const q = this.quote();
    if (!q) return false;
    return q.lines.some((l) => !!l.error) || q.subtotal === 0;
  });

  readonly brokenLines = computed(() => {
    const q = this.quote();
    if (!q) return [];
    return q.lines.filter((l) => !!l.error);
  });

  constructor() {
    // Direct loads of /checkout can arrive before the header runs its own
    // `loadCartFromStorage` inside afterNextRender. Run it ourselves and
    // only decide what to do after hydration so a hard refresh doesn't
    // bounce to /cart with a still-empty in-memory signal.
    afterNextRender(() => {
      loadCartFromStorage();
    });

    // Redirect only after hydration finishes AND the cart is still empty.
    effect(() => {
      if (!this.hydrated()) return;
      if (!isPlatformBrowser(this.platformId)) return;
      if (!this.cartItems().length) {
        void this.router.navigate(['/', this.lang, 'shop', 'cart']);
        return;
      }
      // We only need to run the quote once per hydration — runQuote is
      // idempotent for a given deliveryMethod/promoCode so this is cheap.
      if (!this.quote()) {
        this.runQuote();
      }
    });
  }

  ngOnInit(): void {
    // Private surface — crawlers should never index a checkout page.
    this.meta.updateTag({ name: 'robots', content: 'noindex,nofollow' });
    this.titleSvc.setTitle('Checkout | Clozzet Shop');
  }

  onDeliveryChange(value: DeliveryMethod): void {
    this.form.controls.deliveryMethod.setValue(value);
    this.deliveryMethod.set(value);
    if (value === 'pickup') {
      this.form.controls.region.setValue('');
      this.form.controls.address.setValue('');
      this.form.controls.city.setValue('');
    }
    this.runQuote();
  }

  applyPromo(): void {
    this.runQuote();
  }

  runQuote(): void {
    const items = this.cartItems();
    if (!items.length) return;
    const body = {
      lines: items.map((i) => ({ sku: i.sku, quantity: i.quantity })),
      promoCode: this.promoCode().trim() || undefined,
      deliveryMethod: this.deliveryMethod(),
      lang: this.lang,
    };
    this.quoteLoading.set(true);
    this.api.quoteCart(body).subscribe({
      next: (res) => {
        this.quote.set(res);
        const errs: Record<string, string> = {};
        res.lines.forEach((l: QuoteLineResult) => {
          if (l.error) errs[l.sku] = `shop.checkout.lineErrors.${l.error}`;
        });
        this.lineErrors.set(errs);
        this.quoteLoading.set(false);
      },
      error: () => {
        this.quoteLoading.set(false);
      },
    });
  }

  submit(): void {
    this.submitError.set('');
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      if (isPlatformBrowser(this.platformId)) {
        queueMicrotask(() => {
          const el = document.querySelector('.form-field.invalid input');
          if (el instanceof HTMLElement) el.focus();
        });
      }
      return;
    }

    const items = this.cartItems();
    if (!items.length) {
      void this.router.navigate(['/', this.lang, 'shop', 'cart']);
      return;
    }

    const v = this.form.getRawValue();
    this.submitting.set(true);

    this.api
      .createOrder({
        lines: items.map((i) => ({ sku: i.sku, quantity: i.quantity })),
        contact: {
          firstName: v.firstName.trim(),
          lastName: v.lastName.trim(),
          // Phone input stores just the 8 local digits; prepend +374 here.
          phone: `+374${v.phone.trim()}`,
          email: v.email.trim(),
        },
        delivery: {
          method: v.deliveryMethod,
          region: v.region || undefined,
          address: v.address || undefined,
          city: v.city || undefined,
        },
        promoCode: this.promoCode().trim() || undefined,
        lang: this.lang,
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          // The mock payment provider returns a relative URL on the same
          // Angular origin, so we route in-app. Future ACBA vPOS URLs will
          // require a full-window redirect.
          void this.router.navigate(
            ['/', this.lang, 'shop', 'order', res.orderNumber],
            {
              queryParams: { token: res.accessToken, payment: 'pending' },
            },
          );
        },
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          const body = err.error;
          if (body?.lineErrors && Array.isArray(body.lineErrors)) {
            const errs: Record<string, string> = {};
            for (const e of body.lineErrors) {
              errs[e.sku] = `shop.checkout.lineErrors.${e.error}`;
            }
            this.lineErrors.set(errs);
            this.submitError.set('shop.checkout.errors.lines');
          } else if (body?.promoError) {
            this.submitError.set(
              `shop.checkout.promoErrors.${body.promoError}`,
            );
          } else {
            this.submitError.set('shop.checkout.errors.generic');
          }
          this.runQuote();
        },
      });
  }

  onPromoInput(value: string): void {
    this.promoCode.set(value);
  }

  deliveryPriceFor(method: DeliveryMethod): number | null {
    const s = this.settings();
    if (!s) return null;
    if (method === 'pickup') return 0;
    return s.deliveryPrices[method] ?? null;
  }

  formatAmt(amount: number): string {
    return `${String(Math.round(Number(amount) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ֏`;
  }

  trackBySku(_: number, item: CartItem): string {
    return item.sku;
  }

  fieldInvalid(name: string): boolean {
    const c = this.form.get(name);
    return !!(c && c.invalid && c.touched);
  }
}
