import { ChangeDetectionStrategy, Component, afterNextRender, effect, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslateModule } from '@ngx-translate/core';
import { cartCount, loadCartFromStorage } from '../../store/cart.store';
import { ShopAuthService, isShopLoggedIn } from '../../services/shop-auth.service';
import { ShopApiService, ShopCategory } from '../../services/shop-api.service';

@Component({
  selector: 'app-shop-header',
  standalone: true,
  imports: [RouterLink, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-header.component.html',
  styleUrls: ['./shop-header.component.scss'],
})
export class ShopHeaderComponent {
  private readonly shopAuth = inject(ShopAuthService);
  private readonly api = inject(ShopApiService);
  private readonly router = inject(Router);

  readonly lang = signal<string>('hy');
  readonly cartCount = signal(0);
  readonly mobileMenuOpen = signal(false);
  readonly searchOpen = signal(false);
  readonly searchQuery = signal('');
  readonly isLoggedIn = signal(false);

  readonly categories = toSignal(this.api.getCategories('hy'), {
    initialValue: [] as ShopCategory[],
  });

  constructor() {
    // Determine lang from URL segment
    const urlLang = this.router.url.split('/')[1];
    if (urlLang === 'en' || urlLang === 'ru') {
      this.lang.set(urlLang);
    }

    afterNextRender(() => {
      loadCartFromStorage();
      this.shopAuth.loadFromStorage();
      this.cartCount.set(cartCount());
      this.isLoggedIn.set(isShopLoggedIn());
      const seg = this.router.url.split('/')[1];
      if (seg === 'en' || seg === 'ru' || seg === 'hy') {
        this.lang.set(seg as 'hy' | 'en' | 'ru');
        // Re-fetch categories in correct lang after hydration
      }
    });

    effect(() => {
      this.cartCount.set(cartCount());
      this.isLoggedIn.set(isShopLoggedIn());
    });
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  openSearch(): void {
    this.searchOpen.set(true);
  }

  closeSearch(): void {
    this.searchOpen.set(false);
    this.searchQuery.set('');
  }

  submitSearch(): void {
    const q = this.searchQuery().trim();
    if (!q) return;
    this.closeSearch();
    // Dedicated search page: renders the catalog with no category filter
    // and lets the catalog read `q` from the URL.
    this.router.navigate(['/', this.lang(), 'shop', 'search'], {
      queryParams: { q },
    });
  }
}
