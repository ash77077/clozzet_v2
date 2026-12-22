import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { HrService } from '../../../services/hr.service';

export interface ReportCard {
  key: string;
  titleKey: string;
  descKey: string;
  icon: string;
}

@Component({
  selector: 'app-hr-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, ButtonModule, SelectModule, ToastModule, DialogModule],
  providers: [MessageService],
  templateUrl: './hr-reports.component.html',
  styleUrl: './hr-reports.component.scss',
})
export class HrReportsComponent implements OnInit {
  private hrService = inject(HrService);
  private msg = inject(MessageService);
  private translate = inject(TranslateService);

  // ─── Preview ───────────────────────────────────────────────
  previewOpen = false;
  previewReport = signal<ReportCard | null>(null);
  previewData = signal<{ header: string[]; rows: any[][] } | null>(null);
  previewLoading = signal(false);

  /** Columns where every filled cell is a number: right-aligned and totalled. */
  numericCols = computed(() => {
    const d = this.previewData();
    if (!d || d.rows.length === 0) return new Set<number>();
    const cols = new Set<number>();
    d.header.forEach((_, i) => {
      const vals = d.rows.map(r => r[i]).filter(v => v !== '' && v !== null && v !== undefined);
      if (vals.length > 0 && vals.every(v => typeof v === 'number')) cols.add(i);
    });
    return cols;
  });

  /** Totals for amount columns (percent columns are not added up). */
  totals = computed(() => {
    const d = this.previewData();
    const report = this.previewReport();
    if (!d || d.rows.length < 2 || report?.key === 'employee_list') return null;
    const nums = this.numericCols();
    return d.header.map((h, i) =>
      nums.has(i) && !h.includes('%') ? d.rows.reduce((s, r) => s + (Number(r[i]) || 0), 0) : null
    );
  });

  now = new Date();
  year = signal(this.now.getFullYear());
  month = signal(this.now.getMonth() + 1);

  yearOptions = [this.now.getFullYear(), this.now.getFullYear() - 1].map(y => ({ label: String(y), value: y }));
  monthOptions = Array.from({ length: 12 }, (_, i) => ({
    label: new Date(2000, i).toLocaleString('en', { month: 'long' }),
    value: i + 1,
  }));

  reports: ReportCard[] = [
    { key: 'payroll_summary', titleKey: 'hr.reports.payrollSummary', descKey: 'hr.reports.payrollSummaryDesc', icon: 'pi-wallet' },
    { key: 'src_monthly', titleKey: 'hr.reports.srcMonthly', descKey: 'hr.reports.srcMonthlyDesc', icon: 'pi-building' },
    { key: 'absences', titleKey: 'hr.reports.absences', descKey: 'hr.reports.absencesDesc', icon: 'pi-calendar-times' },
    { key: 'cash_vs_bank', titleKey: 'hr.reports.cashVsBank', descKey: 'hr.reports.cashVsBankDesc', icon: 'pi-chart-bar' },
    { key: 'employee_statement', titleKey: 'hr.reports.employeeStatement', descKey: 'hr.reports.employeeStatementDesc', icon: 'pi-file-pdf' },
    { key: 'employee_list', titleKey: 'hr.reports.employeeList', descKey: 'hr.reports.employeeListDesc', icon: 'pi-users' },
  ];

  downloading = signal<string | null>(null);

  ngOnInit() {}

  download(reportKey: string, format: 'excel' | 'csv') {
    this.downloading.set(reportKey + '_' + format);
    this.hrService.downloadReport(reportKey, format, this.year(), this.month()).subscribe({
      next: (blob: Blob) => {
        const ext = format === 'excel' ? 'xlsx' : 'csv';
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${reportKey}_${this.year()}_${String(this.month()).padStart(2,'0')}.${ext}`;
        a.click();
        URL.revokeObjectURL(url);
        this.downloading.set(null);
      },
      error: async (err) => {
        this.downloading.set(null);
        let detail = err?.error?.message || err?.message || 'Could not generate report';
        // Blob error responses carry JSON inside the blob
        if (err?.error instanceof Blob) {
          try {
            const text = await err.error.text();
            const parsed = JSON.parse(text);
            detail = parsed?.message || detail;
          } catch { /* keep default detail */ }
        }
        this.msg.add({ severity: 'error', summary: 'Error', detail });
      },
    });
  }

  openPreview(report: ReportCard) {
    this.previewReport.set(report);
    this.previewOpen = true;
    this.loadPreview();
  }

  loadPreview() {
    const report = this.previewReport();
    if (!report) return;
    this.previewLoading.set(true);
    this.previewData.set(null);
    this.hrService.previewReport(report.key, this.year(), this.month()).subscribe({
      next: d => { this.previewData.set(d); this.previewLoading.set(false); },
      error: err => {
        this.previewLoading.set(false);
        this.msg.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Could not load report' });
      },
    });
  }

  setMonth(m: number) { this.month.set(m); if (this.previewOpen) this.loadPreview(); }
  setYear(y: number) { this.year.set(y); if (this.previewOpen) this.loadPreview(); }

  formatCell(v: any): string {
    if (v === null || v === undefined || v === '') return '—';
    if (typeof v === 'number') return v.toLocaleString('en-US');
    if (typeof v === 'boolean') return v ? this.translate.instant('hr.reports.yes') : '—';
    return String(v);
  }

  /** Prints a clean A4 page with just the report (no app navigation). */
  printPreview() {
    const report = this.previewReport();
    const d = this.previewData();
    if (!report || !d) return;
    const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
    const nums = this.numericCols();
    const totals = this.totals();
    const title = esc(this.translate.instant(report.titleKey));
    const period = report.key === 'employee_list' ? '' : esc(this.monthLabel());
    const generated = esc(`${this.translate.instant('hr.reports.generated')} ${new Date().toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`);
    const head = d.header.map((h, i) => `<th class="${nums.has(i) ? 'num' : ''}">${esc(h)}</th>`).join('');
    const body = d.rows.map(r =>
      `<tr>${d.header.map((_, i) => `<td class="${nums.has(i) ? 'num' : ''}">${esc(this.formatCell(r[i]))}</td>`).join('')}</tr>`
    ).join('');
    const foot = totals
      ? `<tfoot><tr>${totals.map((t, i) => `<td class="${nums.has(i) ? 'num' : ''}">${i === 0 ? esc(this.translate.instant('hr.reports.total')) : t === null ? '' : t.toLocaleString('en-US')}</td>`).join('')}</tr></tfoot>`
      : '';
    const landscape = d.header.length > 7;
    const html = `<!DOCTYPE html><html lang=""><head><meta charset="utf-8"><title>${title} ${period}</title><style>
      @page { size: A4 ${landscape ? 'landscape' : 'portrait'}; margin: 14mm; }
      * { box-sizing: border-box; }
      body { font-family: "Inter", "Segoe UI", Arial, sans-serif; color: #111827; margin: 0; font-size: 11px; }
      header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #111827; padding-bottom: 8px; margin-bottom: 12px; }
      h1 { font-size: 17px; margin: 0 0 2px; }
      .meta { color: #4b5563; font-size: 11px; }
      .brand { display: block; width: auto; height: 18px; }
      table { width: 100%; border-collapse: collapse; }
      th { text-align: left; font-weight: 600; background: #f3f4f6; border-bottom: 1px solid #d1d5db; padding: 6px 8px; }
      td { padding: 5px 8px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
      .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
      tfoot td { font-weight: 700; border-top: 2px solid #111827; border-bottom: none; }
      thead { display: table-header-group; } tr { page-break-inside: avoid; }
      footer { margin-top: 10px; color: #6b7280; font-size: 10px; }
    </style></head><body>
      <header><div><h1>${title}</h1><div class="meta">${period}</div></div><img class="brand" src="${window.location.origin}/images/logo-black.png" alt="Clozzet"></header>
      ${d.rows.length ? `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody>${foot}</table>` : `<p>${esc(this.translate.instant('hr.reports.noData'))}</p>`}
      <footer>${generated}</footer>
    </body></html>`;
    const w = window.open('', '_blank', 'width=1000,height=750');
    if (!w) {
      this.msg.add({ severity: 'warn', summary: this.translate.instant('hr.reports.popupBlocked') });
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    w.onafterprint = () => w.close();
    // give the browser a moment to lay out fonts before opening the print dialog
    const print = () => setTimeout(() => { w.focus(); w.print(); }, 250);
    // wait for the logo, otherwise it can be missing from the printed page
    const logo = w.document.querySelector<HTMLImageElement>('.brand');
    if (!logo || logo.complete) {
      print();
    } else {
      logo.onload = logo.onerror = print;
    }
  }

  isDownloading(key: string, format: string): boolean {
    return this.downloading() === key + '_' + format;
  }

  monthLabel(): string {
    return new Date(this.year(), this.month() - 1).toLocaleString('en', { month: 'long', year: 'numeric' });
  }
}
