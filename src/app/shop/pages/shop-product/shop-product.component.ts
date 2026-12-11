import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-shop-product',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shop-placeholder">
      <h2>{{ 'shop.product.description' | translate }}</h2>
    </div>
  `,
  styles: [
    `
      .shop-placeholder {
        padding: 80px 24px;
        max-width: 1440px;
        margin: 0 auto;
      }
      h2 {
        font-family: 'Noto Serif Display', 'Noto Serif', serif;
        font-size: 40px;
        font-weight: 400;
      }
    `,
  ],
})
export class ShopProductComponent {}
