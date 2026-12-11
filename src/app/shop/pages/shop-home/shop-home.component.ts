import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-shop-home',
  standalone: true,
  imports: [TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="shop-home-hero">
      <h1 class="shop-home-h1">{{ 'shop.home.hero.title' | translate }}</h1>
      <a href="#" class="shop-home-cta">{{ 'shop.home.hero.cta' | translate }}</a>
    </section>
  `,
  styles: [
    `
      .shop-home-hero {
        min-height: 60vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 80px 24px;
      }
      .shop-home-h1 {
        font-family: 'Noto Serif Display', 'Noto Serif', serif;
        font-size: clamp(40px, 8vw, 88px);
        font-weight: 400;
        font-style: italic;
        letter-spacing: -0.03em;
        color: var(--shop-ink);
        text-wrap: balance;
        margin-bottom: 32px;
      }
      .shop-home-cta {
        display: inline-block;
        background: var(--shop-tuf);
        color: var(--shop-on-tuf);
        padding: 14px 32px;
        font-size: 15px;
        font-weight: 500;
        text-decoration: none;
        border-radius: 0;
        transition: background 150ms;
      }
      @media (hover: hover) and (pointer: fine) {
        .shop-home-cta:hover {
          background: var(--shop-tuf-dark);
        }
      }
      .shop-home-cta:active {
        transform: scale(0.97);
      }
    `,
  ],
})
export class ShopHomeComponent {}
