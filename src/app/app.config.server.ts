import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { TranslateLoader } from '@ngx-translate/core';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { API_BASE_URL } from './tokens/api-base-url.token';
import { TranslateFsLoader } from './loaders/translate-fs.loader';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    // On the server use the internal API URL to avoid loopback latency or firewall issues
    {
      provide: API_BASE_URL,
      useFactory: () => process.env['INTERNAL_API_URL'] ?? 'http://127.0.0.1:3000/api'
    },
    // Server-side translate loader reads JSON files from the filesystem
    // so translations are available during SSR without HTTP calls to itself
    {
      provide: TranslateLoader,
      useClass: TranslateFsLoader
    }
  ]
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
