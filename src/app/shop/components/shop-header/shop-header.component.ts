import { ChangeDetectionStrategy, Component, afterNextRender, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { cartCount, loadCartFromStorage } from '../../store/cart.store';
import { ShopAuthService, isShopLoggedIn } from '../../services/shop-auth.service';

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

  readonly cartCount = signal(0);
  readonly mobileMenuOpen = signal(false);
  readonly currentLang = signal<'hy' | 'en' | 'ru'>('hy');
  // SSR always renders guest state; hydrated after afterNextRender
  readonly isLoggedIn = signal(false);

  constructor() {
    afterNextRender(() => {
      loadCartFromStorage();
      this.shopAuth.loadFromStorage();
      this.cartCount.set(cartCount());
      this.isLoggedIn.set(isShopLoggedIn());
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
}
