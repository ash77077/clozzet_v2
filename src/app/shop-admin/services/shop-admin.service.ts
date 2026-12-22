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
  deliveryPrices?: { courier_yerevan: number; haypost: number };
  freeDeliveryThreshold?: number;
  pickupAddress?: Localized;
  defaultMadeToOrderDays?: number;
  orderNumberPrefix?: string;
  notifications?: { emails: string[]; telegramChatIds: string[] };
  [key: string]: any;
}

// ─── Orders ────────────────────────────────────────────────────────────────
export interface AdminOrderContact {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
}

export interface AdminOrderDelivery {
  method: 'courier_yerevan' | 'haypost' | 'pickup';
  region?: string;
  city?: string;
  address?: string;
}

export interface AdminOrderPayment {
  provider: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  transactionId?: string;
  bankOrderId?: string;
  paidAt?: string;
}

export interface AdminOrderFiscalReceipt {
  status: 'not_required' | 'pending' | 'issued' | 'failed';
  number?: string;
  issuedAt?: string;
}

export interface AdminOrderLine {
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

export interface AdminOrderHistoryEntry {
  timestamp: string;
  event: string;
  note?: string;
}

export interface AdminOrder {
  _id: string;
  orderNumber: string;
  status: string;
  lines: AdminOrderLine[];
  contact: AdminOrderContact;
  delivery: AdminOrderDelivery;
  payment: AdminOrderPayment;
  fiscalReceipt?: AdminOrderFiscalReceipt;
  subtotal: number;
  deliveryPrice: number;
  discountAmount: number;
  total: number;
  promoCode?: string;
  history: AdminOrderHistoryEntry[];
  createdAt: string;
  updatedAt?: string;
}

export interface AdminOrderListResponse {
  items: AdminOrder[];
  total: number;
  page: number;
  limit: number;
}

export interface AdminOrderFilters {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

// ─── Promo Codes ───────────────────────────────────────────────────────────
export interface AdminPromoCode {
  _id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrderAmount?: number;
  maxUsages?: number;
  usedCount: number;
  expiresAt?: string;
  isActive: boolean;
  appliesToCategories?: string[];
  appliesToProducts?: string[];
  createdAt?: string;
  updatedAt?: string;
}

// ─── Customers ─────────────────────────────────────────────────────────────
export interface AdminCustomerAddress {
  _id?: string;
  region?: string;
  city?: string;
  street?: string;
  isDefault?: boolean;
}

export interface AdminCustomer {
  _id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  marketingOptIn: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt?: string;
  addresses?: AdminCustomerAddress[];
}

export interface AdminCustomerListResponse {
  items: AdminCustomer[];
  total: number;
  page: number;
  limit: number;
}

export interface AdminCustomerDetail {
  customer: AdminCustomer;
  orders: AdminOrder[];
}

// ─── Banners ───────────────────────────────────────────────────────────────
export type BannerPlacement = 'home_hero' | 'home_story' | 'announcement';

export interface AdminBanner {
  _id: string;
  placement: BannerPlacement;
  title: Localized;
  text?: Localized;
  ctaLabel?: Localized;
  ctaUrl?: string;
  image?: ShopImage;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Pages ─────────────────────────────────────────────────────────────────
export interface AdminPage {
  _id: string;
  slug: string;
  title: Localized;
  body: Localized;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// ─── Reports ───────────────────────────────────────────────────────────────
export type ReportPeriod = 'day' | 'week' | 'month' | 'custom';

export interface ShopReportSummary {
  period: { from: string; to: string };
  totalOrders: number;
  totalRevenue: number;
  aov: number;
  mtoShare: number;
  ordersThisMonth: number;
  revenueThisMonth: number;
  ordersByStatus: { status: string; count: number }[];
  revenueByDay: { date: string; revenue: number }[];
  topProducts: { productId: string; name: string; count: number; revenue: number }[];
  revenueByCategory: { categoryId: string; name: string; revenue: number }[];
  topSizes: { size: string; count: number }[];
  topColors: { colorKey: string; count: number }[];
  lowStockVariants: { productId: string; productName: string; sku: string; colorKey: string; size: string; stock: number }[];
}

// ─── Newsletter ──────────────────────────────────────────────────────────────
export type NewsletterLang = 'hy' | 'en' | 'ru';

export interface AdminSubscriber {
  _id: string;
  email: string;
  lang: NewsletterLang;
  status: 'active' | 'unsubscribed';
  source?: string;
  createdAt?: string;
  unsubscribedAt?: string;
}

export interface AdminSubscriberList {
  items: AdminSubscriber[];
  counts: { active: number; unsubscribed: number; total: number };
}

export interface AdminCampaignInput {
  subject: Localized;
  heading: Localized;
  intro: Localized;
  ctaLabel: Localized;
  productIds: string[];
}

export interface AdminCampaign extends AdminCampaignInput {
  _id: string;
  status: 'draft' | 'sending' | 'sent' | 'failed';
  recipientsCount: number;
  sentCount: number;
  failedCount: number;
  sentAt?: string;
  createdAt?: string;
}

@Injectable({ providedIn: 'root' })
export class ShopAdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private get categoriesUrl() { return `${this.baseUrl}/shop-admin/categories`; }
  private get productsUrl()   { return `${this.baseUrl}/shop-admin/products`; }
  private get mediaUrl()      { return `${this.baseUrl}/shop-admin/media`; }
  private get settingsUrl()   { return `${this.baseUrl}/shop-admin/settings`; }
  private get ordersUrl()     { return `${this.baseUrl}/shop-admin/orders`; }
  private get promoCodesUrl() { return `${this.baseUrl}/shop-admin/promo-codes`; }
  private get customersUrl()  { return `${this.baseUrl}/shop-admin/customers`; }
  private get bannersUrl()    { return `${this.baseUrl}/shop-admin/banners`; }
  private get pagesUrl()      { return `${this.baseUrl}/shop-admin/pages`; }
  private get reportsUrl()    { return `${this.baseUrl}/shop-admin/reports`; }
  private get newsletterUrl() { return `${this.baseUrl}/shop-admin/newsletter`; }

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

  uploadBannerImage(file: File): Observable<MediaUploadResponse> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<MediaUploadResponse>(`${this.mediaUrl}/upload`, form);
  }

  deleteImage(publicId: string): Observable<void> {
    return this.http.delete<void>(`${this.mediaUrl}/${encodeURIComponent(publicId)}`);
  }

  // ─── Settings ──────────────────────────────────────────────────────────
  getSettings(): Observable<ShopAdminSettings> {
    return this.http.get<ShopAdminSettings>(this.settingsUrl);
  }

  updateSettings(dto: Partial<ShopAdminSettings>): Observable<ShopAdminSettings> {
    return this.http.patch<ShopAdminSettings>(this.settingsUrl, dto);
  }

  // ─── Orders ────────────────────────────────────────────────────────────
  getOrders(filters: AdminOrderFilters = {}): Observable<AdminOrderListResponse> {
    let params = new HttpParams();
    if (filters.status) params = params.set('status', filters.status);
    if (filters.search) params = params.set('search', filters.search);
    if (filters.page)   params = params.set('page', String(filters.page));
    if (filters.limit)  params = params.set('limit', String(filters.limit));
    return this.http.get<AdminOrderListResponse>(this.ordersUrl, { params });
  }

  getOrder(orderNumber: string): Observable<AdminOrder> {
    return this.http.get<AdminOrder>(`${this.ordersUrl}/${orderNumber}`);
  }

  updateOrderStatus(
    orderNumber: string,
    status: string,
    note?: string,
  ): Observable<AdminOrder> {
    return this.http.patch<AdminOrder>(
      `${this.ordersUrl}/${orderNumber}/status`,
      { status, note },
    );
  }

  refundOrder(orderNumber: string, amount?: number): Observable<AdminOrder> {
    return this.http.post<AdminOrder>(
      `${this.ordersUrl}/${orderNumber}/refund`,
      amount !== undefined ? { amount } : {},
    );
  }

  // ─── Promo Codes ───────────────────────────────────────────────────────
  getPromoCodes(): Observable<AdminPromoCode[]> {
    return this.http.get<AdminPromoCode[]>(this.promoCodesUrl);
  }

  createPromoCode(dto: Partial<AdminPromoCode>): Observable<AdminPromoCode> {
    return this.http.post<AdminPromoCode>(this.promoCodesUrl, dto);
  }

  updatePromoCode(
    id: string,
    dto: Partial<AdminPromoCode>,
  ): Observable<AdminPromoCode> {
    return this.http.patch<AdminPromoCode>(`${this.promoCodesUrl}/${id}`, dto);
  }

  deletePromoCode(id: string): Observable<void> {
    return this.http.delete<void>(`${this.promoCodesUrl}/${id}`);
  }

  // ─── Customers ─────────────────────────────────────────────────────────
  getCustomers(filters: {
    search?: string;
    page?: number;
    limit?: number;
  } = {}): Observable<AdminCustomerListResponse> {
    let params = new HttpParams();
    if (filters.search) params = params.set('search', filters.search);
    if (filters.page)   params = params.set('page', String(filters.page));
    if (filters.limit)  params = params.set('limit', String(filters.limit));
    return this.http.get<AdminCustomerListResponse>(this.customersUrl, { params });
  }

  getCustomer(id: string): Observable<AdminCustomerDetail> {
    return this.http.get<AdminCustomerDetail>(`${this.customersUrl}/${id}`);
  }

  // ─── Banners ───────────────────────────────────────────────────────────
  getBanners(): Observable<AdminBanner[]> {
    return this.http.get<AdminBanner[]>(this.bannersUrl);
  }

  getBanner(id: string): Observable<AdminBanner> {
    return this.http.get<AdminBanner>(`${this.bannersUrl}/${id}`);
  }

  createBanner(dto: Partial<AdminBanner>): Observable<AdminBanner> {
    return this.http.post<AdminBanner>(this.bannersUrl, dto);
  }

  updateBanner(id: string, dto: Partial<AdminBanner>): Observable<AdminBanner> {
    return this.http.patch<AdminBanner>(`${this.bannersUrl}/${id}`, dto);
  }

  deleteBanner(id: string): Observable<void> {
    return this.http.delete<void>(`${this.bannersUrl}/${id}`);
  }

  // ─── Pages ─────────────────────────────────────────────────────────────
  getPages(): Observable<AdminPage[]> {
    return this.http.get<AdminPage[]>(this.pagesUrl);
  }

  getPage(id: string): Observable<AdminPage> {
    return this.http.get<AdminPage>(`${this.pagesUrl}/${id}`);
  }

  createPage(dto: Partial<AdminPage>): Observable<AdminPage> {
    return this.http.post<AdminPage>(this.pagesUrl, dto);
  }

  updatePage(id: string, dto: Partial<AdminPage>): Observable<AdminPage> {
    return this.http.patch<AdminPage>(`${this.pagesUrl}/${id}`, dto);
  }

  deletePage(id: string): Observable<void> {
    return this.http.delete<void>(`${this.pagesUrl}/${id}`);
  }

  // ─── Reports ───────────────────────────────────────────────────────────
  getReportSummary(period: ReportPeriod = 'month', from?: string, to?: string): Observable<ShopReportSummary> {
    let params = new HttpParams().set('period', period);
    if (from) params = params.set('from', from);
    if (to)   params = params.set('to', to);
    return this.http.get<ShopReportSummary>(`${this.reportsUrl}/summary`, { params });
  }

  getOrdersCsvUrl(period?: ReportPeriod, from?: string, to?: string): string {
    let url = `${this.reportsUrl}/orders-csv`;
    const p: string[] = [];
    if (period) p.push(`period=${period}`);
    if (from)   p.push(`from=${encodeURIComponent(from)}`);
    if (to)     p.push(`to=${encodeURIComponent(to)}`);
    return p.length ? `${url}?${p.join('&')}` : url;
  }

  getLowStockCsvUrl(): string {
    return `${this.reportsUrl}/low-stock-csv`;
  }

  // ─── Newsletter ────────────────────────────────────────────────────────
  getSubscribers(q = '', status = ''): Observable<AdminSubscriberList> {
    let params = new HttpParams();
    if (q) params = params.set('q', q);
    if (status) params = params.set('status', status);
    return this.http.get<AdminSubscriberList>(`${this.newsletterUrl}/subscribers`, { params });
  }

  addSubscriber(email: string, lang: NewsletterLang): Observable<{ ok: true }> {
    return this.http.post<{ ok: true }>(`${this.newsletterUrl}/subscribers`, { email, lang });
  }

  deleteSubscriber(id: string): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.newsletterUrl}/subscribers/${id}`);
  }

  exportSubscribersCsv(): Observable<Blob> {
    return this.http.get(`${this.newsletterUrl}/subscribers/export`, { responseType: 'blob' });
  }

  getCampaigns(): Observable<AdminCampaign[]> {
    return this.http.get<AdminCampaign[]>(`${this.newsletterUrl}/campaigns`);
  }

  createCampaign(dto: AdminCampaignInput): Observable<AdminCampaign> {
    return this.http.post<AdminCampaign>(`${this.newsletterUrl}/campaigns`, dto);
  }

  updateCampaign(id: string, dto: AdminCampaignInput): Observable<AdminCampaign> {
    return this.http.patch<AdminCampaign>(`${this.newsletterUrl}/campaigns/${id}`, dto);
  }

  deleteCampaign(id: string): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.newsletterUrl}/campaigns/${id}`);
  }

  previewCampaign(dto: AdminCampaignInput, lang: NewsletterLang): Observable<{ subject: string; html: string }> {
    return this.http.post<{ subject: string; html: string }>(`${this.newsletterUrl}/campaigns/preview`, { ...dto, lang });
  }

  sendCampaignTest(id: string, emails: string[], lang: NewsletterLang | 'all'): Observable<{ sent: number; errors: string[] }> {
    return this.http.post<{ sent: number; errors: string[] }>(`${this.newsletterUrl}/campaigns/${id}/test`, { emails, lang });
  }

  sendCampaign(id: string): Observable<{ queued: number }> {
    return this.http.post<{ queued: number }>(`${this.newsletterUrl}/campaigns/${id}/send`, {});
  }
}
