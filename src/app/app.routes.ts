import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { ManagerGuard } from './guards/manager.guard';
import { shopLangGuard } from './shop/guards/shop-lang.guard';
import { corpLangGuard } from './guards/corp-lang.guard';

const LANDING_SEO = { title: 'Clozzet — Online Clothing Shop & Corporate Apparel in Yerevan', description: 'Shop everyday clothing made in Yerevan, or order branded corporate apparel for your team with logo embroidery and printing. Choose your Clozzet.' };

export const routes: Routes = [

  // ── Root landing (/) ─────────────────────────────────────────────────────
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/landing/landing.component').then(m => m.LandingComponent),
    data: { seo: { ...LANDING_SEO, path: '/' } }
  },

  // ── Legacy unprefixed corporate routes — 301 handled by server.ts ─────────
  // Angular redirectTo is a client-side safety net; the Express middleware handles
  // it server-side before Angular sees the request.
  { path: 'corporate',       redirectTo: '/hy/corporate', pathMatch: 'full' },
  { path: 'about',           redirectTo: '/hy/about',     pathMatch: 'full' },
  { path: 'services',        redirectTo: '/hy/services',  pathMatch: 'full' },
  { path: 'services/:sub',   redirectTo: '/hy/services',  pathMatch: 'full' },
  { path: 'portfolio',       redirectTo: '/hy/portfolio', pathMatch: 'full' },
  { path: 'contact',         redirectTo: '/hy/contact',   pathMatch: 'full' },
  { path: 'privacy',         redirectTo: '/hy/privacy',   pathMatch: 'full' },
  { path: 'terms',           redirectTo: '/hy/terms',     pathMatch: 'full' },
  { path: 'cookies',         redirectTo: '/hy/cookies',   pathMatch: 'full' },

  // ── Authenticated & admin routes ─────────────────────────────────────────
  // These are static paths and must come BEFORE the :lang wildcard routes.
  {
    path: 'dashboard',
    loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [ManagerGuard],
    data: { seo: { noIndex: true } }
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent),
    data: { seo: { noIndex: true } }
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register.component').then(m => m.RegisterComponent),
    data: { seo: { noIndex: true } }
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./pages/reset-password/reset-password.component').then(m => m.ResetPasswordComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'users',
    loadComponent: () => import('./dashboard/pages/user-management/user-management.component').then(m => m.UserManagementComponent),
    canActivate: [AdminGuard]
  },
  {
    path: 'orders',
    loadComponent: () => import('./pages/orders-management/orders-management.component').then(m => m.OrdersManagementComponent),
    canActivate: [ManagerGuard]
  },
  {
    path: 'revenue',
    loadComponent: () => import('./pages/revenue/revenue.component').then(m => m.RevenueComponent),
    canActivate: [AdminGuard]
  },
  {
    path: 'user-management',
    redirectTo: '/users',
    pathMatch: 'full'
  },
  {
    path: 'retail-sales',
    loadComponent: () => import('./dashboard/pages/retail-sales/retail-sales.component').then(m => m.RetailSalesComponent),
    canActivate: [AdminGuard]
  },
  {
    path: 'sales-history',
    loadComponent: () => import('./dashboard/pages/sales-history/sales-history.component').then(m => m.SalesHistoryComponent),
    canActivate: [AdminGuard]
  },
  {
    path: 'crm-dashboard',
    loadComponent: () => import('./pages/crm-dashboard/crm-dashboard.component').then(m => m.CrmDashboardComponent),
    canActivate: [ManagerGuard]
  },
  {
    path: 'customer-profile/:id',
    loadComponent: () => import('./pages/customer-profile/customer-profile.component').then(m => m.CustomerProfileComponent),
    canActivate: [ManagerGuard]
  },
  {
    path: 'meetings',
    loadComponent: () => import('./pages/meetings/meetings.component').then(m => m.MeetingsComponent),
    canActivate: [ManagerGuard]
  },
  {
    path: 'pipeline',
    loadComponent: () => import('./pages/pipeline/pipeline.component').then(m => m.PipelineComponent),
    canActivate: [ManagerGuard]
  },
  {
    path: 'quotes',
    loadComponent: () => import('./pages/quotes/quotes.component').then(m => m.QuotesComponent),
    canActivate: [ManagerGuard]
  },
  {
    path: 'quotes/:id',
    loadComponent: () => import('./pages/quotes/quote-editor/quote-editor.component').then(m => m.QuoteEditorComponent),
    canActivate: [ManagerGuard]
  },
  {
    path: 'expo-sales',
    loadComponent: () => import('./pages/expo-sales/expo-sales.component').then(m => m.ExpoSalesComponent),
    canActivate: [AdminGuard]
  },
  {
    path: '3d-preview',
    loadComponent: () => import('./components/clothing-viewer/clothing-viewer.component').then(m => m.ClothingViewerComponent)
  },
  {
    path: 'configurator',
    loadComponent: () => import('./components/configurator/configurator.component').then(m => m.ConfiguratorComponent)
  },
  {
    path: 'employees',
    loadComponent: () => import('./pages/employees/employees.component').then(m => m.EmployeesComponent),
    canActivate: [AdminGuard]
  },

  // ── HR Module ────────────────────────────────────────────────────────────
  {
    path: 'hr',
    loadComponent: () => import('./pages/hr/hr-layout/hr-layout.component').then(m => m.HrLayoutComponent),
    canActivate: [AdminGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard',    loadComponent: () => import('./pages/hr/hr-dashboard/hr-dashboard.component').then(m => m.HrDashboardComponent) },
      { path: 'employees',    loadComponent: () => import('./pages/hr/hr-employees/hr-employees.component').then(m => m.HrEmployeesComponent) },
      { path: 'employees/new', loadComponent: () => import('./pages/hr/hr-employee-form/hr-employee-form.component').then(m => m.HrEmployeeFormComponent) },
      { path: 'employees/:id', loadComponent: () => import('./pages/hr/hr-employee-profile/hr-employee-profile.component').then(m => m.HrEmployeeProfileComponent) },
      { path: 'employees/:id/edit', loadComponent: () => import('./pages/hr/hr-employee-form/hr-employee-form.component').then(m => m.HrEmployeeFormComponent) },
      { path: 'attendance',   loadComponent: () => import('./pages/hr/hr-attendance/hr-attendance.component').then(m => m.HrAttendanceComponent) },
      { path: 'payroll',      loadComponent: () => import('./pages/hr/hr-payroll/hr-payroll.component').then(m => m.HrPayrollComponent) },
      { path: 'taxes',        loadComponent: () => import('./pages/hr/hr-taxes/hr-taxes.component').then(m => m.HrTaxesComponent) },
      { path: 'reports',      loadComponent: () => import('./pages/hr/hr-reports/hr-reports.component').then(m => m.HrReportsComponent) },
      { path: 'settings',     loadComponent: () => import('./pages/hr/hr-settings/hr-settings.component').then(m => m.HrSettingsComponent) },
    ]
  },
  {
    path: 'manager-kpi',
    loadComponent: () => import('./pages/manager-kpi/manager-kpi.component').then(m => m.ManagerKpiComponent),
    canActivate: [AdminGuard]
  },
  {
    path: 'settings',
    loadComponent: () => import('./pages/settings/settings.component').then(m => m.SettingsComponent),
    canActivate: [ManagerGuard],
    data: { seo: { noIndex: true } }
  },

  // ── Shop Admin (CRM) — /shop-admin/** ────────────────────────────────────
  {
    path: 'shop-admin',
    loadChildren: () =>
      import('./shop-admin/shop-admin.routes').then(m => m.SHOP_ADMIN_ROUTES),
    canActivate: [AdminGuard],
    data: { seo: { noIndex: true } },
  },

  // ── Shop (storefront) — /:lang/shop/** ───────────────────────────────────
  // This must come BEFORE the :lang corporate routes to avoid the shop's
  // /:lang/shop being consumed by the broader :lang/corporate pattern.
  {
    path: ':lang/shop',
    loadComponent: () => import('./shop/layout/shop-layout.component').then(m => m.ShopLayoutComponent),
    canActivate: [shopLangGuard],
    children: [
      { path: '', loadComponent: () => import('./shop/pages/shop-home/shop-home.component').then(m => m.ShopHomeComponent) },
      { path: 'cart', loadComponent: () => import('./shop/pages/shop-cart/shop-cart.component').then(m => m.ShopCartComponent) },
      { path: 'checkout', loadComponent: () => import('./shop/pages/shop-checkout/shop-checkout.component').then(m => m.ShopCheckoutComponent) },
      { path: 'order/:orderNumber', loadComponent: () => import('./shop/pages/shop-order/shop-order.component').then(m => m.ShopOrderComponent) },
      { path: 'account', loadComponent: () => import('./shop/pages/shop-account/shop-account.component').then(m => m.ShopAccountComponent) },
      { path: 'account/orders', loadComponent: () => import('./shop/pages/shop-account/shop-account.component').then(m => m.ShopAccountComponent) },
      { path: 'page/:slug', loadComponent: () => import('./shop/pages/shop-page/shop-page.component').then(m => m.ShopPageComponent) },
      { path: 'about', redirectTo: 'page/about', pathMatch: 'full' },
      { path: 'catalog', loadComponent: () => import('./shop/pages/shop-catalog/shop-catalog.component').then(m => m.ShopCatalogComponent) },
      { path: 'search', loadComponent: () => import('./shop/pages/shop-catalog/shop-catalog.component').then(m => m.ShopCatalogComponent) },
      { path: 'unsubscribe', loadComponent: () => import('./shop/pages/shop-unsubscribe/shop-unsubscribe.component').then(m => m.ShopUnsubscribeComponent) },
      { path: 'not-found', loadComponent: () => import('./shop/pages/shop-not-found/shop-not-found.component').then(m => m.ShopNotFoundComponent) },
      { path: ':categorySlug', loadComponent: () => import('./shop/pages/shop-catalog/shop-catalog.component').then(m => m.ShopCatalogComponent) },
      { path: ':categorySlug/:productSlug', loadComponent: () => import('./shop/pages/shop-product/shop-product.component').then(m => m.ShopProductComponent) },
      { path: '**', loadComponent: () => import('./shop/pages/shop-not-found/shop-not-found.component').then(m => m.ShopNotFoundComponent) },
    ],
  },

  // ── Language-prefixed corporate routes: /:lang/... ───────────────────────
  // Guard validates :lang is 'hy' or 'en'; anything else falls through to 404.
  // These come AFTER all static routes and /:lang/shop so they don't shadow them.
  {
    path: ':lang',
    pathMatch: 'full',
    canActivate: [corpLangGuard],
    loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent),
  },
  {
    path: ':lang/corporate',
    canActivate: [corpLangGuard],
    loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent),
  },
  {
    path: ':lang/about',
    canActivate: [corpLangGuard],
    loadComponent: () => import('./pages/about/about.component').then(m => m.AboutComponent),
  },
  {
    path: ':lang/services',
    canActivate: [corpLangGuard],
    loadComponent: () => import('./pages/services/services.component').then(m => m.ServicesPageComponent),
  },
  {
    path: ':lang/portfolio',
    canActivate: [corpLangGuard],
    loadComponent: () => import('./pages/portfolio/portfolio.component').then(m => m.PortfolioComponent),
  },
  {
    path: ':lang/contact',
    canActivate: [corpLangGuard],
    loadComponent: () => import('./pages/contact/contact.component').then(m => m.ContactComponent),
  },
  {
    path: ':lang/privacy',
    canActivate: [corpLangGuard],
    loadComponent: () => import('./pages/legal/legal.component').then(m => m.LegalComponent),
    data: { doc: 'privacy' },
  },
  {
    path: ':lang/terms',
    canActivate: [corpLangGuard],
    loadComponent: () => import('./pages/legal/legal.component').then(m => m.LegalComponent),
    data: { doc: 'terms' },
  },
  {
    path: ':lang/cookies',
    canActivate: [corpLangGuard],
    loadComponent: () => import('./pages/legal/legal.component').then(m => m.LegalComponent),
    data: { doc: 'cookies' },
  },

  // ── 404 — must be last ────────────────────────────────────────────────────
  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found.component').then(m => m.NotFoundComponent),
    data: { seo: { title: 'Page Not Found | Clozzet', description: 'The page you requested could not be found.', noIndex: true } }
  }
];
