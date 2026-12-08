import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { TabsModule } from 'primeng/tabs';
import { DatePickerModule } from 'primeng/datepicker';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

import { SumPipe } from '../../../shared/pipes/sum.pipe';
import { HrService } from '../../../services/hr.service';
import { PayrollDraft, PayrollRun, HrAdjustment, HrEmployee } from '../../../models/hr.models';

import { ymdToDate, dateToYmd } from '../hr-date.util';

@Component({
  selector: 'app-hr-payroll',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TranslateModule, ButtonModule, TagModule,
    DialogModule, SelectModule, InputNumberModule, InputTextModule, ToastModule,
    TabsModule, ConfirmDialogModule, DatePickerModule, SumPipe,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './hr-payroll.component.html',
  styleUrl: './hr-payroll.component.scss',
})
export class HrPayrollComponent implements OnInit {
  private hrService = inject(HrService);
  private msg = inject(MessageService);
  private confirm = inject(ConfirmationService);
  private translate = inject(TranslateService);

  now = new Date();
  year = signal(this.now.getFullYear());
  month = signal(this.now.getMonth() + 1);
  half = signal<1 | 2>(this.now.getDate() <= 15 ? 1 : 2);

  draft = signal<PayrollDraft | null>(null);
  runs = signal<PayrollRun[]>([]);
  adjustments = signal<HrAdjustment[]>([]);
  loading = signal(true);
  saving = signal(false);
  employeeFilter = signal<string | null>(null);

  showAdjDialog = false;
  adjForm: {
    employeeId: string;
    type: 'advance' | 'bonus' | 'fine';
    amount: number | null;
    date: string;
    installments: number;
    note: string;
  } = { employeeId: '', type: 'advance', amount: null, date: '', installments: 1, note: '' };

  adjTypeOptions = [
    { label: this.translate.instant('hr.payroll.advance'), value: 'advance' },
    { label: this.translate.instant('hr.payroll.bonus'), value: 'bonus' },
    { label: this.translate.instant('hr.payroll.fine'), value: 'fine' },
  ];

  adjEmployeeOptions = computed(() =>
    (this.draft()?.lines ?? []).map(l => ({
      label: `${l.employee.firstName} ${l.employee.lastName}`,
      value: l.employee._id,
    }))
  );

  adjSaveDisabled = computed(() => {
    const amt = this.adjForm.amount ?? 0;
    return !this.adjForm.employeeId || !this.adjForm.type || amt <= 0 || !this.adjForm.date;
  });

  ngOnInit() {
    this.loadDraft();
    this.hrService.getPayrollRuns().subscribe(r => this.runs.set(r));
    this.hrService.getAdjustments().subscribe(a => this.adjustments.set(a));
  }

  loadDraft() {
    this.loading.set(true);
    this.hrService.getPayrollDraft(this.year(), this.month(), this.half()).subscribe({
      next: d => { this.draft.set(d); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  periodLabel(): string {
    const h = this.half();
    const m = this.month();
    const y = this.year();
    const mo = new Date(y, m - 1).toLocaleString('en', { month: 'short' });
    const lastDay = new Date(y, m, 0).getDate();
    return h === 1 ? `1–15 ${mo} ${y}` : `16–${lastDay} ${mo} ${y}`;
  }

  // Adjustment date getter/setter for p-datepicker
  get adjDateVal(): Date | null {
    return ymdToDate(this.adjForm.date);
  }
  setAdjDate(d: Date | null): void {
    this.adjForm.date = dateToYmd(d);
  }

  periodNotOver(): boolean {
    const lastDay = this.half() === 1 ? 15 : new Date(this.year(), this.month(), 0).getDate();
    const end = new Date(this.year(), this.month() - 1, lastDay, 23, 59, 59);
    return new Date() < end;
  }

  signed(v: number, sign: '+' | '-'): string {
    return v > 0 ? sign + v.toLocaleString('en-US') : '0';
  }

  markPaid() {
    const d = this.draft();
    const total = (d?.totalGross ?? 0).toLocaleString('en-US');
    const people = d?.lines?.length ?? 0;
    const early = this.periodNotOver()
      ? `<br><br><b>This period is not over yet.</b> Attendance after today will not be counted.`
      : '';
    this.confirm.confirm({
      message: `Pay <b>${total} AMD</b> to ${people} employee(s) for ${this.periodLabel()}?${early}<br><br>The period will be locked and cannot be edited.`,
      header: 'Confirm Payment',
      icon: 'pi pi-wallet',
      accept: () => {
        this.saving.set(true);
        this.hrService.markPaid(this.year(), this.month(), this.half()).subscribe({
          next: () => {
            this.msg.add({ severity: 'success', summary: 'Paid', detail: 'Payroll run locked' });
            this.saving.set(false);
            this.loadDraft();
            this.hrService.getPayrollRuns().subscribe(r => this.runs.set(r));
          },
          error: err => {
            this.saving.set(false);
            this.msg.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Could not mark as paid' });
          },
        });
      },
    });
  }

  saveAdj() {
    if (this.adjSaveDisabled()) return;
    const payload = { ...this.adjForm, amount: this.adjForm.amount ?? 0 };
    this.hrService.createAdjustment(payload).subscribe({
      next: () => {
        this.showAdjDialog = false;
        this.loadDraft();
        // Reload adjustments from server to keep in sync
        this.hrService.getAdjustments(this.employeeFilter() || undefined)
          .subscribe(a => this.adjustments.set(a));
        this.msg.add({ severity: 'success', summary: 'Added', detail: 'Adjustment added' });
        // Reset form
        this.adjForm = { employeeId: '', type: 'advance', amount: null, date: '', installments: 1, note: '' };
      },
      error: err => this.msg.add({
        severity: 'error',
        summary: 'Error',
        detail: err?.error?.message || err?.message || 'Could not save',
      }),
    });
  }

  halfLabel(h: 1 | 2, m: number, y: number): string {
    const mo = new Date(y, m - 1).toLocaleString('en', { month: 'short' });
    return h === 1 ? `1–15 ${mo}` : `16–${new Date(y, m, 0).getDate()} ${mo}`;
  }

  getAdjTag(type: string): 'info' | 'success' | 'danger' {
    if (type === 'advance') return 'info';
    if (type === 'bonus') return 'success';
    return 'danger';
  }

  employeeName(line: any): string {
    return `${line.employee?.firstName ?? ''} ${line.employee?.lastName ?? ''}`;
  }

  adjEmployeeName(adj: HrAdjustment): string {
    if (typeof adj.employee === 'string') return adj.employee;
    const e = adj.employee as HrEmployee;
    return `${e.firstName ?? ''} ${e.lastName ?? ''}`;
  }
}
