import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-shop-not-found',
  standalone: true,
  imports: [RouterLink, TranslateModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-not-found.component.html',
  styleUrls: ['./shop-not-found.component.scss'],
})
export class ShopNotFoundComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private meta = inject(Meta);
  private titleSvc = inject(Title);

  readonly lang = this.route.snapshot.parent?.paramMap.get('lang') ?? 'hy';

  ngOnInit(): void {
    this.titleSvc.setTitle('Page not found | Clozzet Shop');
    this.meta.updateTag({ name: 'robots', content: 'noindex,nofollow' });
  }
}
