import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ShopHeaderComponent } from '../components/shop-header/shop-header.component';
import { ShopFooterComponent } from '../components/shop-footer/shop-footer.component';
import { ShopBagDrawerComponent } from '../components/shop-bag-drawer/shop-bag-drawer.component';

@Component({
  selector: 'app-shop-layout',
  standalone: true,
  imports: [RouterOutlet, TranslateModule, ShopHeaderComponent, ShopFooterComponent, ShopBagDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shop-layout">
      <!-- Skip link: visually hidden until focused via Tab. Lets keyboard
           users jump past the header/nav straight into page content. -->
      <a href="#shop-main-content" class="skip-link">{{ 'shop.a11y.skipToContent' | translate }}</a>
      <app-shop-header />
      <main id="shop-main-content" class="shop-main" tabindex="-1">
        <router-outlet />
      </main>
      <app-shop-footer />
      <!-- Bag drawer: rendered at layout level so it overlays all pages -->
      <app-shop-bag-drawer />
    </div>
  `,
  styleUrls: ['./shop-layout.component.scss'],
})
export class ShopLayoutComponent {}
