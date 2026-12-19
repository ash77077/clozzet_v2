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
    // Format as "12 500 ֏" — regular space as thousands separator per design spec.
    const n = Math.round(Number(this.amount()) || 0);
    const num = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    if (n < 0) return `-${num} ֏`;
    return `${num} ֏`;
  });
}
