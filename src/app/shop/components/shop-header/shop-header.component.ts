import { ChangeDetectionStrategy, Component, afterNextRender, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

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
    // Cart count will be hydrated from the cart signal store in a later prompt.
    // afterNextRender keeps this safe under SSR.
    afterNextRender(() => {
      this.cartCount.set(0);
    });
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }
}
