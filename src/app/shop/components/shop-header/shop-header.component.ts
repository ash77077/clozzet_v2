import { ChangeDetectionStrategy, Component, afterNextRender, effect, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { cartCount, loadCartFromStorage } from '../../store/cart.store';

@Component({
  selector: 'app-shop-header',
  standalone: true,
  imports: [RouterLink, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-header.component.html',
  styleUrls: ['./shop-header.component.scss'],
})
export class ShopHeaderComponent {
  readonly cartCount = signal(0);
  readonly mobileMenuOpen = signal(false);
  readonly currentLang = signal<'hy' | 'en' | 'ru'>('hy');

  constructor() {
    // SSR-safe: hydrate cart from localStorage once in the browser, then
    // keep the local count signal in sync with the shared cart store.
    afterNextRender(() => {
      loadCartFromStorage();
      this.cartCount.set(cartCount());
    });

    // Effect runs in this component's injection context, so it is torn down
    // when the header is destroyed. During SSR the computed `cartCount()`
    // returns 0 from an empty signal, which matches initial state.
    effect(() => {
      this.cartCount.set(cartCount());
    });
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}
