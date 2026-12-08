import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectButtonModule } from 'primeng/selectbutton';
import { CheckboxModule } from 'primeng/checkbox';
import { ToastModule } from 'primeng/toast';
import { DatePickerModule } from 'primeng/datepicker';
import { MessageService } from 'primeng/api';

import { HrService } from '../../../services/hr.service';

import { ymdToDate, dateToYmd } from '../hr-date.util';

@Component({
  selector: 'app-hr-employee-form',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule, RouterLink, TranslateModule,
    ButtonModule, InputTextModule, SelectModule, InputNumberModule,
    SelectButtonModule, CheckboxModule, ToastModule, DatePickerModule,
  ],
  providers: [MessageService],
  templateUrl: './hr-employee-form.component.html',
  styleUrl: './hr-employee-form.component.scss',
})
export class HrEmployeeFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private hrService = inject(HrService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private msg = inject(MessageService);
  private translate = inject(TranslateService);

  isEdit = signal(false);
  employeeId = signal<string | null>(null);
  saving = signal(false);
  /** Masked values the server already has. They are never put into the inputs:
   *  sending them back would overwrite the real number with dots. */
  saved = signal<{ passportNumber?: string; psn?: string; tin?: string; bankAccount?: string }>({});

  departmentOptions = [
    { label: 'Production', value: 'Production' },
    { label: 'Office', value: 'Office' },
    { label: 'Sales', value: 'Sales' },
  ];

  payTypeOptions = [
    { label: this.translate.instant('hr.form.dailyWage'), value: 'daily_wage' },
    { label: this.translate.instant('hr.form.monthlySalary'), value: 'monthly_salary' },
  ];

  splitModeOptions = [
    { label: this.translate.instant('hr.form.splitPercent'), value: 'percent' },
    { label: this.translate.instant('hr.form.splitFixed'), value: 'fixed_bank' },
  ];

  statusOptions = [
    { label: this.translate.instant('hr.form.active'), value: 'Active' },
    { label: this.translate.instant('hr.form.former'), value: 'Former' },
  ];

  form = this.fb.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    phone: [''],
    department: ['Production', Validators.required],
    position: [''],
    startDate: [dateToYmd(new Date()), Validators.required],
    endDate: [''],
    status: ['Active'],
    payType: ['daily_wage', Validators.required],
    rate: [null as number | null, [Validators.required, Validators.min(1)]],
    deductAbsences: [false],
    splitMode: ['percent'],
    cashPercent: [50],
    bankPercent: [50],
    fixedBankAmount: [null as number | null],
    bankAccount: [''],
    passportNumber: [''],
    psn: ['', [Validators.pattern(/^\d{10}$/)]],
    tin: ['', [Validators.pattern(/^\d{8}$/)]],
    fundedPensionApplies: [true],
    notes: [''],
  });

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit.set(true);
      this.employeeId.set(id);
      this.hrService.getEmployee(id).subscribe(emp => {
        const { passportNumber, psn, tin, bankAccount, ...rest } = emp as any;
        this.saved.set({ passportNumber, psn, tin, bankAccount });
        this.form.patchValue({ ...rest, passportNumber: '', psn: '', tin: '', bankAccount: '' });
      });
    }

    // Auto-sync cashPercent when bankPercent changes in percent mode
    this.form.get('bankPercent')?.valueChanges.subscribe(v => {
      if (this.form.get('splitMode')?.value === 'percent') {
        this.form.get('cashPercent')?.setValue(100 - (v || 0), { emitEvent: false });
      }
    });
  }

  get payType() { return this.form.get('payType')?.value; }
  get splitMode() { return this.form.get('splitMode')?.value; }

  // Date getters/setters: FormControl stores YYYY-MM-DD, p-datepicker binds to Date
  get startDateVal(): Date | null {
    return ymdToDate(this.form.get('startDate')?.value);
  }
  setStartDate(d: Date | null): void {
    const v = dateToYmd(d);
    if (v !== this.form.get('startDate')?.value) this.form.get('startDate')?.setValue(v);
  }

  get endDateVal(): Date | null {
    return ymdToDate(this.form.get('endDate')?.value);
  }
  setEndDate(d: Date | null): void {
    const v = dateToYmd(d);
    if (v !== this.form.get('endDate')?.value) this.form.get('endDate')?.setValue(v);
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.msg.add({ severity: 'warn', summary: this.translate.instant('hr.form.fixFields') });
      setTimeout(() => document.querySelector('.ng-invalid:not(form)')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    this.saving.set(true);
    const data: any = { ...this.form.value };
    // Empty optional fields: leave them out instead of sending '' or null
    for (const k of ['endDate', 'fixedBankAmount', 'passportNumber', 'psn', 'tin', 'bankAccount']) {
      if (data[k] === '' || data[k] == null) delete data[k];
    }
    const obs = this.isEdit()
      ? this.hrService.updateEmployee(this.employeeId()!, data)
      : this.hrService.createEmployee(data);

    obs.subscribe({
      next: () => {
        this.msg.add({ severity: 'success', summary: 'Saved', detail: 'Employee saved' });
        setTimeout(() => this.router.navigate(['/hr/employees']), 500);
      },
      error: err => {
        this.saving.set(false);
        const m = err?.error?.message;
        this.msg.add({ severity: 'error', summary: 'Could not save', detail: Array.isArray(m) ? m.join(', ') : (m ?? '') });
      },
    });
  }
}
