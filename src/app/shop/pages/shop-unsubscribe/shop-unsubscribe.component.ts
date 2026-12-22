import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ShopApiService } from '../../services/shop-api.service';

@Component({
  selector: 'app-shop-unsubscribe',
  standalone: true,
  imports: [RouterLink, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="unsub">
      <div class="unsub-card">
        @switch (state()) {
          @case ('working') {
            <p class="unsub-text">{{ 'shop.unsubscribe.working' | translate }}</p>
          }
          @case ('done') {
            <h1 class="unsub-title">{{ 'shop.unsubscribe.doneTitle' | translate }}</h1>
            <p class="unsub-text">{{ 'shop.unsubscribe.doneText' | translate }}</p>
          }
          @default {
            <h1 class="unsub-title">{{ 'shop.unsubscribe.errorTitle' | translate }}</h1>
            <p class="unsub-text">{{ 'shop.unsubscribe.errorText' | translate }}</p>
          }
        }
        <a class="unsub-btn" [routerLink]="['/', lang, 'shop']">{{ 'shop.cart.continueShopping' | translate }}</a>
      </div>
    </section>
  `,
  styles: [`
    @use '../../styles/shared' as s;
    .unsub { max-width: calc(var(--max-w) + 2 * var(--pad-x)); margin: 0 auto; padding: clamp(40px, 8vw, 96px) var(--pad-x) 0; }
    .unsub-card { max-width: 520px; margin: 0 auto; padding: 40px 32px; border: 1px solid var(--c-line); border-radius: 20px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 14px; }
    .unsub-title { margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.02em; }
    .unsub-text { margin: 0; color: var(--c-muted); font-size: 15px; line-height: 1.6; }
    .unsub-btn { @include s.btn-primary; & { margin-top: 8px; border-radius: 12px; } }
  `],
})
export class ShopUnsubscribeComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ShopApiService);
  private titleSvc = inject(Title);
  private meta = inject(Meta);
  private i18n = inject(TranslateService);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly lang = this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';
  readonly state = signal<'working' | 'done' | 'error'>('working');

  ngOnInit(): void {
    this.titleSvc.setTitle(this.i18n.instant('shop.unsubscribe.doneTitle') + ' — Clozzet');
    this.meta.updateTag({ name: 'robots', content: 'noindex,nofollow' });
    // Only unsubscribe in the browser: link scanners that fetch the page
    // server-side must not unsubscribe people by accident.
    if (!this.isBrowser) return;
    const token = this.route.snapshot.queryParamMap.get('token') ?? '';
    if (!token || token === 'test') {
      this.state.set(token === 'test' ? 'done' : 'error');
      return;
    }
    this.api.unsubscribeNewsletter(token).subscribe({
      next: () => this.state.set('done'),
      error: () => this.state.set('error'),
    });
  }
}
