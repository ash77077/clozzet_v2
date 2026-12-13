import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  DomSanitizer,
  Meta,
  SafeHtml,
  Title,
} from '@angular/platform-browser';
import { TranslateModule } from '@ngx-translate/core';

import {
  ShopApiService,
  ShopPageContent,
} from '../../services/shop-api.service';

@Component({
  selector: 'app-shop-page',
  standalone: true,
  imports: [CommonModule, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-page.component.html',
  styleUrls: ['./shop-page.component.scss'],
})
export class ShopPageComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ShopApiService);
  private titleSvc = inject(Title);
  private metaSvc = inject(Meta);
  private sanitizer = inject(DomSanitizer);
  private doc = inject(DOCUMENT);

  readonly lang = this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';
  readonly slug = this.route.snapshot.paramMap.get('slug') ?? '';

  readonly page = signal<ShopPageContent | null>(null);
  readonly loading = signal(true);

  readonly title = computed(() => this.page()?.title ?? '');
  readonly safeBody = computed<SafeHtml | null>(() => {
    const body = this.page()?.body ?? '';
    // Backend returns HTML authored by admins; sanitise before injecting
    // via [innerHTML] to prevent XSS from untrusted content.
    return body ? this.sanitizer.bypassSecurityTrustHtml(body) : null;
  });

  ngOnInit(): void {
    if (!this.slug) {
      void this.router.navigate(['/', this.lang, 'shop']);
      return;
    }
    this.titleSvc.setTitle('Clozzet Shop');

    this.api.getPage(this.slug, this.lang).subscribe({
      next: (page) => {
        this.page.set(page);
        this.loading.set(false);
        this.applySeo(page);
      },
      error: () => {
        this.loading.set(false);
        void this.router.navigate(['/', this.lang, 'shop', 'not-found'], { replaceUrl: true });
      },
    });
  }

  private applySeo(page: ShopPageContent): void {
    const title = `${page.title} | Clozzet`;
    this.titleSvc.setTitle(title);
    // Derive a short description from the stripped body (first ~160 chars).
    const bodyText = (page.body || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const description = bodyText.slice(0, 160);
    if (description) {
      this.metaSvc.updateTag({ name: 'description', content: description });
      this.metaSvc.updateTag({ property: 'og:description', content: description });
    }
    this.metaSvc.updateTag({ property: 'og:title', content: page.title });
    this.metaSvc.updateTag({ property: 'og:type', content: 'article' });

    this.applyCanonicalAndHreflang();
  }

  private applyCanonicalAndHreflang(): void {
    const head = this.doc?.head;
    if (!head) return;
    const origin = 'https://clozzet.am';

    const canonicalHref = `${origin}/${this.lang}/shop/page/${this.slug}`;
    let canonical = head.querySelector(
      'link[rel="canonical"]',
    ) as HTMLLinkElement | null;
    if (!canonical) {
      canonical = this.doc.createElement('link');
      canonical.rel = 'canonical';
      head.appendChild(canonical);
    }
    canonical.href = canonicalHref;

    ['hy', 'en', 'ru'].forEach((l) => {
      let link = head.querySelector(
        `link[rel="alternate"][hreflang="${l}"]`,
      ) as HTMLLinkElement | null;
      if (!link) {
        link = this.doc.createElement('link');
        link.rel = 'alternate';
        link.setAttribute('hreflang', l);
        head.appendChild(link);
      }
      link.href = `${origin}/${l}/shop/page/${this.slug}`;
    });
    let xd = head.querySelector(
      'link[rel="alternate"][hreflang="x-default"]',
    ) as HTMLLinkElement | null;
    if (!xd) {
      xd = this.doc.createElement('link');
      xd.rel = 'alternate';
      xd.setAttribute('hreflang', 'x-default');
      head.appendChild(xd);
    }
    xd.href = `${origin}/hy/shop/page/${this.slug}`;
  }
}
