import { inject } from '@angular/core';
import { CanActivateFn, ActivatedRouteSnapshot, Router } from '@angular/router';
import { TranslationService } from '../services/translation.service';
import { isCorpLang, CORP_LANG_TO_I18N } from '../pages/corporate-seo';

/**
 * Guard for language-prefixed corporate routes (/:lang/about etc.).
 * Accepts 'hy' and 'en'. Rejects 'ru' and anything else so those
 * fall through to the 404 handler (the shop uses its own lang guard).
 */
export const corpLangGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const lang = route.paramMap.get('lang') ?? '';

  // 'ru' and other non-corporate langs → fall through to 404
  if (!isCorpLang(lang)) {
    return false;
  }

  // Switch the i18n service so SSR translations render in the right language.
  const i18n = inject(TranslationService);
  i18n.switchLanguage(CORP_LANG_TO_I18N[lang]);

  return true;
};
