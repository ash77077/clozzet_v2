import { Routes } from '@angular/router';
import { unsavedChangesGuard } from './guards/unsaved-changes.guard';

export const SHOP_ADMIN_ROUTES: Routes = [
  { path: '', redirectTo: 'products', pathMatch: 'full' },
  {
    path: 'categories',
    loadComponent: () =>
      import('./pages/shop-admin-categories/shop-admin-categories.component').then(
        (m) => m.ShopAdminCategoriesComponent,
      ),
  },
  {
    path: 'products',
    loadComponent: () =>
      import('./pages/shop-admin-products/shop-admin-products.component').then(
        (m) => m.ShopAdminProductsComponent,
      ),
  },
  {
    path: 'products/new',
    loadComponent: () =>
      import('./pages/shop-admin-product-editor/shop-admin-product-editor.component').then(
        (m) => m.ShopAdminProductEditorComponent,
      ),
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: 'products/:id',
    loadComponent: () =>
      import('./pages/shop-admin-product-editor/shop-admin-product-editor.component').then(
        (m) => m.ShopAdminProductEditorComponent,
      ),
    canDeactivate: [unsavedChangesGuard],
  },
  {
    path: 'orders',
    loadComponent: () =>
      import('./pages/shop-admin-orders/shop-admin-orders.component').then(
        (m) => m.ShopAdminOrdersComponent,
      ),
  },
  {
    path: 'orders/:orderNumber',
    loadComponent: () =>
      import('./pages/shop-admin-order-detail/shop-admin-order-detail.component').then(
        (m) => m.ShopAdminOrderDetailComponent,
      ),
  },
  {
    path: 'promo-codes',
    loadComponent: () =>
      import('./pages/shop-admin-promo-codes/shop-admin-promo-codes.component').then(
        (m) => m.ShopAdminPromoCodesComponent,
      ),
  },
  {
    path: 'newsletter',
    loadComponent: () =>
      import('./pages/shop-admin-newsletter/shop-admin-newsletter.component').then(
        (m) => m.ShopAdminNewsletterComponent,
      ),
  },
  {
    path: 'customers',
    loadComponent: () =>
      import('./pages/shop-admin-customers/shop-admin-customers.component').then(
        (m) => m.ShopAdminCustomersComponent,
      ),
  },
  {
    path: 'customers/:id',
    loadComponent: () =>
      import('./pages/shop-admin-customer-detail/shop-admin-customer-detail.component').then(
        (m) => m.ShopAdminCustomerDetailComponent,
      ),
  },
  {
    path: 'banners',
    loadComponent: () =>
      import('./pages/shop-admin-banners/shop-admin-banners.component').then(
        (m) => m.ShopAdminBannersComponent,
      ),
  },
  {
    path: 'pages',
    loadComponent: () =>
      import('./pages/shop-admin-pages/shop-admin-pages.component').then(
        (m) => m.ShopAdminPagesComponent,
      ),
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./pages/shop-admin-settings/shop-admin-settings.component').then(
        (m) => m.ShopAdminSettingsComponent,
      ),
  },
  {
    path: 'reports',
    loadComponent: () =>
      import('./pages/shop-admin-reports/shop-admin-reports.component').then(
        (m) => m.ShopAdminReportsComponent,
      ),
  },
];

