import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // ── Authenticated / CRM routes — always render on the client ────────────────
  { path: 'dashboard',              renderMode: RenderMode.Client },
  { path: 'users',                  renderMode: RenderMode.Client },
  { path: 'orders',                 renderMode: RenderMode.Client },
  { path: 'revenue',                renderMode: RenderMode.Client },
  { path: 'settings',               renderMode: RenderMode.Client },
  { path: 'crm-dashboard',          renderMode: RenderMode.Client },
  { path: 'customer-profile/:id',   renderMode: RenderMode.Client },
  { path: 'meetings',               renderMode: RenderMode.Client },
  { path: 'pipeline',               renderMode: RenderMode.Client },
  { path: 'quotes',                 renderMode: RenderMode.Client },
  { path: 'quotes/:id',             renderMode: RenderMode.Client },
  { path: 'retail-sales',           renderMode: RenderMode.Client },
  { path: 'sales-history',          renderMode: RenderMode.Client },
  { path: 'employees',              renderMode: RenderMode.Client },
  { path: 'manager-kpi',            renderMode: RenderMode.Client },
  { path: 'expo-sales',             renderMode: RenderMode.Client },
  // HR module — nested routes; wildcard covers all children
  { path: 'hr',                     renderMode: RenderMode.Client },
  { path: 'hr/dashboard',           renderMode: RenderMode.Client },
  { path: 'hr/employees',           renderMode: RenderMode.Client },
  { path: 'hr/attendance',          renderMode: RenderMode.Client },
  { path: 'hr/payroll',             renderMode: RenderMode.Client },
  { path: 'hr/taxes',               renderMode: RenderMode.Client },
  { path: 'hr/reports',             renderMode: RenderMode.Client },
  { path: 'hr/settings',            renderMode: RenderMode.Client },
  { path: 'hr/**',                  renderMode: RenderMode.Client },
  // Heavy DOM / WebGL routes — always client-side
  { path: '3d-preview',             renderMode: RenderMode.Client },
  { path: 'configurator',           renderMode: RenderMode.Client },
  // Auth routes — no SEO value, run on client
  { path: 'login',                  renderMode: RenderMode.Client },
  { path: 'register',               renderMode: RenderMode.Client },
  { path: 'reset-password',         renderMode: RenderMode.Client },

  // ── Public / marketing routes — render on the server for SEO ───────────────
  { path: '',                       renderMode: RenderMode.Server },

  // Language-prefixed corporate pages
  { path: ':lang',                  renderMode: RenderMode.Server },
  { path: ':lang/corporate',        renderMode: RenderMode.Server },
  { path: ':lang/about',            renderMode: RenderMode.Server },
  { path: ':lang/services',         renderMode: RenderMode.Server },
  { path: ':lang/portfolio',        renderMode: RenderMode.Server },
  { path: ':lang/contact',          renderMode: RenderMode.Server },
  { path: ':lang/privacy',          renderMode: RenderMode.Server },
  { path: ':lang/terms',            renderMode: RenderMode.Server },
  { path: ':lang/cookies',          renderMode: RenderMode.Server },

  // Legacy unprefixed routes — handled by server.ts 301 redirect before Angular;
  // kept here as Server mode so the redirect fires from SSR if Angular sees them.
  { path: 'corporate',              renderMode: RenderMode.Server },
  { path: 'about',                  renderMode: RenderMode.Server },
  { path: 'services',               renderMode: RenderMode.Server },
  { path: 'services/**',            renderMode: RenderMode.Server },
  { path: 'portfolio',              renderMode: RenderMode.Server },
  { path: 'contact',                renderMode: RenderMode.Server },
  { path: 'privacy',                renderMode: RenderMode.Server },
  { path: 'terms',                  renderMode: RenderMode.Server },
  { path: 'cookies',                renderMode: RenderMode.Server },

  // ── Shop routes — SSR'd for SEO ─────────────────────────────────────────────
  { path: ':lang/shop',             renderMode: RenderMode.Server },
  { path: ':lang/shop/**',          renderMode: RenderMode.Server },

  // ── Shop Admin — CRM, always render on the client ─────────────────────────
  { path: 'shop-admin',             renderMode: RenderMode.Client },
  { path: 'shop-admin/**',          renderMode: RenderMode.Client },

  // ── Fallback ────────────────────────────────────────────────────────────────
  // SSR so the not-found component can set an HTTP 404 response status.
  { path: '**',                     renderMode: RenderMode.Server },
];
