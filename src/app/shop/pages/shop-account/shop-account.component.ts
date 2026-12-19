import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import {
  ShopAuthService,
  ShopOrderSummary,
  isShopLoggedIn,
  shopCustomer,
} from '../../services/shop-auth.service';

type View = 'sign-in' | 'code-input' | 'profile' | 'orders' | 'order-detail';

@Component({
  selector: 'app-shop-account',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-account.component.html',
  styleUrls: ['./shop-account.component.scss'],
})
export class ShopAccountComponent {
  private readonly auth = inject(ShopAuthService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly meta = inject(Meta);
  private readonly titleSvc = inject(Title);

  readonly isLoggedIn = isShopLoggedIn;
  readonly customer = shopCustomer;
  readonly lang = computed(() => this.route.snapshot.paramMap.get('lang') ?? 'hy');

  readonly view = signal<View>('sign-in');
  readonly orders = signal<ShopOrderSummary[]>([]);
  readonly selectedOrder = signal<ShopOrderSummary | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly codeEmail = signal('');
  readonly resendCooldown = signal(0);

  readonly emailForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
  });

  readonly codeForm = this.fb.group({
    code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
  });

  readonly profileForm = this.fb.group({
    firstName: [''],
    lastName: [''],
    phone: [''],
  });

  constructor() {
    // Private surface — account pages must never be indexed. Setting the
    // meta tag in the constructor ensures it is present in SSR output too.
    this.meta.updateTag({ name: 'robots', content: 'noindex,nofollow' });
    this.titleSvc.setTitle('My Account | Clozzet Shop');

    afterNextRender(() => {
      this.auth.loadFromStorage();
      if (isShopLoggedIn()) {
        this.enterAccount();
      }
    });
  }

  private enterAccount(): void {
    const url = this.route.snapshot.url.map(s => s.path).join('/');
    if (url.includes('orders')) {
      this.view.set('orders');
      this.loadOrders();
    } else {
      this.view.set('profile');
      const c = shopCustomer();
      if (c) {
        this.profileForm.patchValue({
          firstName: c.firstName ?? '',
          lastName: c.lastName ?? '',
          phone: c.phone ?? '',
        });
      }
    }
  }

  requestCode(): void {
    if (this.emailForm.invalid) return;
    const email = this.emailForm.value.email!;
    this.loading.set(true);
    this.error.set('');
    this.auth.requestEmailCode(email, this.lang()).subscribe({
      next: () => {
        this.codeEmail.set(email);
        this.view.set('code-input');
        this.loading.set(false);
        this.startResendTimer();
      },
      error: () => {
        this.error.set('shop.account.codeSendError');
        this.loading.set(false);
      },
    });
  }

  verifyCode(): void {
    if (this.codeForm.invalid) return;
    this.loading.set(true);
    this.error.set('');
    this.auth.verifyEmailCode(this.codeEmail(), this.codeForm.value.code!).subscribe({
      next: () => {
        this.loading.set(false);
        this.enterAccount();
      },
      error: (err) => {
        const msg = err?.error?.message;
        if (msg === 'Too many attempts') {
          this.error.set('shop.account.tooManyAttempts');
        } else {
          this.error.set('shop.account.invalidCode');
        }
        this.loading.set(false);
      },
    });
  }

  resendCode(): void {
    if (this.resendCooldown() > 0) return;
    this.auth.requestEmailCode(this.codeEmail(), this.lang()).subscribe({
      next: () => this.startResendTimer(),
      error: () => {},
    });
  }

  private startResendTimer(): void {
    this.resendCooldown.set(60);
    if (!isPlatformBrowser(this.platformId)) return;
    const tick = setInterval(() => {
      const v = this.resendCooldown();
      if (v <= 1) { clearInterval(tick); this.resendCooldown.set(0); }
      else this.resendCooldown.update(n => n - 1);
    }, 1000);
  }

  saveProfile(): void {
    if (this.profileForm.invalid) return;
    this.loading.set(true);
    this.auth.updateProfile({
      firstName: this.profileForm.value.firstName ?? undefined,
      lastName: this.profileForm.value.lastName ?? undefined,
      phone: this.profileForm.value.phone ?? undefined,
    }).subscribe({
      next: () => this.loading.set(false),
      error: () => this.loading.set(false),
    });
  }

  loadOrders(): void {
    this.loading.set(true);
    this.auth.getOrders().subscribe({
      next: (list) => { this.orders.set(list); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  viewOrder(order: ShopOrderSummary): void {
    this.selectedOrder.set(order);
    this.view.set('order-detail');
  }

  backToOrders(): void {
    this.selectedOrder.set(null);
    this.view.set('orders');
  }

  signOut(): void {
    this.auth.logout();
    this.view.set('sign-in');
    this.emailForm.reset();
    this.codeForm.reset();
  }

  backToSignIn(): void {
    this.view.set('sign-in');
    this.error.set('');
  }

  goToOrders(): void {
    this.view.set('orders');
    if (this.orders().length === 0) this.loadOrders();
  }

  goToProfile(): void {
    this.view.set('profile');
  }

  orderStatusClass(status: string): string {
    const map: Record<string, string> = {
      new: 'status-new', payment_pending: 'status-pending', paid: 'status-paid',
      processing: 'status-processing', shipped: 'status-shipped',
      delivered: 'status-delivered', cancelled: 'status-cancelled', refunded: 'status-refunded',
    };
    return map[status] ?? '';
  }
}
