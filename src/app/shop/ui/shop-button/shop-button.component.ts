import { ChangeDetectionStrategy, Component, HostBinding, input } from '@angular/core';

/**
 * Button primitive for the shop. Use as attribute on a native <button>:
 *
 *   <button appShopBtn>Add to cart</button>
 *   <button appShopBtn variant="secondary">Cancel</button>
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
        height: var(--btn-h, 54px);
        padding: 0 var(--btn-px, 28px);
        border: none;
        cursor: pointer;
        font-family: var(--font-stack);
        font-size: var(--btn-fs, 15px);
        font-weight: var(--btn-fw, 500);
        border-radius: var(--btn-radius, 2px);
        transition:
          background 160ms var(--ease-out),
          color 160ms var(--ease-out),
          transform 160ms var(--ease-out);
        white-space: nowrap;
        text-decoration: none;
      }

      /* Primary (default): ink bg, bg-color text */
      :host,
      :host([variant='primary']) {
        background: var(--c-ink);
        color: var(--c-bg);
        border: none;
      }
      @media (hover: hover) and (pointer: fine) {
        :host:hover,
        :host([variant='primary']):hover {
          background: var(--c-accent);
        }
      }

      /* Secondary: transparent, 1px ink border */
      :host([variant='secondary']) {
        background: transparent;
        color: var(--c-ink);
        border: 1px solid var(--c-ink);
      }
      @media (hover: hover) and (pointer: fine) {
        :host([variant='secondary']):hover {
          background: var(--c-ink);
          color: var(--c-bg);
        }
      }

      :host(:active) { transform: scale(.97); }

      :host(:focus-visible) {
        outline: var(--focus-ring);
        outline-offset: 2px;
      }

      :host([disabled]),
      :host(:disabled) {
        opacity: .45;
        cursor: not-allowed;
        pointer-events: none;
      }
    `,
  ],
})
export class ShopButtonComponent {
  readonly variant = input<'primary' | 'secondary'>('primary');

  @HostBinding('attr.variant') get variantAttr(): string {
    return this.variant();
  }
}
