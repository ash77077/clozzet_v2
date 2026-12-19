import { InjectionToken } from '@angular/core';

/** Injection token for the API base URL.
 *  - Browser: resolved from environment.apiUrl (provided in app.config.ts)
 *  - Server: resolved from process.env['INTERNAL_API_URL'] (provided in app.config.server.ts)
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');
