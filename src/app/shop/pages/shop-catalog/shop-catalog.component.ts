import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DOCUMENT } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Title, Meta } from '@angular/platform-browser';
import {
  ShopApiService,
  ShopCategory,
  ShopProductCard,
} from '../../services/shop-api.service';
import { ShopProductCardComponent } from '../../components/shop-product-card/shop-product-card.component';
import { loc } from '../../utils/localize';
import { BASE, setCanonical, setHreflang, setHtmlLang, shopLangToBcp47 } from '../../utils/shop-seo';

type SortKey = 'newest' | 'price_asc' | 'price_desc';

interface AvailableColor {
  key: string;
  hex: string;
  name: string;
}

interface ActiveFilterChip {
  label: string;
  remove: () => void;
}

@Component({
  selector: 'app-shop-catalog',
  standalone: true,
  imports: [TranslateModule, ShopProductCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-catalog.component.html',
  styleUrls: ['./shop-catalog.component.scss'],
})
export class ShopCatalogComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ShopApiService);
  private destroyRef = inject(DestroyRef);
  private titleSvc = inject(Title);
  private metaSvc = inject(Meta);
  private translate = inject(TranslateService);
  private doc = inject(DOCUMENT);

  readonly lang = this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';
  /** Category from the URL. A signal because Angular reuses this component
   *  when only the :categorySlug param changes (e.g. header nav clicks). */
  private readonly categorySlugSig = signal<string>(
    this.route.snapshot.paramMap.get('categorySlug') ?? '',
  );
  get categorySlug(): string { return this.categorySlugSig(); }
  /** `?isNew=true` — the header's "New arrivals" link. */
  readonly isNewOnly = signal<boolean>(
    this.route.snapshot.queryParamMap.get('isNew') === 'true',
  );
  readonly searchQuery = signal<string>('');
  /**
   * `true` when this instance is serving `/:lang/shop/search` (even with no
   * `?q=` yet). Used to decide between "empty query" messaging and the
   * normal catalog view.
   */
  readonly isSearchPage = this.router.url.split('?')[0].endsWith('/shop/search');

  // Filter state (signals)
  readonly selectedSizes = signal<string[]>([]);
  readonly selectedColor = signal<string>('');
  readonly selectedAvailability = signal<string>('');
  readonly selectedCategories = signal<string[]>([]);
  readonly selectedSort = signal<SortKey>('newest');
  readonly currentPage = signal(1);
  readonly mobileFiltersOpen = signal(false);

  readonly categories = toSignal(this.api.getCategories(this.lang), {
    initialValue: [] as ShopCategory[],
  });

  readonly category = computed(
    () => this.categories().find(c => c.slug === this.categorySlug) ?? null,
  );

  readonly products = signal<ShopProductCard[]>([]);
  readonly total = signal(0);
  readonly totalPages = signal(1);
  readonly loading = signal(false);

  readonly availableSizes = computed(() => {
    const all = new Set<string>();
    this.products().forEach(p => p.sizes.forEach(s => all.add(s)));
    return Array.from(all);
  });

  readonly availableColors = computed<AvailableColor[]>(() => {
    const map = new Map<string, { hex: string; name: string }>();
    this.products().forEach(p =>
      p.colors.forEach(c => {
        if (!map.has(c.key)) {
          map.set(c.key, { hex: c.hex, name: loc(c.name, this.lang) });
        }
      }),
    );
    return Array.from(map.entries()).map(([key, val]) => ({ key, ...val }));
  });

  readonly activeFilters = computed<ActiveFilterChip[]>(() => {
    const chips: ActiveFilterChip[] = [];
    this.selectedCategories().forEach(slug => {
      const cat = this.categories().find(c => c.slug === slug);
      chips.push({
        label: cat ? loc(cat.name, this.lang) : slug,
        remove: () => this.removeCategory(slug),
      });
    });
    this.selectedSizes().forEach(s =>
      chips.push({ label: s, remove: () => this.removeSize(s) }),
    );
    if (this.selectedColor()) {
      const match = this.availableColors().find(c => c.key === this.selectedColor());
      chips.push({
        label: match?.name || this.selectedColor(),
        remove: () => this.setColor(this.selectedColor()),
      });
    }
    if (this.selectedAvailability()) {
      const key =
        this.selectedAvailability() === 'in_stock'
          ? 'shop.catalog.filters.inStock'
          : this.selectedAvailability() === 'made_to_order'
            ? 'shop.catalog.filters.madeToOrder'
            : null;
      chips.push({
        label: key ? this.translate.instant(key) : this.selectedAvailability(),
        remove: () => this.setAvailability(this.selectedAvailability()),
      });
    }
    return chips;
  });

  readonly availabilityOptions: Array<'' | 'in_stock' | 'made_to_order'> = [
    '',
    'in_stock',
    'made_to_order',
  ];
  readonly skeletonKeys = [1, 2, 3, 4, 5, 6, 7, 8];
  readonly loc = loc;

  /**
   * Translation key selector for product-count pluralisation. Uses CLDR-ish
   * rules just for the three languages we support:
   *   - EN / HY: 1 → one, everything else → other
   *   - RU: 1 (not 11) → one, 2-4 (not 12-14) → few, otherwise → other
   */
  readonly productsCountKey = computed<string>(() => {
    const n = this.total();
    const abs = Math.abs(n) % 100;
    const lastDigit = abs % 10;
    if (this.lang === 'ru') {
      if (abs >= 11 && abs <= 14) return 'shop.catalog.productsCount_other';
      if (lastDigit === 1) return 'shop.catalog.productsCount_one';
      if (lastDigit >= 2 && lastDigit <= 4) return 'shop.catalog.productsCount_few';
      return 'shop.catalog.productsCount_other';
    }
    return n === 1
      ? 'shop.catalog.productsCount_one'
      : 'shop.catalog.productsCount_other';
  });

  constructor() {
    // When a category slug is in the URL but it doesn't match any real
    // category (after the category list resolves), redirect to 404.
    effect(() => {
      const cats = this.categories();
      if (!this.categorySlug || !cats.length) return;
      if (!cats.find(c => c.slug === this.categorySlug)) {
        void this.router.navigate(['/', this.lang, 'shop', 'not-found'], { replaceUrl: true });
      }
    });

    // Same component instance, new category (or New ↔ All): reset and reload.
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe(pm => {
      const slug = pm.get('categorySlug') ?? '';
      if (slug === this.categorySlugSig()) return;
      this.categorySlugSig.set(slug);
      this.resetFiltersState();
      this.loadProducts();
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(qp => {
      const isNew = qp.get('isNew') === 'true';
      if (isNew === this.isNewOnly()) return;
      this.isNewOnly.set(isNew);
      this.resetFiltersState();
      this.loadProducts();
    });
  }

  private resetFiltersState(): void {
    this.selectedSizes.set([]);
    this.selectedColor.set('');
    this.selectedAvailability.set('');
    this.selectedCategories.set([]);
    this.currentPage.set(1);
    this.mobileFiltersOpen.set(false);
  }

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const sizes = qp.getAll('size');
    if (sizes.length) {
      // Accept comma-separated or repeated params
      const flat: string[] = [];
      sizes.forEach(s => s.split(',').filter(Boolean).forEach(x => flat.push(x)));
      this.selectedSizes.set(flat);
    }
    const color = qp.get('color');
    if (color) this.selectedColor.set(color);
    const availability = qp.get('availability');
    if (availability) this.selectedAvailability.set(availability);
    const sort = qp.get('sort');
    if (sort === 'newest' || sort === 'price_asc' || sort === 'price_desc') {
      this.selectedSort.set(sort);
    }
    const page = qp.get('page');
    if (page) this.currentPage.set(Number(page) || 1);

    const q = qp.get('q');
    if (q) this.searchQuery.set(q);

    // On /search with no `q`, don't hit the API — show the empty-query
    // state instead. The user gets prompted to enter a term.
    if (this.isSearchPage && !this.searchQuery()) {
      this.updateSeo();
      return;
    }

    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true);
    const cats = this.selectedCategories();
    this.api
      .getProducts({
        lang: this.lang,
        category: this.categorySlug || (cats.length === 1 ? cats[0] : undefined),
        size: this.selectedSizes().join(','),
        color: this.selectedColor(),
        availability: this.selectedAvailability(),
        sort: this.selectedSort(),
        page: this.currentPage(),
        limit: 24,
        search: this.searchQuery() || undefined,
        isNew: this.isNewOnly() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          this.products.set(res.items);
          this.total.set(res.total);
          this.totalPages.set(res.totalPages);
          this.loading.set(false);
          this.updateUrl();
          this.updateSeo();
        },
        error: () => {
          this.loading.set(false);
        },
      });
  }

  private updateSeo(): void {
    // Language on <html> — crawlers read this to pick the right hreflang.
    setHtmlLang(this.doc, shopLangToBcp47(this.lang));

    // Filter/sort/search URLs are noindex — they produce duplicate content.
    // ?page=N is indexable with canonical pointing to itself (each page has
    // unique content and paginated pages are valid index targets).
    const qp = this.route.snapshot.queryParamMap;
    const hasFilter =
      qp.has('size') ||
      qp.has('color') ||
      qp.has('availability') ||
      qp.has('sort') ||
      qp.has('q');
    if (hasFilter || this.isSearchPage) {
      this.metaSvc.updateTag({ name: 'robots', content: 'noindex,follow' });
    } else {
      this.metaSvc.removeTag('name="robots"');
    }

    const q = this.searchQuery();
    if (q) {
      this.titleSvc.setTitle(
        this.translate.instant('shop.search.tabTitle', { q }),
      );
      const searchPath = '/shop/search';
      setCanonical(this.doc, `${BASE}/${this.lang}${searchPath}`);
      setHreflang(this.doc, this.lang, searchPath);
      return;
    }
    if (this.isSearchPage) {
      this.titleSvc.setTitle(
        this.translate.instant('shop.search.emptyQuery') + ' — Clozzet Shop',
      );
      const searchPath = '/shop/search';
      setCanonical(this.doc, `${BASE}/${this.lang}${searchPath}`);
      setHreflang(this.doc, this.lang, searchPath);
      return;
    }

    const cat = this.category();
    if (cat) {
      const title = `${loc(cat.name, this.lang)} | Clozzet Shop`;
      this.titleSvc.setTitle(title);
      const desc =
        loc(cat.description, this.lang) ||
        `Browse ${loc(cat.name, this.lang)} at Clozzet Shop`;
      this.metaSvc.updateTag({ name: 'description', content: desc });
      const catPath = `/shop/${this.categorySlug}`;
      setCanonical(this.doc, `${BASE}/${this.lang}${catPath}`);
      // Category pages: hreflang points to the same slug for each language
      // (the API uses the same slug across languages unless localized).
      setHreflang(this.doc, this.lang, catPath);
      return;
    }

    // "Shop all" / "New arrivals" — same component, no :categorySlug.
    const isNew = this.isNewOnly();
    const titleKey = isNew ? 'shop.catalog.seo.newTitle' : 'shop.catalog.seo.allTitle';
    const descKey = isNew ? 'shop.catalog.seo.newDescription' : 'shop.catalog.seo.allDescription';
    this.titleSvc.setTitle(this.translate.instant(titleKey));
    this.metaSvc.updateTag({
      name: 'description',
      content: this.translate.instant(descKey),
    });
    const canonicalSegment = isNew ? '/shop/new' : '/shop/all';
    setCanonical(this.doc, `${BASE}/${this.lang}${canonicalSegment}`);
    setHreflang(this.doc, this.lang, canonicalSegment);
  }

  private updateUrl(): void {
    const qp: Record<string, string | string[] | null> = {};
    if (this.selectedSizes().length) qp['size'] = this.selectedSizes();
    if (this.selectedColor()) qp['color'] = this.selectedColor();
    if (this.selectedAvailability()) qp['availability'] = this.selectedAvailability();
    if (this.selectedSort() !== 'newest') qp['sort'] = this.selectedSort();
    if (this.currentPage() > 1) qp['page'] = String(this.currentPage());
    if (this.searchQuery()) qp['q'] = this.searchQuery();
    if (this.isNewOnly()) qp['isNew'] = 'true';
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: qp,
      replaceUrl: true,
    });
  }

  toggleSize(size: string): void {
    const current = this.selectedSizes();
    this.selectedSizes.set(
      current.includes(size) ? current.filter(s => s !== size) : [...current, size],
    );
    this.currentPage.set(1);
    this.loadProducts();
  }

  removeSize(size: string): void {
    this.selectedSizes.update(s => s.filter(x => x !== size));
    this.currentPage.set(1);
    this.loadProducts();
  }

  setColor(color: string): void {
    this.selectedColor.set(this.selectedColor() === color ? '' : color);
    this.currentPage.set(1);
    this.loadProducts();
  }

  setAvailability(val: string): void {
    this.selectedAvailability.set(this.selectedAvailability() === val ? '' : val);
    this.currentPage.set(1);
    this.loadProducts();
  }

  setSort(sort: string): void {
    if (sort === 'newest' || sort === 'price_asc' || sort === 'price_desc') {
      this.selectedSort.set(sort);
      this.currentPage.set(1);
      this.loadProducts();
    }
  }

  loadMore(): void {
    if (this.currentPage() >= this.totalPages()) return;
    this.currentPage.update(p => p + 1);
    this.loading.set(true);
    const cats = this.selectedCategories();
    this.api
      .getProducts({
        lang: this.lang,
        category: this.categorySlug || (cats.length === 1 ? cats[0] : undefined),
        size: this.selectedSizes().join(','),
        color: this.selectedColor(),
        availability: this.selectedAvailability(),
        sort: this.selectedSort(),
        page: this.currentPage(),
        limit: 24,
        search: this.searchQuery() || undefined,
        isNew: this.isNewOnly() || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: res => {
          this.products.update(p => [...p, ...res.items]);
          this.loading.set(false);
          this.updateUrl();
        },
        error: () => {
          this.loading.set(false);
        },
      });
  }

  toggleCategory(slug: string): void {
    const current = this.selectedCategories();
    this.selectedCategories.set(
      current.includes(slug) ? current.filter(s => s !== slug) : [...current, slug],
    );
    this.currentPage.set(1);
    this.loadProducts();
  }

  removeCategory(slug: string): void {
    this.selectedCategories.update(s => s.filter(x => x !== slug));
    this.currentPage.set(1);
    this.loadProducts();
  }

  clearFilters(): void {
    this.selectedSizes.set([]);
    this.selectedColor.set('');
    this.selectedAvailability.set('');
    this.selectedCategories.set([]);
    this.selectedSort.set('newest');
    this.currentPage.set(1);
    this.loadProducts();
  }

  onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.setSort(value);
  }
}
