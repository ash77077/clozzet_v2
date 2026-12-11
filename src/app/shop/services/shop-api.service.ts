import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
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
  alt?: Localized;
}

export interface ShopBanner {
  _id: string;
  placement: string;
  title: Localized;
  text?: Localized;
  ctaLabel?: Localized;
  ctaUrl?: string;
  image?: ShopImage;
  isActive: boolean;
  sortOrder: number;
}

export interface ShopCategory {
  _id: string;
  name: Localized;
  slug: Localized;
  description?: Localized;
  heroImage?: ShopImage;
  sortOrder: number;
  isActive: boolean;
  seo?: { title?: Localized; description?: Localized };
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
  name: Localized;
  hex: string;
  images: ShopImage[];
}

export interface ShopProductCard {
  _id: string;
  name: Localized;
  slug: Localized;
  categoryId: string;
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
}

@Injectable({ providedIn: 'root' })
export class ShopApiService {
  private http = inject(HttpClient);
  private base = inject(API_BASE_URL);

  getBanners(placement: string): Observable<ShopBanner[]> {
    return this.http.get<ShopBanner[]>(`${this.base}/shop/banners`, {
      params: { placement },
    });
  }

  getCategories(lang: string): Observable<ShopCategory[]> {
    return this.http.get<ShopCategory[]>(`${this.base}/shop/categories`, {
      params: { lang },
    });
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
    return this.http.get<ShopPublicSettings>(`${this.base}/shop/settings/public`);
  }
}
