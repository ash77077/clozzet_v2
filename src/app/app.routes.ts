import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { ManagerGuard } from './guards/manager.guard';

// ─── Shared SEO data per public page ────────────────────────────────────────
const HOME_SEO   = { title: 'Corporate Clothing & Branded Workwear in Yerevan | Clozzet', description: 'Custom branded apparel for teams and businesses in Armenia. Design, private label and white label manufacturing, from 7-day production. Free quote in 24 hours.' };
const ABOUT_SEO  = { title: 'About Clozzet | Corporate Apparel Manufacturer in Yerevan', description: 'Learn how Clozzet crafts premium branded workwear for Armenian and international businesses — design, manufacturing and fulfilment under one roof.' };
const PRODUCTS_SEO = { title: 'Custom Branded Apparel Products | Clozzet', description: 'Browse our range of custom T-shirts, polos, hoodies, caps, jackets and promotional items. All products available for private label and white label manufacturing.' };
const SERVICES_SEO = { title: 'Custom Apparel Services — Bulk Orders & Design | Clozzet', description: 'End-to-end branded apparel services: bulk order fulfilment, logo embroidery, screen printing, custom design and private label manufacturing in Armenia.' };
const PORTFOLIO_SEO = { title: 'Portfolio | Clozzet', description: 'See examples of branded workwear, custom apparel and promotional products produced by Clozzet for businesses across Armenia and beyond.' };
const CONTACT_SEO  = { title: 'Contact Clozzet | Get a Free Quote on Branded Workwear', description: 'Get in touch with the Clozzet team. Request a free custom apparel quote, ask about bulk orders, or visit us in Yerevan. Response within 24 hours.' };
const PRIVACY_SEO  = { title: 'Privacy Policy | Clozzet', description: 'How Clozzet collects, uses and protects your personal data.' };
const TERMS_SEO    = { title: 'Terms of Service | Clozzet', description: 'The terms that govern your use of the Clozzet website and any order placed with Clozzet.' };
const COOKIES_SEO  = { title: 'Cookie Policy | Clozzet', description: 'How Clozzet uses cookies and similar technologies on this website.' };

export const routes: Routes = [

  // ── Public routes ────────────────────────────────────────────────────────
  {
    path: '',
    loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent),
    data: { seo: { ...HOME_SEO, path: '/' } }
  },
  {
    path: 'about',
    loadComponent: () => import('./pages/about/about.component').then(m => m.AboutComponent),
    data: { seo: { ...ABOUT_SEO, path: '/about' } }
  },
  {
    path: 'products',
    loadComponent: () => import('./pages/products/products.component').then(m => m.ProductsPageComponent),
    data: { seo: { ...PRODUCTS_SEO, path: '/products' } }
  },
  {
    path: 'products/:id',
    loadComponent: () => import('./pages/products/products.component').then(m => m.ProductsPageComponent)
  },
  {
    path: 'services',
    loadComponent: () => import('./pages/services/services.component').then(m => m.ServicesPageComponent),
    data: { seo: { ...SERVICES_SEO, path: '/services' } }
  },
  {
    path: 'services/bulk-orders',
    loadComponent: () => import('./pages/services/services.component').then(m => m.ServicesPageComponent)
  },
  {
    path: 'services/design',
    loadComponent: () => import('./pages/services/services.component').then(m => m.ServicesPageComponent)
  },
  {
    path: 'services/embroidery',
    loadComponent: () => import('./pages/services/services.component').then(m => m.ServicesPageComponent)
  },
  {
    path: 'services/printing',
    loadComponent: () => import('./pages/services/services.component').then(m => m.ServicesPageComponent)
  },
  {
    path: 'portfolio',
    loadComponent: () => import('./pages/portfolio/portfolio.component').then(m => m.PortfolioComponent),
    data: { seo: { ...PORTFOLIO_SEO, path: '/portfolio' } }
  },
  {
    path: 'contact',
    loadComponent: () => import('./pages/contact/contact.component').then(m => m.ContactComponent),
    data: { seo: { ...CONTACT_SEO, path: '/contact' } }
  },
  {
    path: 'privacy',
    loadComponent: () => import('./pages/legal/legal.component').then(m => m.LegalComponent),
    data: { doc: 'privacy', seo: { ...PRIVACY_SEO, path: '/privacy' } }
  },
  {
    path: 'terms',
    loadComponent: () => import('./pages/legal/legal.component').then(m => m.LegalComponent),
    data: { doc: 'terms', seo: { ...TERMS_SEO, path: '/terms' } }
  },
  {
    path: 'cookies',
    loadComponent: () => import('./pages/legal/legal.component').then(m => m.LegalComponent),
    data: { doc: 'cookies', seo: { ...COOKIES_SEO, path: '/cookies' } }
  },

  // ── Authenticated & admin routes ─────────────────────────────────────────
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
    path: 'product-order',
    loadComponent: () => import('./pages/product-order/product-order.component').then(m => m.ProductOrderComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'product-management',
    loadComponent: () => import('./dashboard/pages/product-management/product-management.component').then(m => m.ProductManagementComponent),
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
    path: 'my-orders',
    loadComponent: () => import('./pages/my-orders/my-orders.component').then(m => m.MyOrdersComponent),
    canActivate: [AuthGuard]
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
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/hr/hr-dashboard/hr-dashboard.component').then(m => m.HrDashboardComponent),
      },
      {
        path: 'employees',
        loadComponent: () => import('./pages/hr/hr-employees/hr-employees.component').then(m => m.HrEmployeesComponent),
      },
      {
        path: 'employees/new',
        loadComponent: () => import('./pages/hr/hr-employee-form/hr-employee-form.component').then(m => m.HrEmployeeFormComponent),
      },
      {
        path: 'employees/:id',
        loadComponent: () => import('./pages/hr/hr-employee-profile/hr-employee-profile.component').then(m => m.HrEmployeeProfileComponent),
      },
      {
        path: 'employees/:id/edit',
        loadComponent: () => import('./pages/hr/hr-employee-form/hr-employee-form.component').then(m => m.HrEmployeeFormComponent),
      },
      {
        path: 'attendance',
        loadComponent: () => import('./pages/hr/hr-attendance/hr-attendance.component').then(m => m.HrAttendanceComponent),
      },
      {
        path: 'payroll',
        loadComponent: () => import('./pages/hr/hr-payroll/hr-payroll.component').then(m => m.HrPayrollComponent),
      },
      {
        path: 'taxes',
        loadComponent: () => import('./pages/hr/hr-taxes/hr-taxes.component').then(m => m.HrTaxesComponent),
      },
      {
        path: 'reports',
        loadComponent: () => import('./pages/hr/hr-reports/hr-reports.component').then(m => m.HrReportsComponent),
      },
      {
        path: 'settings',
        loadComponent: () => import('./pages/hr/hr-settings/hr-settings.component').then(m => m.HrSettingsComponent),
      },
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
    canActivate: [AdminGuard],
    data: { seo: { noIndex: true } }
  },

  // ── 404 — must be last ────────────────────────────────────────────────────
  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found.component').then(m => m.NotFoundComponent),
    data: { seo: { title: 'Page Not Found | Clozzet', description: 'The page you requested could not be found.', noIndex: true } }
  }
];
