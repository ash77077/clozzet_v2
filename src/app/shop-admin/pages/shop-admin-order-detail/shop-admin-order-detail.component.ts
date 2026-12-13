import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { DialogModule } from 'primeng/dialog';
import { TextareaModule } from 'primeng/textarea';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';

import {
  ShopAdminService,
  AdminOrder,
} from '../../services/shop-admin.service';
import { ORDER_STATUSES, orderStatusSeverity } from '../../utils/order-status';

@Component({
  selector: 'app-shop-admin-order-detail',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TranslateModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
    DialogModule,
    TextareaModule,
    TagModule,
    ToastModule,
    ConfirmDialogModule,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './shop-admin-order-detail.component.html',
  styleUrls: ['./shop-admin-order-detail.component.scss'],
})
export class ShopAdminOrderDetailComponent implements OnInit {
  private api = inject(ShopAdminService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(MessageService);
  private confirm = inject(ConfirmationService);
  private translate = inject(TranslateService);

  readonly order = signal<AdminOrder | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly refunding = signal(false);
  readonly statusDialogOpen = signal(false);

  newStatus: string | null = null;
  statusNote = '';

  readonly statusOptions = computed(() =>
    ORDER_STATUSES.map((s) => ({
      label: this.translate.instant(`shopAdmin.orders.status.${s}`),
      value: s,
    })),
  );

  ngOnInit(): void {
    const orderNumber = this.route.snapshot.paramMap.get('orderNumber');
    if (orderNumber) this.load(orderNumber);
  }

  load(orderNumber: string): void {
    this.loading.set(true);
    this.api.getOrder(orderNumber).subscribe({
      next: (res) => {
        this.order.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to load order',
        });
      },
    });
  }

  statusLabel(status: string): string {
    const key = `shopAdmin.orders.status.${status}`;
    const value = this.translate.instant(key);
    return value === key ? status : value;
  }

  statusSeverity(status: string): 'success' | 'warn' | 'secondary' | 'info' | 'danger' {
    return orderStatusSeverity(status);
  }

  deliveryLabel(method?: string): string {
    if (!method) return '—';
    const key = `shopAdmin.orders.delivery.${method}`;
    const value = this.translate.instant(key);
    return value === key ? method : value;
  }

  formatPrice(amount: number | undefined | null): string {
    if (amount == null) return '—';
    return `${new Intl.NumberFormat('hy-AM').format(amount)} ֏`;
  }

  openStatusDialog(): void {
    this.newStatus = this.order()?.status ?? null;
    this.statusNote = '';
    this.statusDialogOpen.set(true);
  }

  saveStatus(): void {
    const o = this.order();
    if (!o || !this.newStatus) return;

    this.saving.set(true);
    this.api
      .updateOrderStatus(o.orderNumber, this.newStatus, this.statusNote || undefined)
      .subscribe({
        next: (updated) => {
          this.order.set(updated);
          this.saving.set(false);
          this.statusDialogOpen.set(false);
          this.toast.add({
            severity: 'success',
            summary: this.translate.instant('common.success'),
            detail: this.translate.instant('shopAdmin.orders.saved'),
          });
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.add({
            severity: 'error',
            summary: this.translate.instant('common.error'),
            detail: err?.error?.message ?? 'Failed to update',
          });
        },
      });
  }

  askRefund(event: Event): void {
    const o = this.order();
    if (!o) return;

    this.confirm.confirm({
      target: event.target as EventTarget,
      message: this.translate.instant('shopAdmin.orders.confirmRefund'),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.yes'),
      rejectLabel: this.translate.instant('common.no'),
      acceptButtonStyleClass: 'p-button-warning',
      accept: () => this.doRefund(),
    });
  }

  private doRefund(): void {
    const o = this.order();
    if (!o) return;

    this.refunding.set(true);
    this.api.refundOrder(o.orderNumber).subscribe({
      next: (updated) => {
        this.order.set(updated);
        this.refunding.set(false);
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.orders.refunded'),
        });
      },
      error: (err) => {
        this.refunding.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Refund failed',
        });
      },
    });
  }

  printSlip(): void {
    window.print();
  }

  back(): void {
    this.router.navigate(['/shop-admin/orders']);
  }
}
