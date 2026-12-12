import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { ChartModule } from 'primeng/chart';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import {
  ShopAdminService,
  ShopReportSummary,
} from '../../services/shop-admin.service';

@Component({
  selector: 'app-shop-admin-reports',
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    TableModule,
    ButtonModule,
    ChartModule,
    ToastModule,
  ],
  providers: [MessageService],
  templateUrl: './shop-admin-reports.component.html',
  styleUrls: ['./shop-admin-reports.component.scss'],
})
export class ShopAdminReportsComponent implements OnInit {
  private api = inject(ShopAdminService);
  private toast = inject(MessageService);
  private translate = inject(TranslateService);

  readonly loading = signal(false);
  readonly summary = signal<ShopReportSummary | null>(null);

  readonly chartData = computed(() => {
    const s = this.summary();
    if (!s) return null;
    return {
      labels: s.revenueByDay.map((p) => p.date.slice(5)),
      datasets: [
        {
          label: this.translate.instant('shopAdmin.reports.revenueByDay'),
          data: s.revenueByDay.map((p) => p.revenue),
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99, 102, 241, 0.12)',
          tension: 0.3,
          fill: true,
        },
      ],
    };
  });

  readonly chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, ticks: { precision: 0 } },
    },
  };

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.getReportSummary().subscribe({
      next: (res) => {
        this.summary.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to load reports',
        });
      },
    });
  }

  formatPrice(amount: number | null | undefined): string {
    if (amount == null) return '—';
    return `${new Intl.NumberFormat('hy-AM').format(amount)} ֏`;
  }

  statusLabel(status: string): string {
    const key = `shopAdmin.orders.status.${status}`;
    const value = this.translate.instant(key);
    return value === key ? status : value;
  }

  downloadCsv(): void {
    // Direct navigation so the browser follows the auth cookie / token header
    // configured by the HTTP interceptor. If the interceptor only adds the
    // bearer header, the user can still download via the service.
    window.open(this.api.getOrdersCsvUrl(), '_blank');
  }
}
