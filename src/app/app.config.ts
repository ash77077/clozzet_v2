import { ApplicationConfig, provideZoneChangeDetection, importProvidersFrom, APP_INITIALIZER, PLATFORM_ID, inject } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { AuthInterceptor } from './interceptors/auth.interceptor';
import { shopRetryInterceptor } from './shop/interceptors/shop-retry.interceptor';
import Aura from '@primeuix/themes/aura';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { providePrimeNG } from 'primeng/config';
import { provideAnimations } from '@angular/platform-browser/animations';

// Google Analytics 4 Integration
import { NgxGoogleAnalyticsModule, NgxGoogleAnalyticsRouterModule } from 'ngx-google-analytics';
import { environment } from '../environments/environment';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideCloudinaryLoader } from '@angular/common';
import { API_BASE_URL } from './tokens/api-base-url.token';

function preloadTranslations(translate: TranslateService, platformId: object): () => Promise<void> {
  return async () => {
    translate.setDefaultLang('en');
    let lang: string = 'en';
    if (isPlatformBrowser(platformId)) {
      const saved = localStorage.getItem('language');
      if (saved === 'en' || saved === 'am') {
        lang = saved;
      }
    }
    await firstValueFrom(translate.use(lang));
  };
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideAnimations(),
    provideHttpClient(
      withInterceptors([AuthInterceptor, shopRetryInterceptor]),
      withFetch(),
    ),
    providePrimeNG({
      theme: {
        preset: Aura,
        options: { darkModeSelector: 'body.dark-mode' },
      },
    }),
    provideTranslateService({
      loader: provideTranslateHttpLoader(),
    }),
    {
      provide: APP_INITIALIZER,
      useFactory: preloadTranslations,
      deps: [TranslateService, PLATFORM_ID],
      multi: true
    },
    provideClientHydration(withEventReplay()),
    provideCloudinaryLoader(`https://res.cloudinary.com/${environment.cloudinaryCloudName}`),
    { provide: API_BASE_URL, useValue: environment.apiUrl },
    // Only register GA when a real measurement ID is configured
    ...(environment.googleAnalyticsId && !environment.googleAnalyticsId.includes('X')
      ? [importProvidersFrom([
          NgxGoogleAnalyticsModule.forRoot(environment.googleAnalyticsId),
          NgxGoogleAnalyticsRouterModule
        ])]
      : [])
  ]
};
