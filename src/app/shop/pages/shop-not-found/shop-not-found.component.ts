import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  RESPONSE_INIT,
  inject,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-shop-not-found',
  standalone: true,
  imports: [RouterLink, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-not-found.component.html',
  styleUrls: ['./shop-not-found.component.scss'],
})
export class ShopNotFoundComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private meta = inject(Meta);
  private titleSvc = inject(Title);
  private i18n = inject(TranslateService);

  readonly lang = this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';

  constructor() {
    // SSR: set real HTTP 404 status so bots don't index the page.
    const responseInit = inject(RESPONSE_INIT, { optional: true });
    if (responseInit) {
      responseInit.status = 404;
    }
  }

  ngOnInit(): void {
    // Use the localized tab title — the key value already contains
    // "— Clozzet" so we don't append the brand a second time here.
    this.titleSvc.setTitle(this.i18n.instant('shop.notFoundPage.tabTitle'));
    this.meta.updateTag({ name: 'robots', content: 'noindex,nofollow' });
  }
}
