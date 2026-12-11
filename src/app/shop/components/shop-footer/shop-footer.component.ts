import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-shop-footer',
  standalone: true,
  imports: [TranslateModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shop-footer.component.html',
  styleUrls: ['./shop-footer.component.scss'],
})
export class ShopFooterComponent {
  readonly currentYear = new Date().getFullYear();
}
