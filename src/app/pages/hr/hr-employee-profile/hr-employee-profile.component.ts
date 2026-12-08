import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DatePickerModule } from 'primeng/datepicker';
import { TextareaModule } from 'primeng/textarea';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { TranslateService } from '@ngx-translate/core';

import { SumPipe } from '../../../shared/pipes/sum.pipe';
import { HrService } from '../../../services/hr.service';
import { HrEmployee, HrDocument, HrDocumentType, AttendanceRecord, HrAdjustment } from '../../../models/hr.models';

interface CalendarDay {
  date: string;
  day: number;
  status: 'present' | 'half_day' | 'absent' | 'sunday' | 'future' | null;
  isToday: boolean;
}

import { ymdToDate, dateToYmd } from '../hr-date.util';

@Component({
  selector: 'app-hr-employee-profile',
  standalone: true,
  imports: [
    CommonModule, RouterLink, FormsModule, ReactiveFormsModule, TranslateModule,
    ButtonModule, TagModule, DialogModule, SelectModule, InputTextModule,
    InputNumberModule, DatePickerModule, TextareaModule, ToastModule, ConfirmDialogModule, SumPipe,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './hr-employee-profile.component.html',
  styleUrl: './hr-employee-profile.component.scss',
})
export class HrEmployeeProfileComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private hrService = inject(HrService);
  private msg = inject(MessageService);
  private confirm = inject(ConfirmationService);
  private translate = inject(TranslateService);

  readonly requiredDocTypes: HrDocumentType[] = ['contract', 'passport', 'social_card'];
  readonly acceptedFiles = '.pdf,.jpg,.jpeg,.png';
  uploadingType = signal<HrDocumentType | null>(null);
  busyDocId = signal<string | null>(null);
  private pendingUploadType: HrDocumentType = 'other';
  otherDocs = computed(() => this.documents().filter(d => !this.requiredDocTypes.includes(d.type)));

  employee = signal<HrEmployee | null>(null);
  documents = signal<HrDocument[]>([]);
  attendance = signal<AttendanceRecord[]>([]);
  adjustments = signal<HrAdjustment[]>([]);
  paymentHistory = signal<any[]>([]);
  loading = signal(true);

  calendarYear = signal(new Date().getFullYear());
  calendarMonth = signal(new Date().getMonth() + 1);
  calendarDays = signal<CalendarDay[]>([]);

  absenceCount = computed(() => this.attendance().filter(r => r.status === 'absent').length);
  halfDayCount = computed(() => this.attendance().filter(r => r.status === 'half_day').length);
  daysWorked = computed(() =>
    this.calendarDays().reduce((s, d) => s + (d.status === 'present' ? 1 : d.status === 'half_day' ? 0.5 : 0), 0)
  );
  openAdvanceTotal = computed(() =>
    this.adjustments().filter(a => a.type === 'advance').reduce((s, a) => s + a.remainingAmount, 0)
  );

  showAdjDialog = false;
  adjForm = { type: 'advance', amount: 0, date: '', installments: 1, note: '' };
  adjTypeOptions = [
    { label: 'Advance', value: 'advance' },
    { label: 'Bonus', value: 'bonus' },
    { label: 'Fine', value: 'fine' },
  ];

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    Promise.all([
      this.hrService.getEmployee(id).toPromise(),
      this.hrService.getDocuments(id).toPromise(),
      this.hrService.getAdjustments(id).toPromise(),
    ]).then(([emp, docs, adjs]) => {
      this.employee.set(emp!);
      this.documents.set(docs!);
      this.adjustments.set(adjs!);
      this.loading.set(false);
      this.loadAttendance();
      this.loadPaymentHistory(id);
    });
  }

  loadAttendance() {
    const emp = this.employee();
    if (!emp) return;
    const year = this.calendarYear();
    const month = this.calendarMonth();
    this.hrService.getAttendanceMonth(year, month).subscribe(data => {
      const myRecords = data.records.filter(r =>
        (typeof r.employee === 'string' ? r.employee : (r.employee as HrEmployee)._id) === emp._id
      );
      this.attendance.set(myRecords);
      this.buildCalendar(year, month, myRecords);
    });
  }

  buildCalendar(year: number, month: number, records: AttendanceRecord[]) {
    const recordMap = new Map(records.map(r => [r.date, r.status]));
    const today = dateToYmd(new Date());
    const daysInMonth = new Date(year, month, 0).getDate();
    const firstDay = new Date(year, month - 1, 1).getDay(); // 0=Sun
    const startOffset = firstDay === 0 ? 6 : firstDay - 1; // Mon=0

    const days: CalendarDay[] = [];
    for (let i = 0; i < startOffset; i++) days.push({ date: '', day: 0, status: null, isToday: false });

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dow = new Date(year, month - 1, d).getDay();
      const isSunOrSat = dow === 0 || dow === 6;
      const isFuture = dateStr > today;
      let status: CalendarDay['status'] = null;
      if (isFuture) status = 'future';
      else if (isSunOrSat && !recordMap.has(dateStr)) status = 'sunday';
      else if (recordMap.has(dateStr)) status = recordMap.get(dateStr) as any;
      else if (!isSunOrSat) status = 'present'; // unmarked working day = present

      days.push({ date: dateStr, day: d, status, isToday: dateStr === today });
    }
    this.calendarDays.set(days);
  }

  loadPaymentHistory(employeeId: string) {
    this.hrService.getPayrollRuns().subscribe(runs => {
      Promise.all(
        runs.slice(0, 8).map(run =>
          this.hrService.getPayrollRun(run._id).toPromise()
        )
      ).then(results => {
        const lines: any[] = [];
        results.forEach(r => {
          if (!r) return;
          const line = r.lines.find((l: any) =>
            (l.employee?._id ?? l.employee) === employeeId
          );
          if (line) lines.push({ run: r.run, ...line });
        });
        this.paymentHistory.set(lines);
      });
    });
  }

  prevMonth() {
    if (this.calendarMonth() === 1) { this.calendarMonth.set(12); this.calendarYear.update(y => y - 1); }
    else this.calendarMonth.update(m => m - 1);
    this.loadAttendance();
  }

  nextMonth() {
    if (this.calendarMonth() === 12) { this.calendarMonth.set(1); this.calendarYear.update(y => y + 1); }
    else this.calendarMonth.update(m => m + 1);
    this.loadAttendance();
  }

  openAdjDialog() {
    this.adjForm = { type: 'advance', amount: 0, date: dateToYmd(new Date()), installments: 1, note: '' };
    this.showAdjDialog = true;
  }

  get adjDateVal(): Date | null {
    return ymdToDate(this.adjForm.date);
  }
  setAdjDate(d: Date | Date[] | null | undefined): void {
    this.adjForm.date = dateToYmd(d);
  }

  saveAdj() {
    const emp = this.employee();
    if (!emp) return;
    this.hrService.createAdjustment({ ...this.adjForm, employeeId: emp._id }).subscribe({
      next: adj => {
        this.adjustments.update(a => [adj, ...a]);
        this.showAdjDialog = false;
        this.msg.add({ severity: 'success', summary: 'Saved', detail: 'Adjustment added' });
      },
      error: () => this.msg.add({ severity: 'error', summary: 'Error', detail: 'Could not save' }),
    });
  }

  /** Newest document of a type (the API returns newest first). */
  docOf(type: HrDocumentType): HrDocument | undefined {
    return this.documents().find(d => d.type === type);
  }

  pickFile(input: HTMLInputElement, type: HrDocumentType) {
    this.pendingUploadType = type;
    input.value = '';
    input.click();
  }

  onFilePicked(event: Event) {
    const emp = this.employee();
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!emp || !file) return;
    const okType = ['application/pdf', 'image/jpeg', 'image/png'].includes(file.type);
    if (!okType) {
      this.msg.add({ severity: 'warn', summary: this.translate.instant('hr.docs.badType') });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.msg.add({ severity: 'warn', summary: this.translate.instant('hr.docs.tooBig') });
      return;
    }
    const type = this.pendingUploadType;
    this.uploadingType.set(type);
    this.hrService.uploadDocument(emp._id, file, type).subscribe({
      next: doc => {
        this.documents.update(d => [doc, ...d]);
        this.uploadingType.set(null);
        this.msg.add({ severity: 'success', summary: this.translate.instant('hr.docs.uploaded'), detail: doc.filename });
      },
      error: err => {
        this.uploadingType.set(null);
        const m = err?.error?.message;
        this.msg.add({ severity: 'error', summary: this.translate.instant('hr.docs.uploadFailed'), detail: Array.isArray(m) ? m.join(', ') : (m ?? '') });
      },
    });
  }

  viewDoc(doc: HrDocument) {
    // Open the tab right away (inside the click) so the popup blocker allows it
    const tab = window.open('', '_blank');
    this.busyDocId.set(doc._id);
    this.hrService.getDocumentBlob(doc._id).subscribe({
      next: blob => {
        this.busyDocId.set(null);
        const url = URL.createObjectURL(blob);
        if (tab) tab.location.href = url; else window.location.href = url;
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: () => { this.busyDocId.set(null); tab?.close(); this.fileError(); },
    });
  }

  downloadDoc(doc: HrDocument) {
    this.busyDocId.set(doc._id);
    this.hrService.getDocumentBlob(doc._id).subscribe({
      next: blob => {
        this.busyDocId.set(null);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = doc.filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      },
      error: () => { this.busyDocId.set(null); this.fileError(); },
    });
  }

  deleteDoc(doc: HrDocument) {
    this.confirm.confirm({
      header: this.translate.instant('hr.docs.deleteTitle'),
      message: this.translate.instant('hr.docs.deleteConfirm', { name: doc.filename }),
      icon: 'pi pi-trash',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.hrService.deleteDocument(doc._id).subscribe(() => {
          this.documents.update(d => d.filter(x => x._id !== doc._id));
        });
      },
    });
  }

  private fileError() {
    this.msg.add({ severity: 'error', summary: this.translate.instant('hr.docs.openFailed') });
  }

  getInitials(e: HrEmployee): string { return (e.firstName[0] + e.lastName[0]).toUpperCase(); }
  getAvatarColor(e: HrEmployee): string {
    const c = ['#6366f1','#f59e0b','#10b981','#ef4444','#8b5cf6','#ec4899'];
    return c[(e.firstName.charCodeAt(0) + e.lastName.charCodeAt(0)) % c.length];
  }

  monthLabel(): string {
    return new Date(this.calendarYear(), this.calendarMonth() - 1).toLocaleString('en', { month: 'long', year: 'numeric' });
  }

  getDayClass(day: CalendarDay): string {
    if (!day.date) return 'cal-empty';
    const map: Record<string, string> = {
      present: 'cal-present', half_day: 'cal-half', absent: 'cal-absent',
      sunday: 'cal-sunday', future: 'cal-future',
    };
    return map[day.status ?? 'future'] ?? 'cal-future';
  }

  getAdjTag(type: string): 'info' | 'success' | 'danger' {
    if (type === 'advance') return 'info';
    if (type === 'bonus') return 'success';
    return 'danger';
  }

  halfLabel(h: 1 | 2, m: number, y: number): string {
    const mo = new Date(y, m - 1).toLocaleString('en', { month: 'short' });
    return h === 1 ? `1–15 ${mo}` : `16–${new Date(y, m, 0).getDate()} ${mo}`;
  }
}
