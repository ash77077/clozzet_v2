import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import {
  ShopAdminService,
  AdminCustomer,
  AdminOrder,
} from '../../services/shop-admin.service';
import { orderStatusSeverity } from '../../utils/order-status';

@Component({
  selector: 'app-shop-admin-customer-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    TranslateModule,
    ButtonModule,
    TableModule,
    TagModule,
    ToastModule,
  ],
  providers: [MessageService],
  templateUrl: './shop-admin-customer-detail.component.html',
  styleUrls: ['./shop-admin-customer-detail.component.scss'],
})
export class ShopAdminCustomerDetailComponent implements OnInit {
  private api = inject(ShopAdminService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(MessageService);
  private translate = inject(TranslateService);

  readonly customer = signal<AdminCustomer | null>(null);
  readonly orders = signal<AdminOrder[]>([]);
  readonly loading = signal(false);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.load(id);
  }

  load(id: string): void {
    this.loading.set(true);
    this.api.getCustomer(id).subscribe({
      next: (res) => {
        this.customer.set(res.customer);
        this.orders.set(res.orders ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to load customer',
        });
      },
    });
  }

  back(): void {
    this.router.navigate(['/shop-admin/customers']);
  }

  openOrder(o: AdminOrder): void {
    this.router.navigate(['/shop-admin/orders', o.orderNumber]);
  }

  fullName(c: AdminCustomer): string {
    const parts = [c.firstName, c.lastName].filter(Boolean);
    return parts.join(' ') || '—';
  }

  formatPrice(amount: number | null | undefined): string {
    if (amount == null) return '—';
    return `${new Intl.NumberFormat('hy-AM').format(amount)} ֏`;
  }

  statusSeverity(status: string): 'success' | 'warn' | 'secondary' | 'info' | 'danger' {
    return orderStatusSeverity(status);
  }

  statusLabel(status: string): string {
    const key = `shopAdmin.orders.status.${status}`;
    const value = this.translate.instant(key);
    return value === key ? status : value;
  }
}
