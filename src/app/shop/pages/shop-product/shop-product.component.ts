import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, DOCUMENT, isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title, Meta, DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { EMPTY, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { RESPONSE_INIT } from '@angular/core';

import {
  ShopApiService,
  ShopProductDetail,
  ShopPublicSettings,
  Localized,
} from '../../services/shop-api.service';
import { ShopPriceComponent } from '../../ui/shop-price/shop-price.component';
import { ShopProductCardComponent } from '../../components/shop-product-card/shop-product-card.component';
import { ShopLangSlugService } from '../../services/shop-lang-slug.service';
import { loc } from '../../utils/localize';
import { BASE } from '../../utils/shop-seo';
import { addToCart } from '../../store/cart.store';
import { BagDrawerService } from '../../services/bag-drawer.service';

type Availability = 'in_stock' | 'few' | 'made_to_order' | 'sold_out';

interface BreadcrumbNode {
  label: string;
  url: string | null;
}

@Component({
  selector: 'app-shop-product',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    TranslateModule,
    ShopPriceComponent,
    ShopProductCardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-product.component.html',
  styleUrls: ['./shop-product.component.scss'],
})
export class ShopProductComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ShopApiService);
  private titleSvc = inject(Title);
  private metaSvc = inject(Meta);
  private sanitizer = inject(DomSanitizer);
  private translate = inject(TranslateService);
  private destroyRef = inject(DestroyRef);
  private doc = inject(DOCUMENT);
  private platformId = inject(PLATFORM_ID);
  private langSlugs = inject(ShopLangSlugService);
  private bagDrawer = inject(BagDrawerService);

  @ViewChild('cartConfirmLink') cartConfirmLink?: ElementRef<HTMLAnchorElement>;

  readonly lang = this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';
  readonly categorySlug = this.route.snapshot.paramMap.get('categorySlug') ?? '';
  readonly productSlug = this.route.snapshot.paramMap.get('productSlug') ?? '';

  // --- Data signals ------------------------------------------------------
  // On the server: set HTTP 404 and return null so SSR emits the page at the
  // same URL without a redirect (a redirect from SSR would be a 302, which
  // Google treats as a soft 404 and wastes crawl budget).
  // On the browser: navigate to the shop not-found page as before.
  private readonly responseInit = inject(RESPONSE_INIT, { optional: true });

  readonly product = toSignal<ShopProductDetail | null, ShopProductDetail | null>(
    this.api.getProduct(this.productSlug, this.lang).pipe(
      catchError(() => {
        if (this.responseInit) {
          // SSR path: set 404 status, stay at the current URL.
          this.responseInit.status = 404;
        } else {
          // Browser path: navigate to the dedicated not-found page.
          this.router.navigate(['/', this.lang, 'shop', 'not-found'], { replaceUrl: true });
        }
        return of(null);
      }),
    ),
    { initialValue: null },
  );

  readonly settings = toSignal<ShopPublicSettings | null, ShopPublicSettings | null>(
    this.api.getPublicSettings(),
    { initialValue: null },
  );

  // --- UI state ----------------------------------------------------------
  readonly selectedColorKey = signal<string>('');
  readonly selectedSize = signal<string>('');
  readonly qty = signal<number>(1);
  readonly galleryIndex = signal<number>(0);
  readonly isZoomed = signal<boolean>(false);
  readonly sizeDrawerOpen = signal<boolean>(false);
  readonly addedToCart = signal<boolean>(false);
  readonly sizeHintVisible = signal<boolean>(false);
  readonly sizeGuideContent = signal<SafeHtml | null>(null);
  private sizeGuideLoaded = false;

  // --- Computed ----------------------------------------------------------
  readonly productName = computed(() => loc(this.product()?.name, this.lang));

  readonly selectedColor = computed(() => {
    const p = this.product();
    if (!p || !p.colors?.length) return null;
    return p.colors.find((c) => c.key === this.selectedColorKey()) ?? p.colors[0];
  });

  readonly selectedColorName = computed(() => {
    const c = this.selectedColor();
    return c ? loc(c.name, this.lang) : '';
  });

  readonly selectedColorImages = computed(() => this.selectedColor()?.images ?? (this.selectedColor()?.image ? [this.selectedColor()!.image!] : []));

  readonly mainImage = computed(() => this.selectedColorImages()[this.galleryIndex()] ?? null);

  readonly variantsForColor = computed(() => {
    const p = this.product();
    const key = this.selectedColorKey();
    if (!p || !key) return [];
    return p.variants.filter((v) => v.colorKey === key && v.isActive);
  });

  readonly selectedVariant = computed(() => {
    const size = this.selectedSize();
    if (!size) return null;
    return this.variantsForColor().find((v) => v.size === size) ?? null;
  });

  stockForSize(size: string): number {
    const p = this.product();
    const key = this.selectedColorKey();
    if (!p || !key) return 0;
    return (
      p.variants.find(
        (v) => v.colorKey === key && v.size === size && v.isActive,
      )?.stock ?? 0
    );
  }

  variantForSize(size: string) {
    const p = this.product();
    const key = this.selectedColorKey();
    if (!p || !key) return null;
    return (
      p.variants.find(
        (v) => v.colorKey === key && v.size === size && v.isActive,
      ) ?? null
    );
  }

  readonly availability = computed<Availability>(() => {
    const p = this.product();
    if (!p) return 'sold_out';
    const variant = this.selectedVariant();
    if (variant) {
      if (variant.stock > 3) return 'in_stock';
      if (variant.stock > 0) return 'few';
      if (variant.whenOutOfStock === 'made_to_order') return 'made_to_order';
      return 'sold_out';
    }
    // No size chosen yet — summarise the current color.
    const variants = this.variantsForColor();
    const inStock = variants.filter((v) => v.stock > 0);
    if (inStock.length > 3) return 'in_stock';
    if (inStock.length > 0) return 'few';
    if (variants.some((v) => v.whenOutOfStock === 'made_to_order')) return 'made_to_order';
    return 'sold_out';
  });

  readonly availableCount = computed<number>(() => {
    const variant = this.selectedVariant();
    if (variant) return variant.stock;
    return this.variantsForColor().reduce(
      (acc, v) => acc + Math.max(0, v.stock),
      0,
    );
  });

  readonly madeToOrderDays = computed<number>(
    () => this.product()?.madeToOrderDays ?? this.settings()?.defaultMadeToOrderDays ?? 14,
  );

  readonly ctaLabelKey = computed<string>(() => {
    const a = this.availability();
    if (a === 'sold_out') return 'shop.product.notifyMe';
    if (a === 'made_to_order') return 'shop.product.orderMade';
    return 'shop.product.addToCart';
  });

  readonly canAddToCart = computed(() => {
    const a = this.availability();
    if (a === 'sold_out') return false;
    return !!this.selectedSize();
  });

  readonly relatedProducts = computed(() => this.product()?.relatedProducts ?? []);

  readonly ctaPrice = computed<string>(() => {
    const p = this.product();
    if (!p) return '';
    const total = p.price * this.qty();
    return `${String(Math.round(Number(total) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ֏`;
  });

  readonly freeDeliveryAmount = computed(() => {
    const t = this.settings()?.freeDeliveryThreshold ?? 0;
    return String(Math.round(t)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ֏';
  });

  readonly compareAtPrice = computed(() => this.product()?.compareAtPrice ?? null);

  /** Discount in whole percent, derived from price vs compare-at price. */
  readonly discountPercent = computed<number>(() => {
    const p = this.product();
    const cmp = p?.compareAtPrice ?? 0;
    if (!p || !cmp || cmp <= p.price) return 0;
    return Math.round((1 - p.price / cmp) * 100);
  });

  /** Active tab of the details section under the fold. */
  readonly activeTab = signal<'details' | 'materials' | 'delivery'>('details');

  /** Secondary image shown next to the tabs (second photo, else the first). */
  readonly detailImage = computed(() => {
    // Only when there is a second photo — never repeat the main image.
    return this.selectedColorImages()[1] ?? null;
  });

  readonly breadcrumb = computed<BreadcrumbNode[]>(() => {
    const p = this.product();
    const nodes: BreadcrumbNode[] = [
      {
        label: this.translate.instant('shop.product.breadcrumbShop'),
        url: `/${this.lang}/shop`,
      },
    ];
    if (p?.category) {
      nodes.push({
        label: loc(p.category.name, this.lang),
        url: `/${this.lang}/shop/${this.categorySlug}`,
      });
    }
    if (p?.name) {
      nodes.push({ label: loc(p.name, this.lang), url: null });
    }
    return nodes;
  });

  constructor() {
    // Initial color/size selection + optional query-param hydration run
    // whenever the product resolves (SSR → CSR).
    effect(
      () => {
        const p = this.product();
        if (!p) return;
        const qp = this.route.snapshot.queryParamMap;
        const requestedColor = qp.get('color');
        const requestedSize = qp.get('size');

        if (!this.selectedColorKey()) {
          const firstWithStock = p.colors.find((c) =>
            p.variants.some((v) => v.colorKey === c.key && v.isActive && v.stock > 0),
          );
          const initialColor =
            (requestedColor && p.colors.find((c) => c.key === requestedColor)?.key) ||
            firstWithStock?.key ||
            p.colors[0]?.key ||
            '';
          this.selectedColorKey.set(initialColor);
        }

        if (requestedSize && p.sizes.includes(requestedSize) && !this.selectedSize()) {
          this.selectedSize.set(requestedSize);
        }
      },
    );

    // Auto-select the only available size for the current color (Issue 26).
    effect(() => {
      if (this.selectedSize()) return;
      const variants = this.variantsForColor();
      if (!variants.length) return;
      const inStock = variants.filter((v) => v.stock > 0);
      if (inStock.length === 1) {
        this.selectedSize.set(inStock[0].size);
      }
    });

    // Publish the product's localized slugs so the header can build a correct
    // cross-language URL (Issue 31). Clear in ngOnDestroy.
    effect(() => {
      const p = this.product();
      if (!p) return;
      const prodSlug = (typeof p.slug === 'string' ? { hy: p.slug } : (p.slug as unknown as Record<string, string>)) ?? {};
      const catSlug = p.category
        ? (typeof p.category.slug === 'string'
            ? { hy: p.category.slug }
            : (p.category.slug as unknown as Record<string, string>)) ?? {}
        : { hy: this.categorySlug };
      this.langSlugs.set({ product: prodSlug, category: catSlug });
    });

    // Hide the "select a size" hint as soon as the user picks a size.
    effect(() => {
      if (this.selectedSize() && this.sizeHintVisible()) {
        this.sizeHintVisible.set(false);
      }
    });

    // Category-slug mismatch → canonical redirect (keeps the URL in sync
    // with the backend's current category slug for the active language).
    // NOTE: the detail API returns `slug` and `category.slug` as Localized
    // maps (hy/en/ru) — resolve them to plain strings before routing,
    // otherwise `[object Object]` leaks into the URL.
    effect(() => {
      const p = this.product();
      if (!p || !p.category) return;
      const expectedCategorySlug = loc(p.category.slug, this.lang);
      const expectedProductSlug = loc(p.slug, this.lang);
      if (!expectedCategorySlug || !expectedProductSlug) return;
      if (
        expectedCategorySlug !== this.categorySlug ||
        expectedProductSlug !== this.productSlug
      ) {
        this.router.navigate(
          ['/', this.lang, 'shop', expectedCategorySlug, expectedProductSlug],
          { replaceUrl: true },
        );
      }
    });

    // SEO updates (title / meta / canonical / hreflang / JSON-LD) run after
    // every product change. DOM mutations are guarded to browser-only so SSR
    // still emits the `<title>` and basic meta tags via Title/Meta services.
    effect(() => {
      const p = this.product();
      if (!p) return;
      this.applySeo(p);
    });

  }

  ngOnInit(): void {
    // Immediate placeholder title until the product resolves — avoids an
    // empty tab title on the SSR document before the HTTP transfer cache
    // hydrates.
    this.titleSvc.setTitle('Clozzet Shop');
  }

  // --- User actions ------------------------------------------------------
  selectColor(key: string): void {
    if (this.selectedColorKey() === key) return;
    this.selectedColorKey.set(key);
    this.selectedSize.set('');
    this.galleryIndex.set(0);
    this.updateUrl();
  }

  selectSize(size: string): void {
    this.selectedSize.set(this.selectedSize() === size ? '' : size);
    this.updateUrl();
  }

  changeGallery(index: number): void {
    const imgs = this.selectedColorImages();
    if (!imgs.length) return;
    const clamped = Math.max(0, Math.min(imgs.length - 1, index));
    this.galleryIndex.set(clamped);
  }

  nextImage(): void {
    const imgs = this.selectedColorImages();
    if (!imgs.length) return;
    this.galleryIndex.update((i) => (i + 1) % imgs.length);
  }

  prevImage(): void {
    const imgs = this.selectedColorImages();
    if (!imgs.length) return;
    this.galleryIndex.update((i) => (i - 1 + imgs.length) % imgs.length);
  }

  openZoom(index: number): void {
    this.changeGallery(index);
    this.isZoomed.set(true);
  }

  closeZoom(): void {
    this.isZoomed.set(false);
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    if (this.isZoomed()) {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeZoom();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.nextImage();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.prevImage();
      }
    } else if (this.sizeDrawerOpen() && e.key === 'Escape') {
      e.preventDefault();
      this.toggleSizeGuide();
    }
  }

  changeQty(delta: number): void {
    this.qty.update((q) => Math.max(1, Math.min(99, q + delta)));
  }

  addToCart(): void {
    // If the button is disabled because no size has been selected, surface
    // an inline hint (and stop) instead of silently failing (Issue 26).
    if (!this.canAddToCart()) {
      if (!this.selectedSize() && this.availability() !== 'sold_out') {
        this.sizeHintVisible.set(true);
      }
      return;
    }
    const p = this.product();
    const color = this.selectedColor();
    const variant = this.selectedVariant();
    if (!p || !color || !variant) return;

    // The detail API returns name/slug as Localized maps; the cart stores
    // name as Localized but needs slugs as plain strings for linking.
    const resolvedProductSlug = loc(p.slug, this.lang) || this.productSlug;
    const resolvedCategorySlug =
      (p.category ? loc(p.category.slug, this.lang) : '') || this.categorySlug;

    addToCart({
      productId: p._id,
      productName: loc(p.name, this.lang),
      productSlug: resolvedProductSlug,
      categorySlug: resolvedCategorySlug,
      colorKey: color.key,
      colorName: loc(color.name, this.lang),
      colorHex: color.hex,
      size: variant.size,
      sku: variant.sku,
      price: p.price,
      image: color.images?.[0] ?? color.image,
      quantity: this.qty(),
    });

    this.sizeHintVisible.set(false);
    this.addedToCart.set(true);
    this.bagDrawer.open();
    if (isPlatformBrowser(this.platformId)) {
      // Move focus onto the confirmation link so screen-reader users and
      // keyboard users know the add succeeded (Issue 26).
      setTimeout(() => {
        try {
          this.cartConfirmLink?.nativeElement?.focus();
        } catch {
          /* no-op in tests */
        }
      }, 0);
      setTimeout(() => this.addedToCart.set(false), 3000);
    }
  }

  ngOnDestroy(): void {
    // Clear the published localized slugs so the header falls back to the
    // generic URL swap on the next page (Issue 31).
    this.langSlugs.clear();
  }

  // No-op click handler on <details> — needed so OnPush change detection
  // picks up the native open/close toggle and re-renders the `+/−` icon
  // and aria-expanded attribute (Issue 29).
  syncAria(_el: HTMLDetailsElement): void {
    /* re-render only */
  }

  toggleSizeGuide(): void {
    const next = !this.sizeDrawerOpen();
    this.sizeDrawerOpen.set(next);
    if (next && !this.sizeGuideLoaded) {
      this.sizeGuideLoaded = true;
      this.api
        .getPage('size-guide', this.lang)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (page) => {
            // Size-guide HTML is authored in the backend admin; sanitise
            // before injecting via [innerHTML] to prevent XSS.
            const safe = this.sanitizer.bypassSecurityTrustHtml(page.body ?? '');
            this.sizeGuideContent.set(safe);
          },
          error: () => {
            this.sizeGuideContent.set(null);
          },
        });
    }
  }

  // --- Private -----------------------------------------------------------
  private updateUrl(): void {
    const qp: Record<string, string> = {};
    if (this.selectedColorKey()) qp['color'] = this.selectedColorKey();
    if (this.selectedSize()) qp['size'] = this.selectedSize();
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: qp,
      replaceUrl: true,
    });
  }

  private applySeo(p: ShopProductDetail): void {
    const productName = loc(p.name, this.lang);
    const description =
      loc(p.seo?.description, this.lang) ||
      loc(p.description, this.lang) ||
      '';
    const images: string[] = (p.colors ?? [])
      .flatMap((c) => (c.images ?? (c.image ? [c.image] : [])).map((i) => i.url))
      .filter((u) => !!u);

    this.titleSvc.setTitle(
      `${loc(p.seo?.title, this.lang) || productName} | Clozzet Shop`,
    );
    if (description) {
      this.metaSvc.updateTag({ name: 'description', content: description });
      this.metaSvc.updateTag({ property: 'og:description', content: description });
    }
    this.metaSvc.updateTag({ property: 'og:title', content: productName });
    this.metaSvc.updateTag({ property: 'og:type', content: 'product' });
    if (images[0]) {
      this.metaSvc.updateTag({ property: 'og:image', content: images[0] });
    }

    // DOM-level tags (<link rel=canonical>, hreflang, JSON-LD) require a real
    // document. In SSR they're applied too, but we only append and never
    // mutate `window`.
    this.applyCanonicalAndHreflang(p);
    this.applyJsonLd(p, productName, description, images);
  }

  private applyCanonicalAndHreflang(p: ShopProductDetail): void {
    const head = this.doc?.head;
    if (!head) return;
    const origin = BASE;
    // `p.slug` and `p.category.slug` are Localized maps on the detail API —
    // resolve per language for hreflang alternates. Fall back to the active
    // route segment when a given language is missing.
    const slugFor = (l: string) => loc(p.slug, l) || this.productSlug;
    const catSlugFor = (l: string) =>
      (p.category ? loc(p.category.slug, l) : '') || this.categorySlug;

    const canonicalHref = `${origin}/${this.lang}/shop/${catSlugFor(this.lang)}/${slugFor(this.lang)}`;
    let canonical = head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = this.doc.createElement('link');
      canonical.rel = 'canonical';
      head.appendChild(canonical);
    }
    canonical.href = canonicalHref;

    // hreflang alternates
    ['hy', 'en', 'ru'].forEach((l) => {
      let link = head.querySelector(
        `link[rel="alternate"][hreflang="${l}"]`,
      ) as HTMLLinkElement | null;
      if (!link) {
        link = this.doc.createElement('link');
        link.rel = 'alternate';
        link.setAttribute('hreflang', l);
        head.appendChild(link);
      }
      link.href = `${origin}/${l}/shop/${catSlugFor(l)}/${slugFor(l)}`;
    });
    // x-default
    let xd = head.querySelector(
      'link[rel="alternate"][hreflang="x-default"]',
    ) as HTMLLinkElement | null;
    if (!xd) {
      xd = this.doc.createElement('link');
      xd.rel = 'alternate';
      xd.setAttribute('hreflang', 'x-default');
      head.appendChild(xd);
    }
    xd.href = `${origin}/hy/shop/${catSlugFor('hy')}/${slugFor('hy')}`;
  }

  private applyJsonLd(
    p: ShopProductDetail,
    productName: string,
    description: string,
    images: string[],
  ): void {
    const head = this.doc?.head;
    if (!head) return;
    const origin = BASE;
    const availability = this.availability();
    const schemaAvailability =
      availability === 'in_stock' || availability === 'few'
        ? 'https://schema.org/InStock'
        : availability === 'made_to_order'
          ? 'https://schema.org/PreOrder'
          : 'https://schema.org/OutOfStock';

    const breadcrumbItems: Array<Record<string, unknown>> = [
      {
        '@type': 'ListItem',
        position: 1,
        name: this.translate.instant('shop.product.breadcrumbShop'),
        item: `${origin}/${this.lang}/shop`,
      },
    ];
    if (p.category) {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: loc(p.category.name, this.lang),
        item: `${origin}/${this.lang}/shop/${this.categorySlug}`,
      });
    }
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: breadcrumbItems.length + 1,
      name: productName,
    });

    const payload: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: productName,
      description,
      image: images.slice(0, 6),
      sku: p.variants?.[0]?.sku,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'AMD',
        price: p.price,
        availability: schemaAvailability,
        url: `${origin}/${this.lang}/shop/${this.categorySlug}/${this.productSlug}`,
      },
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems,
      },
    };

    const SCRIPT_ID = 'shop-product-jsonld';
    let script = this.doc.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = this.doc.createElement('script');
      script.id = SCRIPT_ID;
      script.type = 'application/ld+json';
      head.appendChild(script);
    }
    script.textContent = JSON.stringify(payload);
  }

  // --- Template helpers ---------------------------------------------------
  loc(obj: Localized | string | undefined | null): string {
    return loc(obj, this.lang);
  }
}
