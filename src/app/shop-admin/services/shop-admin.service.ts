import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEvent, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../tokens/api-base-url.token';

// ─── Localized helper ──────────────────────────────────────────────────────
export interface Localized {
  hy: string;
  en?: string;
  ru?: string;
}

// ─── Category ──────────────────────────────────────────────────────────────
export interface ShopCategorySeo {
  metaTitle?: Localized;
  metaDescription?: Localized;
}

export interface ShopCategory {
  _id: string;
  name: Localized;
  slug: Localized;
  description?: Localized;
  sortOrder: number;
  isActive: boolean;
  seo?: ShopCategorySeo;
  productCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCategoryDto {
  name: Localized;
  slug: Localized;
  description?: Localized;
  sortOrder?: number;
  isActive?: boolean;
  seo?: ShopCategorySeo;
}

export type UpdateCategoryDto = Partial<CreateCategoryDto>;

// ─── Product ───────────────────────────────────────────────────────────────
export interface ShopImage {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  alt?: string;
}

export interface ProductColor {
  key: string;
  name: Localized;
  hex: string;
  images: ShopImage[];
}

export interface ProductVariant {
  sku: string;
  colorKey: string;
  size: string;
  stock: number;
  whenOutOfStock: 'made_to_order' | 'sold_out';
  isActive: boolean;
}

export type ProductStatus = 'draft' | 'active' | 'hidden';

export interface ShopProductSeo {
  metaTitle?: Localized;
  metaDescription?: Localized;
}

export interface ShopProduct {
  _id: string;
  name: Localized;
  slug: Localized;
  description: Localized;
  composition?: Localized;
  care?: Localized;
  categoryId: string;
  price: number;
  compareAtPrice?: number;
  status: ProductStatus;
  isNew: boolean;
  sortOrder: number;
  tags: string[];
  colors: ProductColor[];
  sizes: string[];
  variants: ProductVariant[];
  madeToOrderDays?: number;
  relatedProductIds?: string[];
  seo?: ShopProductSeo;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductListFilters {
  category?: string;
  status?: ProductStatus | '';
  availability?: 'in_stock' | 'low_stock' | 'out_of_stock' | '';
  search?: string;
  page?: number;
  limit?: number;
}

export interface ProductListResponse {
  items: ShopProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateProductDto {
  name: Localized;
  slug?: Localized;
  description?: Localized;
  composition?: Localized;
  care?: Localized;
  categoryId: string;
  price: number;
  compareAtPrice?: number;
  status?: ProductStatus;
  isNew?: boolean;
  sortOrder?: number;
  tags?: string[];
  colors?: ProductColor[];
  sizes?: string[];
  variants?: ProductVariant[];
  madeToOrderDays?: number;
  relatedProductIds?: string[];
  seo?: ShopProductSeo;
}

export type UpdateProductDto = Partial<CreateProductDto>;

// ─── Media ─────────────────────────────────────────────────────────────────
export interface MediaUploadResponse {
  url: string;
  publicId: string;
  width: number;
  height: number;
}

// ─── Settings ──────────────────────────────────────────────────────────────
export interface ShopAdminSettings {
  lowStockThreshold: number;
  [key: string]: any;
}

@Injectable({ providedIn: 'root' })
export class ShopAdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private get categoriesUrl() { return `${this.baseUrl}/shop-admin/categories`; }
  private get productsUrl()   { return `${this.baseUrl}/shop-admin/products`; }
  private get mediaUrl()      { return `${this.baseUrl}/shop-admin/media`; }
  private get settingsUrl()   { return `${this.baseUrl}/shop-admin/settings`; }

  // ─── Categories ────────────────────────────────────────────────────────
  getCategories(): Observable<ShopCategory[]> {
    return this.http.get<ShopCategory[]>(this.categoriesUrl);
  }

  getCategory(id: string): Observable<ShopCategory> {
    return this.http.get<ShopCategory>(`${this.categoriesUrl}/${id}`);
  }

  createCategory(dto: CreateCategoryDto): Observable<ShopCategory> {
    return this.http.post<ShopCategory>(this.categoriesUrl, dto);
  }

  updateCategory(id: string, dto: UpdateCategoryDto): Observable<ShopCategory> {
    return this.http.patch<ShopCategory>(`${this.categoriesUrl}/${id}`, dto);
  }

  deleteCategory(id: string): Observable<void> {
    return this.http.delete<void>(`${this.categoriesUrl}/${id}`);
  }

  reorderCategories(ids: string[]): Observable<void> {
    return this.http.patch<void>(`${this.categoriesUrl}/reorder`, { ids });
  }

  // ─── Products ──────────────────────────────────────────────────────────
  getProducts(filters: ProductListFilters = {}): Observable<ProductListResponse> {
    let params = new HttpParams();
    if (filters.category)     params = params.set('category', filters.category);
    if (filters.status)       params = params.set('status', filters.status);
    if (filters.availability) params = params.set('availability', filters.availability);
    if (filters.search)       params = params.set('search', filters.search);
    if (filters.page)         params = params.set('page', String(filters.page));
    if (filters.limit)        params = params.set('limit', String(filters.limit));
    return this.http.get<ProductListResponse>(this.productsUrl, { params });
  }

  getProduct(id: string): Observable<ShopProduct> {
    return this.http.get<ShopProduct>(`${this.productsUrl}/${id}`);
  }

  createProduct(dto: CreateProductDto): Observable<ShopProduct> {
    return this.http.post<ShopProduct>(this.productsUrl, dto);
  }

  updateProduct(id: string, dto: UpdateProductDto): Observable<ShopProduct> {
    return this.http.patch<ShopProduct>(`${this.productsUrl}/${id}`, dto);
  }

  deleteProduct(id: string): Observable<void> {
    return this.http.delete<void>(`${this.productsUrl}/${id}`);
  }

  duplicateProduct(id: string): Observable<ShopProduct> {
    return this.http.post<ShopProduct>(`${this.productsUrl}/${id}/duplicate`, {});
  }

  bulkStatus(ids: string[], status: ProductStatus): Observable<void> {
    return this.http.patch<void>(`${this.productsUrl}/bulk-status`, { ids, status });
  }

  bulkStock(updates: { sku: string; stock: number }[]): Observable<void> {
    return this.http.patch<void>(`${this.productsUrl}/bulk-stock`, { updates });
  }

  // ─── Media ─────────────────────────────────────────────────────────────
  uploadImage(productId: string, colorKey: string, file: File): Observable<HttpEvent<MediaUploadResponse>> {
    const form = new FormData();
    form.append('file', file);
    const params = new HttpParams()
      .set('productId', productId)
      .set('colorKey', colorKey);
    return this.http.post<MediaUploadResponse>(`${this.mediaUrl}/upload`, form, {
      params,
      reportProgress: true,
      observe: 'events',
    });
  }

  deleteImage(publicId: string): Observable<void> {
    return this.http.delete<void>(`${this.mediaUrl}/${encodeURIComponent(publicId)}`);
  }

  // ─── Settings ──────────────────────────────────────────────────────────
  getSettings(): Observable<ShopAdminSettings> {
    return this.http.get<ShopAdminSettings>(this.settingsUrl);
  }
}
