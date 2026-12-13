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
    const raw = new Intl.NumberFormat('hy-AM').format(this.amount());
    // Replace any whitespace-class separator the locale may insert with a plain space.
    const num = raw.replace(/[     ⁠]/g, ' ');
    return `${num} ֏`;
  });
}
