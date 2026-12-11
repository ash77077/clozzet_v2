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
];
