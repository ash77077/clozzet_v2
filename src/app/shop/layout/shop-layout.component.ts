import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs/operators';
import { TranslateModule } from '@ngx-translate/core';
import { ShopHeaderComponent } from '../components/shop-header/shop-header.component';
import { ShopFooterComponent } from '../components/shop-footer/shop-footer.component';
import { ShopBagDrawerComponent } from '../components/shop-bag-drawer/shop-bag-drawer.component';

@Component({
  selector: 'app-shop-layout',
  standalone: true,
  imports: [RouterOutlet, TranslateModule, ShopHeaderComponent, ShopFooterComponent, ShopBagDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!--
      Keyed by language: Angular reuses this layout (and the page inside it)
      when only :lang changes, so header, footer and pages would keep the
      category names, slugs and API data of the previous language. Re-creating
      the subtree on a language switch reloads everything in the new language.
    -->
    @for (l of [lang()]; track l) {
    <div class="shop-layout">
      <!-- Skip link: visually hidden until focused via Tab. Lets keyboard
           users jump past the header/nav straight into page content. -->
      <a href="#shop-main-content" class="skip-link">{{ 'shop.a11y.skipToContent' | translate }}</a>
      <app-shop-header />
      <main id="shop-main-content" class="shop-main" tabindex="-1">
        <router-outlet />
      </main>
      <app-shop-footer />
      <!-- Bag drawer: rendered at layout level so it overlays all pages -->
      <app-shop-bag-drawer />
    </div>
    }
  `,
  styleUrls: ['./shop-layout.component.scss'],
})
export class ShopLayoutComponent {
  private readonly route = inject(ActivatedRoute);
  readonly lang = toSignal(this.route.paramMap.pipe(map((p) => p.get('lang') ?? 'hy')), {
    initialValue: this.route.snapshot.paramMap.get('lang') ?? 'hy',
  });
}
