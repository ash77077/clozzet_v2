import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { TranslateModule } from '@ngx-translate/core';
import { catchError, map, of } from 'rxjs';
import { TranslationService } from '../../services/translation.service';
import { ShopApiService } from '../../shop/services/shop-api.service';

interface ShowcaseItem {
  url: string;
  alt: string;
}

/** Local photos used when the shop has no product photos yet. */
const FALLBACK_SHOWCASE: ShowcaseItem[] = [
  { url: 'assets/landing-pics/img-4410@2x.jpg', alt: '' },
  { url: 'assets/landing-pics/img-4403@2x.jpg', alt: '' },
  { url: 'assets/landing-pics/img-4406@2x.jpg', alt: '' },
];

/**
 * Root landing page: a diagonal split between the B2C shop (left) and the
 * corporate / B2B site (right). Hovering a side widens it; on phones the two
 * sides stack with a diagonal edge between them.
 */
@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss'],
})
export class LandingComponent {
  private readonly i18n = inject(TranslationService);
  private readonly shopApi = inject(ShopApiService);
  private readonly destroyRef = inject(DestroyRef);

  /** Which side the pointer is on — drives the widening animation. */
  readonly focus = signal<'none' | 'shop' | 'corp'>('none');

  readonly lang = signal(this.i18n.getCurrentLanguage());
  /** Translations use en/am; URLs use en/hy. */
  readonly urlLang = computed(() => (this.lang() === 'am' ? 'hy' : 'en'));
  readonly shopUrl = computed(() => ['/', this.urlLang(), 'shop']);
  readonly corpUrl = computed(() => ['/', this.urlLang(), 'corporate']);

  /** Up to three of the newest shop products, with local photos as fallback. */
  readonly showcase = toSignal(
    this.shopApi.getProducts({ lang: 'hy', sort: 'newest', limit: 6 }).pipe(
      map((res) =>
        res.items
          .map((p) => ({ url: p.previewImage?.url ?? '', alt: p.name }))
          .filter((i) => !!i.url)
          .slice(0, 3),
      ),
      map((items) => (items.length >= 3 ? items : [...items, ...FALLBACK_SHOWCASE].slice(0, 3))),
      catchError(() => of(FALLBACK_SHOWCASE)),
    ),
    { initialValue: FALLBACK_SHOWCASE },
  );

  /** Doubled list so the vertical marquee loops without a visible jump. */
  readonly showcaseLoop = computed(() => [...this.showcase(), ...this.showcase()]);

  constructor() {
    this.i18n.langChange$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((l) => this.lang.set(l));
  }

  setLang(l: 'en' | 'am'): void {
    this.i18n.switchLanguage(l);
  }
}
