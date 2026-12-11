import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-shop-price',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="shop-price-value">{{ formatted() }}</span>`,
  styles: [
    `
      .shop-price-value {
        font-variant-numeric: tabular-nums;
      }
    `,
  ],
})
export class ShopPriceComponent {
  readonly amount = input.required<number>();

  readonly formatted = computed(() =>
    `${new Intl.NumberFormat('hy-AM').format(this.amount())} ֏`
  );
}
