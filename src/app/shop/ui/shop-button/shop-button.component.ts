import { ChangeDetectionStrategy, Component, HostBinding, input } from '@angular/core';

/**
 * Button primitive for the shop. Use as attribute on a native <button>:
 *
 *   <button appShopBtn variant="primary">Add to cart</button>
 */
@Component({
  selector: 'button[appShopBtn]',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-content />`,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: none;
        cursor: pointer;
        font-family: 'Inter Tight', 'Noto Sans', sans-serif;
        font-weight: 500;
        transition:
          background var(--shop-transition),
          color var(--shop-transition),
          transform 160ms var(--shop-ease-out);
        border-radius: 0;
        padding: 13px 28px;
        font-size: 15px;
      }
      :host([variant='primary']) {
        background: var(--shop-tuf);
        color: var(--shop-on-tuf);
      }
      :host([variant='dark']) {
        background: var(--shop-ink);
        color: #fff;
      }
      :host([variant='outline']) {
        background: transparent;
        color: var(--shop-ink);
        border: 1.5px solid var(--shop-ink);
      }
      @media (hover: hover) and (pointer: fine) {
        :host([variant='primary']):hover {
          background: var(--shop-tuf-dark);
        }
        :host([variant='dark']):hover {
          background: #333;
        }
      }
      :host(:active) {
        transform: scale(0.97);
      }
      :host(:focus-visible) {
        outline: var(--shop-focus);
        outline-offset: 2px;
      }
    `,
  ],
})
export class ShopButtonComponent {
  readonly variant = input<'primary' | 'dark' | 'outline'>('primary');

  /** Mirror the signal input onto the host attribute so CSS selectors can target it. */
  @HostBinding('attr.variant') get variantAttr(): string {
    return this.variant();
  }
}
