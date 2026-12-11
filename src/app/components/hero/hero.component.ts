import { Component, OnInit, OnDestroy, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser, CommonModule, DOCUMENT } from '@angular/common';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { NgxGoogleAnalyticsModule } from 'ngx-google-analytics';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule, TranslateModule, NgxGoogleAnalyticsModule],
  templateUrl: './hero.component.html',
  styleUrls: ['./hero.component.scss']
})
export class HeroComponent implements OnInit, OnDestroy {
  isDesktop = true;
  private bpSub?: Subscription;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly doc = inject(DOCUMENT);

  constructor(private bp: BreakpointObserver, private router: Router) {}

  ngOnInit(): void {
    this.bpSub = this.bp.observe('(min-width: 993px)').subscribe(result => {
      this.isDesktop = result.matches;
    });
  }

  ngOnDestroy(): void {
    this.bpSub?.unsubscribe();
  }

  scrollToQuote(): void {
    if (!this.isBrowser) return;
    const element = this.doc.getElementById('quote-section');
    if (element) element.scrollIntoView({ behavior: 'smooth' });
  }

  scrollToProducts(): void {
    if (!this.isBrowser) return;
    const el = this.doc.getElementById('products-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      this.router.navigate(['/products']);
    }
  }
}
