import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslateModule } from '@ngx-translate/core';
import { Title, Meta } from '@angular/platform-browser';
import { map } from 'rxjs/operators';
import {
  ShopApiService,
  ShopBanner,
  ShopCategory,
  ShopProductCard,
  ShopPublicSettings,
} from '../../services/shop-api.service';
import { ShopProductCardComponent } from '../../components/shop-product-card/shop-product-card.component';
import { loc } from '../../utils/localize';

interface HeadlineSegment {
  text: string;
  italic: boolean;
}

@Component({
  selector: 'app-shop-home',
  standalone: true,
  imports: [RouterLink, TranslateModule, ShopProductCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-home.component.html',
  styleUrls: ['./shop-home.component.scss'],
})
export class ShopHomeComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ShopApiService);
  private titleSvc = inject(Title);
  private metaSvc = inject(Meta);

  readonly lang = this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';

  readonly heroBanners = toSignal(this.api.getBanners('home_hero'), {
    initialValue: [] as ShopBanner[],
  });
  readonly storyBanners = toSignal(this.api.getBanners('home_story'), {
    initialValue: [] as ShopBanner[],
  });
  readonly categories = toSignal(this.api.getCategories(this.lang), {
    initialValue: [] as ShopCategory[],
  });
  readonly newArrivals = toSignal(
    this.api
      .getProducts({ lang: this.lang, isNew: true, limit: 8 })
      .pipe(map(r => r.items)),
    { initialValue: [] as ShopProductCard[] },
  );
  readonly settings = toSignal<ShopPublicSettings | null>(
    this.api.getPublicSettings(),
    { initialValue: null },
  );

  readonly heroBanner = computed<ShopBanner | null>(
    () => this.heroBanners()[0] ?? null,
  );
  readonly storyBanner = computed<ShopBanner | null>(
    () => this.storyBanners()[0] ?? null,
  );
  readonly firstCategorySlug = computed(() => {
    const first = this.categories()[0];
    return first ? first.slug : '';
  });

  readonly heroHeadline = computed<HeadlineSegment[]>(() => {
    const raw = this.heroBanner()?.title || '';
    if (!raw) return [];
    const parts: HeadlineSegment[] = [];
    const re = /\*([^*]+)\*/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(raw)) !== null) {
      if (m.index > last) {
        parts.push({ text: raw.slice(last, m.index), italic: false });
      }
      parts.push({ text: m[1], italic: true });
      last = m.index + m[0].length;
    }
    if (last < raw.length) {
      parts.push({ text: raw.slice(last), italic: false });
    }
    return parts.length ? parts : [{ text: raw, italic: false }];
  });

  readonly hasHeroBanner = computed(() => !!this.heroBanner());
  readonly showDefaultHero = computed(() => !this.heroBanner()?.title);
  readonly showDefaultStory = computed(() => !this.storyBanner());

  /**
   * Delivery strip threshold.
   * Prefers the live shop setting (`settings().freeDeliveryThreshold`);
   * falls back to 15,000 ֏ so the UI matches checkout even before
   * settings/public resolves.
   */
  readonly freeDeliveryThreshold = computed<number>(
    () => this.settings()?.freeDeliveryThreshold ?? 15000,
  );

  ngOnInit(): void {
    this.titleSvc.setTitle('Shop | Clozzet');
    this.metaSvc.updateTag({
      name: 'description',
      content:
        'Browse custom branded apparel — T-shirts, hoodies, polos and more.',
    });
  }

  readonly loc = loc;

  formatPrice(n: number): string {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ֏';
  }

  /**
   * Amount only (no currency symbol) — the i18n string carries the ֏ sign.
   * Uses hy-AM grouping (space thousands) so the output matches checkout.
   */
  formatAmount(n: number): string {
    return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }
}
