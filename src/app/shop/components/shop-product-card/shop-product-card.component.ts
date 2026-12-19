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
  imports: [RouterLink, TranslateModule, ShopPriceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-product-card.component.html',
  styleUrls: ['./shop-product-card.component.scss'],
})
export class ShopProductCardComponent {
  readonly product = input.required<ShopProductCard>();
  readonly lang = input<string>('hy');
  readonly categorySlug = input<string>('');
  readonly priority = input<boolean>(false);
  readonly madeToOrderDays = input<number>(14);

  readonly productName = computed(() => this.product().name);
  readonly productSlug = computed(() => loc(this.product().slug as any, this.lang()));
  /**
   * The product's OWN category slug (sent by the API) wins over the page's
   * category, so cards on /catalog, search and home never link to an empty
   * or wrong category segment.
   */
  readonly linkCategorySlug = computed(
    () => loc(this.product().categorySlug as any, this.lang()) || this.categorySlug() || 'catalog',
  );
  readonly productUrl = computed(() =>
    ['/', this.lang(), 'shop', this.linkCategorySlug(), this.productSlug()],
  );
  readonly primaryImage = computed(() => this.product().previewImage);
  readonly secondImage = computed(() => this.product().colors[1]?.image);
  readonly swatches = computed(() => this.product().colors.slice(0, 5));
  readonly extraSwatches = computed(() =>
    Math.max(0, this.product().colors.length - 5),
  );

  /**
   * Card-level availability derived from each active variant's own
   * `availability` field (source of truth from the backend).
   *
   * Priority: if any active variant is in_stock → use the in-stock bucket
   * (few/in_stock based on how many variants are actually stocked).
   * Otherwise, if any active variant is made_to_order → made_to_order.
   * Otherwise → sold_out.
   *
   * This keeps the badge in sync with checkout, which also enforces
   * availability per-variant.
   */
  readonly availability = computed<Availability | null>(() => {
    const variants = this.product().variants ?? [];
    const activeVariants = variants.filter(v => v.isActive);
    if (!activeVariants.length) return null;

    const inStockVariants = activeVariants.filter(
      v => v.availability === 'in_stock',
    );
    if (inStockVariants.length > 0) {
      // Few-left heuristic uses the raw stock count on in-stock variants.
      const units = inStockVariants.reduce((sum, v) => sum + (v.stock || 0), 0);
      if (units > 0 && units <= 3) return { type: 'few', count: units };
      return { type: 'in_stock' };
    }

    const mto = activeVariants.some(v => v.availability === 'made_to_order');
    if (mto) return { type: 'made_to_order' };

    return { type: 'sold_out' };
  });

  readonly fewCount = computed(() => {
    const a = this.availability();
    return a && a.type === 'few' ? a.count : 0;
  });
}
