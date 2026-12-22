import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ShopApiService, ShopCategory } from '../../services/shop-api.service';
import { formatAmd } from '../../utils/money';

@Component({
  selector: 'app-shop-footer',
  standalone: true,
  imports: [TranslateModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-footer.component.html',
  styleUrls: ['./shop-footer.component.scss'],
})
export class ShopFooterComponent {
  private route = inject(ActivatedRoute);
  private api = inject(ShopApiService);

  readonly currentYear = new Date().getFullYear();
  readonly lang = this.route.snapshot.paramMap.get('lang') ?? this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';

  readonly categories = toSignal(this.api.getCategories(this.lang), {
    initialValue: [] as ShopCategory[],
  });

  private readonly settings = toSignal(this.api.getPublicSettings(), { initialValue: null });
  readonly freeDeliveryAmount = () => formatAmd(this.settings()?.freeDeliveryThreshold ?? 0);

  // ── Newsletter ────────────────────────────────────────────────────────────
  readonly nlEmail = signal('');
  readonly nlState = signal<'idle' | 'sending' | 'done' | 'invalid' | 'error'>('idle');

  subscribe(event: Event): void {
    event.preventDefault();
    const email = this.nlEmail().trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      this.nlState.set('invalid');
      return;
    }
    this.nlState.set('sending');
    this.api.subscribeNewsletter(email, this.lang).subscribe({
      next: () => {
        this.nlState.set('done');
        this.nlEmail.set('');
      },
      error: () => this.nlState.set('error'),
    });
  }
}
