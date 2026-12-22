import { isDevMode } from '@angular/core';
import { TranslateLoader } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Server-side TranslateLoader that reads i18n JSON files directly from the
 * filesystem instead of making HTTP calls. Used only during SSR.
 */
export class TranslateFsLoader implements TranslateLoader {
  getTranslation(lang: string): Observable<any> {
    try {
      const filePath = join(
        process.cwd(),
        // `ng serve` must read the sources: dist holds the previous build's texts
        isDevMode() ? 'src/assets/i18n' : 'dist/clozzet_v2/browser/assets/i18n',
        `${lang}.json`
      );
      const data = JSON.parse(readFileSync(filePath, 'utf8'));
      return of(data);
    } catch {
      // Return empty translations if the file is not found (e.g. during first build)
      return of({});
    }
  }
}
