import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { ChartModule } from 'primeng/chart';
import { ToastModule } from 'primeng/toast';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { DatePickerModule } from 'primeng/datepicker';
import { MessageService } from 'primeng/api';

import {
  ShopAdminService,
  ShopReportSummary,
  ReportPeriod,
} from '../../services/shop-admin.service';
import { orderStatusSeverity } from '../../utils/order-status';

@Component({
  selector: 'app-shop-admin-reports',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslateModule,
    TableModule,
    ButtonModule,
    ChartModule,
    ToastModule,
    SelectModule,
    TagModule,
    DatePickerModule,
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

  // Period picker
  selectedPeriod: ReportPeriod = 'month';
  customFrom: Date | null = null;
  customTo: Date | null = null;

  readonly periodOptions = [
    { label: '', value: 'day' as ReportPeriod },
    { label: '', value: 'week' as ReportPeriod },
    { label: '', value: 'month' as ReportPeriod },
    { label: '', value: 'custom' as ReportPeriod },
  ];

  ngOnInit(): void {
    this.updatePeriodLabels();
    this.load();
  }

  private updatePeriodLabels(): void {
    this.periodOptions.forEach((o) => {
      o.label = this.translate.instant(`shopAdmin.reports.period.${o.value}`);
    });
  }

  load(): void {
    this.loading.set(true);
    const from = this.selectedPeriod === 'custom' && this.customFrom
      ? this.customFrom.toISOString().slice(0, 10)
      : undefined;
    const to = this.selectedPeriod === 'custom' && this.customTo
      ? this.customTo.toISOString().slice(0, 10)
      : undefined;

    this.api.getReportSummary(this.selectedPeriod, from, to).subscribe({
      next: (res) => { this.summary.set(res); this.loading.set(false); },
      error: (err) => {
        this.loading.set(false);
        this.toast.add({ severity: 'error', summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to load reports' });
      },
    });
  }

  readonly chartData = computed(() => {
    const s = this.summary();
    if (!s) return null;
    return {
      labels: s.revenueByDay.map((p) => p.date.slice(5)),
      datasets: [{
        label: this.translate.instant('shopAdmin.reports.revenueByDay'),
        data: s.revenueByDay.map((p) => p.revenue),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99,102,241,0.12)',
        tension: 0.3,
        fill: true,
      }],
    };
  });

  readonly chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
  };

  formatPrice(amount: number | null | undefined): string {
    if (amount == null) return '—';
    return `${new Intl.NumberFormat('hy-AM').format(amount)} ֏`;
  }

  formatPercent(value: number): string {
    return `${Math.round(value * 100)} %`;
  }

  statusSeverity(status: string) { return orderStatusSeverity(status); }

  statusLabel(status: string): string {
    const key = `shopAdmin.orders.status.${status}`;
    const val = this.translate.instant(key);
    return val === key ? status : val;
  }

  downloadOrdersCsv(): void {
    const from = this.selectedPeriod === 'custom' && this.customFrom
      ? this.customFrom.toISOString().slice(0, 10) : undefined;
    const to = this.selectedPeriod === 'custom' && this.customTo
      ? this.customTo.toISOString().slice(0, 10) : undefined;
    window.open(this.api.getOrdersCsvUrl(this.selectedPeriod, from, to), '_blank');
  }

  downloadLowStockCsv(): void {
    window.open(this.api.getLowStockCsvUrl(), '_blank');
  }
}
