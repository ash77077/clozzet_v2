import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ShopHeaderComponent } from '../components/shop-header/shop-header.component';
import { ShopFooterComponent } from '../components/shop-footer/shop-footer.component';

@Component({
  selector: 'app-shop-layout',
  standalone: true,
  imports: [RouterOutlet, ShopHeaderComponent, ShopFooterComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shop-layout">
      <app-shop-header />
      <main class="shop-main">
        <router-outlet />
      </main>
      <app-shop-footer />
    </div>
  `,
  styleUrls: ['./shop-layout.component.scss'],
})
export class ShopLayoutComponent {}
