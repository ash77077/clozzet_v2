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

  readonly formatted = computed(() => {
    // Normalize thousand-separator to narrow no-break space (U+202F) so the
    // price reads consistently as «18 900 ֏» across environments.
    const num = new Intl.NumberFormat('hy-AM').format(this.amount())
      .replace(/[    ]/g, ' ');
    return `${num} ֏`;
  });
}
