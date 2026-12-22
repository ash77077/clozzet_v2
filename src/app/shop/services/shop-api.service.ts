import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { shareReplay } from 'rxjs/operators';
import { API_BASE_URL } from '../../tokens/api-base-url.token';

// --- Types ---
export interface Localized {
  hy: string;
  en?: string;
  ru?: string;
}

export interface ShopImage {
  url: string;
  publicId: string;
  width: number;
  height: number;
  alt?: string;
}

// The public API pre-resolves localized fields to plain strings for the
// requested lang before sending — so text fields here are string, not Localized.
export interface ShopBanner {
  _id: string;
  placement: string;
  title: string;
  text?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  image?: ShopImage;
  isActive: boolean;
  sortOrder: number;
}

export interface ShopCategory {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  heroImage?: ShopImage;
  sortOrder: number;
  isActive: boolean;
  seo?: { title?: string; description?: string };
}

export interface ShopVariant {
  sku: string;
  colorKey: string;
  size: string;
  stock: number;
  whenOutOfStock: 'made_to_order' | 'sold_out';
  isActive: boolean;
  availability: 'in_stock' | 'made_to_order' | 'sold_out';
}

export interface ShopColor {
  key: string;
  name: string;
  hex: string;
  /** Singular — first image per color; returned by list/card API */
  image?: ShopImage;
  /** Full gallery array — returned only by product detail API */
  images?: ShopImage[];
}

export interface ShopProductCard {
  _id: string;
  name: string;
  slug: string;
  previewImage?: ShopImage;
  categoryId: string;
  categorySlug?: string;
  price: number;
  compareAtPrice?: number;
  status: string;
  isNew: boolean;
  colors: ShopColor[];
  sizes: string[];
  variants: ShopVariant[];
  minPrice: number;
  hasStock: boolean;
}

export interface ShopProductList {
  items: ShopProductCard[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ShopProductDetail extends ShopProductCard {
  description?: string;
  composition?: string;
  care?: string;
  madeToOrderDays?: number;
  tags?: string[];
  relatedProducts?: ShopProductCard[];
  category?: { _id: string; name: string; slug: string };
  seo?: { title?: string; description?: string };
}

export interface ShopPageContent {
  id: string;
  slug: string;
  title: string;
  body: string;
  isActive: boolean;
}

export interface ShopPublicSettings {
  deliveryPrices: { courier_yerevan: number; haypost: number };
  freeDeliveryThreshold?: number;
  pickupAddress: Localized;
  defaultMadeToOrderDays: number;
}

export interface ProductFilters {
  lang: string;
  category?: string;
  size?: string;
  color?: string;
  availability?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  limit?: number;
  isNew?: boolean;
  search?: string;
}

// ----- Checkout / Orders -----

export interface QuoteLineResult {
  sku: string;
  colorKey: string;
  size: string;
  productId?: string;
  productName: Localized;
  colorName: Localized;
  colorHex: string;
  image?: ShopImage;
  unitPrice: number;
  quantity: number;
  fulfilment: 'in_stock' | 'made_to_order';
  error?: string; // 'sold_out' | 'only_N_left' | 'not_found' | 'inactive'
}

export interface CartQuoteResponse {
  lines: QuoteLineResult[];
  subtotal: number;
  deliveryPrice: number;
  discountAmount: number;
  total: number;
  promoError?: string;
}

export interface CartQuoteRequest {
  lines: { sku: string; quantity: number }[];
  promoCode?: string;
  deliveryMethod: 'courier_yerevan' | 'haypost' | 'pickup';
  lang: string;
}

export interface CreateOrderRequest {
  lines: { sku: string; quantity: number }[];
  contact: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
  };
  delivery: {
    method: 'courier_yerevan' | 'haypost' | 'pickup';
    region?: string;
    address?: string;
    city?: string;
  };
  promoCode?: string;
  lang: string;
}

export interface CreateOrderResponse {
  orderNumber: string;
  accessToken: string;
  paymentRedirectUrl: string;
}

export interface ShopOrderLine {
  sku: string;
  colorKey: string;
  size: string;
  productId?: string;
  productName: Localized;
  colorName: Localized;
  colorHex: string;
  image?: ShopImage;
  unitPrice: number;
  quantity: number;
  fulfilment: 'in_stock' | 'made_to_order';
}

export interface ShopOrderResponse {
  orderNumber: string;
  status: string;
  lines: ShopOrderLine[];
  contact: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
  };
  delivery: {
    method: string;
    region?: string;
    address?: string;
    city?: string;
  };
  payment: {
    provider: string;
    status: 'pending' | 'paid' | 'failed' | 'refunded';
    paidAt?: string;
    redirectUrl?: string;
    transactionId?: string;
  };
  subtotal: number;
  deliveryPrice: number;
  discountAmount: number;
  total: number;
  promoCode?: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class ShopApiService {
  private http = inject(HttpClient);
  private base = inject(API_BASE_URL);

  /**
   * Per-language cache for the category list. Multiple shop pages/components
   * (header, home, catalog) each subscribe to `getCategories(lang)` on load —
   * without `shareReplay` that fires N duplicate requests in the first
   * second of a cold navigation.
   */
  private categoriesCache = new Map<string, Observable<ShopCategory[]>>();

  /**
   * Singleton cache for `/shop/settings/public`. The settings feed the
   * home, cart and checkout pages; the response is identical for every
   * caller so a single shared observable is enough.
   */
  private settingsCache$: Observable<ShopPublicSettings> | null = null;

  getBanners(placement: string): Observable<ShopBanner[]> {
    return this.http.get<ShopBanner[]>(`${this.base}/shop/banners`, {
      params: { placement },
    });
  }

  getCategories(lang: string): Observable<ShopCategory[]> {
    if (!this.categoriesCache.has(lang)) {
      this.categoriesCache.set(
        lang,
        this.http
          .get<ShopCategory[]>(`${this.base}/shop/categories`, { params: { lang } })
          .pipe(shareReplay(1)),
      );
    }
    return this.categoriesCache.get(lang)!;
  }

  getProducts(filters: ProductFilters): Observable<ShopProductList> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        params = params.set(k, String(v));
      }
    });
    return this.http.get<ShopProductList>(`${this.base}/shop/products`, { params });
  }

  getPublicSettings(): Observable<ShopPublicSettings> {
    if (!this.settingsCache$) {
      this.settingsCache$ = this.http
        .get<ShopPublicSettings>(`${this.base}/shop/settings/public`)
        .pipe(shareReplay(1));
    }
    return this.settingsCache$;
  }

  getProduct(slug: string, lang: string): Observable<ShopProductDetail> {
    return this.http.get<ShopProductDetail>(
      `${this.base}/shop/products/${encodeURIComponent(slug)}`,
      { params: { lang } },
    );
  }

  // ─── Newsletter ──────────────────────────────────────────────────────────
  subscribeNewsletter(email: string, lang: string): Observable<{ ok: true }> {
    return this.http.post<{ ok: true }>(`${this.base}/shop/newsletter/subscribe`, {
      email,
      lang,
      source: 'footer',
    });
  }

  unsubscribeNewsletter(token: string): Observable<{ ok: true }> {
    return this.http.post<{ ok: true }>(`${this.base}/shop/newsletter/unsubscribe`, { token });
  }

  getPage(slug: string, lang: string): Observable<ShopPageContent> {
    return this.http.get<ShopPageContent>(
      `${this.base}/shop/pages/${encodeURIComponent(slug)}`,
      { params: { lang } },
    );
  }

  quoteCart(body: CartQuoteRequest): Observable<CartQuoteResponse> {
    return this.http.post<CartQuoteResponse>(
      `${this.base}/shop/cart/quote`,
      body,
    );
  }

  createOrder(body: CreateOrderRequest): Observable<CreateOrderResponse> {
    return this.http.post<CreateOrderResponse>(
      `${this.base}/shop/orders`,
      body,
    );
  }

  getOrder(orderNumber: string, token: string): Observable<ShopOrderResponse> {
    return this.http.get<ShopOrderResponse>(
      `${this.base}/shop/orders/${encodeURIComponent(orderNumber)}`,
      { params: { token } },
    );
  }
}
