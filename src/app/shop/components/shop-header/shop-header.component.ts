import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { toSignal, toObservable } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs/operators';
import { TranslateModule } from '@ngx-translate/core';
import { cartCount, loadCartFromStorage } from '../../store/cart.store';
import { ShopAuthService, isShopLoggedIn } from '../../services/shop-auth.service';
import { ShopApiService, ShopCategory } from '../../services/shop-api.service';
import { ShopLangSlugService } from '../../services/shop-lang-slug.service';
import { formatAmd } from '../../utils/money';

@Component({
  selector: 'app-shop-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-header.component.html',
  styleUrls: ['./shop-header.component.scss'],
})
export class ShopHeaderComponent {
  private readonly shopAuth = inject(ShopAuthService);
  private readonly api = inject(ShopApiService);
  private readonly router = inject(Router);
  private readonly langSlugs = inject(ShopLangSlugService);

  readonly lang = signal<string>('hy');
  readonly cartCount = signal(0);
  readonly mobileMenuOpen = signal(false);
  readonly searchOpen = signal(false);
  readonly searchQuery = signal('');
  readonly isLoggedIn = signal(false);

  // Shop/Corporate tablist: used for arrow-key navigation.
  readonly shopSwitchTab = viewChild<ElementRef<HTMLAnchorElement>>('shopSwitchTab');
  readonly corporateSwitchTab = viewChild<ElementRef<HTMLAnchorElement>>('corporateSwitchTab');

  // Search input: focused on open, closed on Escape.
  readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  readonly categories = toSignal(
    toObservable(this.lang).pipe(switchMap(l => this.api.getCategories(l))),
    { initialValue: [] as ShopCategory[] },
  );

  /** Free-delivery threshold from the admin settings (single source of truth). */
  private readonly settings = toSignal(this.api.getPublicSettings(), { initialValue: null });
  readonly freeDeliveryAmount = () => formatAmd(this.settings()?.freeDeliveryThreshold ?? 0);
  readonly hasFreeDelivery = () => (this.settings()?.freeDeliveryThreshold ?? 0) > 0;

  constructor() {
    // Determine lang from URL segment
    const urlLang = this.router.url.split('/')[1];
    if (urlLang === 'hy' || urlLang === 'en' || urlLang === 'ru') {
      this.lang.set(urlLang);
    }

    afterNextRender(() => {
      loadCartFromStorage();
      this.shopAuth.loadFromStorage();
      this.cartCount.set(cartCount());
      this.isLoggedIn.set(isShopLoggedIn());
      const seg = this.router.url.split('/')[1];
      if (seg === 'en' || seg === 'ru' || seg === 'hy') {
        this.lang.set(seg as 'hy' | 'en' | 'ru');
      }
    });

    effect(() => {
      this.cartCount.set(cartCount());
      this.isLoggedIn.set(isShopLoggedIn());
    });
  }

  langUrl(targetLang: string): string[] {
    // When we're on a product page, the slug differs per language. The
    // product component publishes its localized slug map; use that first so
    // users stay on the SAME product when switching languages.
    const productUrl = this.langSlugs.urlFor(targetLang);
    if (productUrl) return productUrl;

    const path = this.router.url.split('?')[0];
    const segments = path.split('/').filter(Boolean);
    if (segments.length > 0 && ['hy', 'en', 'ru'].includes(segments[0])) {
      segments[0] = targetLang;
    }
    return ['/', ...segments];
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  openSearch(): void {
    this.searchOpen.set(true);
    // Defer focus to the next microtask so the input has been rendered.
    queueMicrotask(() => {
      this.searchInput()?.nativeElement?.focus();
    });
  }

  closeSearch(): void {
    this.searchOpen.set(false);
    this.searchQuery.set('');
  }

  onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeSearch();
    }
  }

  submitSearch(): void {
    const q = this.searchQuery().trim();
    if (!q) return;
    this.closeSearch();
    // Dedicated search page: renders the catalog with no category filter
    // and lets the catalog read `q` from the URL.
    this.router.navigate(['/', this.lang(), 'shop', 'search'], {
      queryParams: { q },
    });
  }

  /**
   * ARIA tablist keyboard model: ArrowLeft/ArrowRight move focus between
   * tabs, Home/End jump to the first/last. Enter/Space still follows the
   * link as a normal anchor.
   */
  onSwitchKeydown(event: KeyboardEvent): void {
    // Keydown handlers only run in the browser, but guard defensively.
    if (typeof document === 'undefined') return;
    const left = this.shopSwitchTab()?.nativeElement;
    const right = this.corporateSwitchTab()?.nativeElement;
    if (!left || !right) return;
    const active = document.activeElement;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault();
        (active === left ? right : left).focus();
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault();
        (active === right ? left : right).focus();
        break;
      case 'Home':
        event.preventDefault();
        left.focus();
        break;
      case 'End':
        event.preventDefault();
        right.focus();
        break;
    }
  }
}
