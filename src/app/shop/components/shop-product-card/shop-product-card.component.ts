import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import { TranslateModule } from '@ngx-translate/core';
import { ShopProductCard } from '../../services/shop-api.service';
import { ShopPriceComponent } from '../../ui/shop-price/shop-price.component';
import { loc } from '../../utils/localize';

type Availability =
  | { type: 'in_stock' }
  | { type: 'few'; count: number }
  | { type: 'made_to_order' }
  | { type: 'sold_out' };

@Component({
  selector: 'app-shop-product-card',
  standalone: true,
  imports: [RouterLink, NgOptimizedImage, TranslateModule, ShopPriceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-product-card.component.html',
  styleUrls: ['./shop-product-card.component.scss'],
})
export class ShopProductCardComponent {
  readonly product = input.required<ShopProductCard>();
  readonly lang = input<string>('hy');
  readonly categorySlug = input<string>('');
  readonly priority = input<boolean>(false);

  readonly productName = computed(() => loc(this.product().name, this.lang()));
  readonly productSlug = computed(() => loc(this.product().slug, this.lang()));
  readonly primaryImage = computed(() => this.product().colors[0]?.images[0]);
  readonly secondImage = computed(() => this.product().colors[0]?.images[1]);
  readonly swatches = computed(() => this.product().colors.slice(0, 5));
  readonly extraSwatches = computed(() =>
    Math.max(0, this.product().colors.length - 5),
  );

  readonly availability = computed<Availability | null>(() => {
    const variants = this.product().variants ?? [];
    const activeVariants = variants.filter(v => v.isActive);
    if (!activeVariants.length) return null;
    const inStockCount = activeVariants.filter(v => v.stock > 0).length;
    if (inStockCount > 0 && inStockCount <= 3) {
      return { type: 'few', count: inStockCount };
    }
    if (inStockCount > 3) return { type: 'in_stock' };
    const mto = activeVariants.some(v => v.whenOutOfStock === 'made_to_order');
    if (mto) return { type: 'made_to_order' };
    return { type: 'sold_out' };
  });

  readonly fewCount = computed(() => {
    const a = this.availability();
    return a && a.type === 'few' ? a.count : 0;
  });
}
