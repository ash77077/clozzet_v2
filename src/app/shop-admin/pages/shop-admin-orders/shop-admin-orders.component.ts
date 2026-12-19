import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { PaginatorModule } from 'primeng/paginator';
import { MessageService } from 'primeng/api';

import {
  ShopAdminService,
  AdminOrder,
  AdminOrderFilters,
} from '../../services/shop-admin.service';
import { ORDER_STATUSES, orderStatusSeverity } from '../../utils/order-status';

@Component({
  selector: 'app-shop-admin-orders',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TranslateModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
    TagModule,
    ToastModule,
    PaginatorModule,
  ],
  providers: [MessageService],
  templateUrl: './shop-admin-orders.component.html',
  styleUrls: ['./shop-admin-orders.component.scss'],
})
export class ShopAdminOrdersComponent implements OnInit {
  private api = inject(ShopAdminService);
  private router = inject(Router);
  private toast = inject(MessageService);
  private translate = inject(TranslateService);

  readonly items = signal<AdminOrder[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly limit = signal(20);
  readonly loading = signal(false);

  readonly filters = signal<AdminOrderFilters>({
    status: '',
    search: '',
    page: 1,
    limit: 20,
  });

  searchDraft = '';
  private searchTimer?: ReturnType<typeof setTimeout>;

  readonly statusOptions = computed(() => [
    { label: this.translate.instant('shopAdmin.orders.statusAll'), value: '' },
    ...ORDER_STATUSES.map((s) => ({
      label: this.translate.instant(`shopAdmin.orders.status.${s}`),
      value: s,
    })),
  ]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    const f = { ...this.filters(), page: this.page(), limit: this.limit() };
    this.api.getOrders(f).subscribe({
      next: (res) => {
        this.items.set(res.items ?? []);
        this.total.set(res.total ?? 0);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to load orders',
        });
      },
    });
  }

  resetAndLoad(): void {
    this.page.set(1);
    this.load();
  }

  onSearchChange(): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.filters.update((f) => ({
        ...f,
        search: this.searchDraft || undefined,
      }));
      this.resetAndLoad();
    }, 300);
  }

  onStatusChange(value: string): void {
    this.filters.update((f) => ({ ...f, status: value || undefined }));
    this.resetAndLoad();
  }

  onPageChange(event: any): void {
    const first = event?.first ?? 0;
    const rows = event?.rows ?? this.limit();
    this.limit.set(rows);
    this.page.set(Math.floor(first / rows) + 1);
    this.load();
  }

  openOrder(order: AdminOrder): void {
    this.router.navigate(['/shop-admin/orders', order.orderNumber]);
  }

  statusSeverity(status: string): 'success' | 'warn' | 'secondary' | 'info' | 'danger' {
    return orderStatusSeverity(status);
  }

  statusLabel(status: string): string {
    const key = `shopAdmin.orders.status.${status}`;
    const value = this.translate.instant(key);
    return value === key ? status : value;
  }

  formatPrice(amount: number): string {
    if (amount == null) return '—';
    return `${new Intl.NumberFormat('hy-AM').format(amount)} ֏`;
  }

  customerName(o: AdminOrder): string {
    const parts = [o?.contact?.firstName, o?.contact?.lastName].filter(Boolean);
    return parts.join(' ') || '—';
  }

  deliveryLabel(method: string): string {
    const key = `shopAdmin.orders.delivery.${method}`;
    const value = this.translate.instant(key);
    return value === key ? method : value;
  }
}
