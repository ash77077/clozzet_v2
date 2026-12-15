import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ShopApiService, ShopCategory } from '../../services/shop-api.service';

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
  readonly lang = this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';

  readonly categories = toSignal(this.api.getCategories(this.lang), {
    initialValue: [] as ShopCategory[],
  });
}
