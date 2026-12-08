import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { HrService } from '../../../services/hr.service';
import { HrEmployee, AttendanceRecord, AttendanceStatus } from '../../../models/hr.models';

import { dateToYmd } from '../hr-date.util';

@Component({
  selector: 'app-hr-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, ButtonModule, ToastModule],
  providers: [MessageService],
  templateUrl: './hr-attendance.component.html',
  styleUrl: './hr-attendance.component.scss',
})
export class HrAttendanceComponent implements OnInit {
  private hrService = inject(HrService);
  private msg = inject(MessageService);

  year = signal(new Date().getFullYear());
  month = signal(new Date().getMonth() + 1);
  selectedDate = signal(dateToYmd(new Date()));

  employees = signal<HrEmployee[]>([]);
  records = signal<AttendanceRecord[]>([]);
  lockedDates = signal<string[]>([]);
  loading = signal(true);

  // Grid data: employees × days matrix
  daysInMonth = computed(() => {
    const count = new Date(this.year(), this.month(), 0).getDate();
    return Array.from({ length: count }, (_, i) => {
      const d = i + 1;
      return `${this.year()}-${String(this.month()).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    });
  });

  today = dateToYmd(new Date());

  stats = computed(() => {
    const r = this.records();
    const todayRecs = r.filter(rec => rec.date === this.today);
    const presentToday = this.employees().length - todayRecs.filter(rec => rec.status === 'absent').length;
    const absencesMonth = r.filter(rec => rec.status === 'absent').length;
    const halfDaysMonth = r.filter(rec => rec.status === 'half_day').length;

    const absencesByEmp = new Map<string, number>();
    r.forEach(rec => {
      if (rec.status === 'absent') {
        const id = typeof rec.employee === 'string' ? rec.employee : (rec.employee as HrEmployee)._id;
        absencesByEmp.set(id, (absencesByEmp.get(id) ?? 0) + 1);
      }
    });
    let mostAbsentName = '';
    let mostAbsentCount = 0;
    let mostAbsentDates = '';
    absencesByEmp.forEach((count, empId) => {
      if (count > mostAbsentCount) {
        mostAbsentCount = count;
        const emp = this.employees().find(e => e._id === empId);
        mostAbsentName = emp ? emp.firstName : '';
      }
    });

    const absentPeople = absencesByEmp.size;
    return { presentToday, absencesMonth, halfDaysMonth, mostAbsentName, mostAbsentCount, mostAbsentDates, absentPeople };
  });

  private _dayRows: { employee: HrEmployee; status: AttendanceStatus; note: string }[] = [];
  get dayRows(): { employee: HrEmployee; status: AttendanceStatus; note: string }[] { return this._dayRows; }

  private rebuildDayRows() {
    const date = this.selectedDate();
    const records = this.records();
    this._dayRows = this.employees().map(emp => {
      const rec = records.find(r =>
        r.date === date &&
        (typeof r.employee === 'string' ? r.employee : (r.employee as HrEmployee)._id) === emp._id
      );
      return { employee: emp, status: rec?.status ?? 'present' as AttendanceStatus, note: rec?.note ?? '' };
    });
  }

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.hrService.getAttendanceMonth(this.year(), this.month()).subscribe({
      next: data => {
        this.employees.set(data.employees);
        this.records.set(data.records);
        this.lockedDates.set(data.lockedDates);
        this.loading.set(false);
        this.rebuildDayRows();
      },
      error: () => this.loading.set(false),
    });
  }

  prevMonth() {
    if (this.month() === 1) { this.month.set(12); this.year.update(y => y - 1); }
    else this.month.update(m => m - 1);
    this.load();
  }

  nextMonth() {
    if (this.month() === 12) { this.month.set(1); this.year.update(y => y + 1); }
    else this.month.update(m => m + 1);
    this.load();
  }

  selectDate(date: string) {
    if (date > this.today) return;
    this.selectedDate.set(date);
    this.rebuildDayRows();
  }

  getCellStatus(empId: string, date: string): 'present' | 'half_day' | 'absent' | 'not_marked' | 'weekend' | 'future' {
    if (date > this.today) return 'future';
    const dow = new Date(date).getDay();
    if (dow === 0 || dow === 6) return 'weekend';
    const rec = this.records().find(r =>
      r.date === date &&
      (typeof r.employee === 'string' ? r.employee : (r.employee as HrEmployee)._id) === empId
    );
    if (rec) return rec.status;
    return 'present'; // unmarked working day = present
  }

  getCellClass(status: string): string {
    const map: Record<string, string> = {
      present: 'cell-present', half_day: 'cell-half', absent: 'cell-absent',
      not_marked: 'cell-notmarked', weekend: 'cell-weekend', future: 'cell-future',
    };
    return map[status] ?? 'cell-future';
  }

  isDateLocked(date: string): boolean { return this.lockedDates().includes(date); }

  updateStatus(empId: string, status: AttendanceStatus, note: string) {
    const date = this.selectedDate();
    if (this.isDateLocked(date)) {
      this.msg.add({ severity: 'warn', summary: 'Locked', detail: 'This period is already paid and locked.' });
      return;
    }
    // Optimistically update the row so button highlight responds immediately
    const row = this._dayRows.find(r => r.employee._id === empId);
    if (row) { row.status = status; row.note = note; }
    this.hrService.bulkAttendance([{ employeeId: empId, date, status, note }]).subscribe({
      next: () => {
        this.records.update(recs => {
          const idx = recs.findIndex(r =>
            r.date === date &&
            (typeof r.employee === 'string' ? r.employee : (r.employee as HrEmployee)._id) === empId
          );
          const updated: AttendanceRecord = { _id: '', employee: empId, date, status, note };
          if (idx >= 0) { const copy = [...recs]; copy[idx] = updated; return copy; }
          return [...recs, updated];
        });
      },
      error: (err) => {
        this.msg.add({ severity: 'error', summary: 'Error', detail: err?.error?.message ?? 'Could not save' });
      },
    });
  }

  markAllPresent() {
    const date = this.selectedDate();
    if (this.isDateLocked(date)) {
      this.msg.add({ severity: 'warn', summary: 'Locked', detail: 'Period is locked.' });
      return;
    }
    this.hrService.bulkAttendance(
      this.employees().map(e => ({ employeeId: e._id, date, status: 'present' }))
    ).subscribe({ next: () => this.load() });
  }

  monthLabel(): string {
    return new Date(this.year(), this.month() - 1).toLocaleString('en', { month: 'long', year: 'numeric' });
  }

  dayNum(date: string): number { return Number(date.slice(8)); }
  isWeekend(date: string): boolean { const d = new Date(date).getDay(); return d === 0 || d === 6; }
  isToday(date: string): boolean { return date === this.today; }

  absenceCount(empId: string): number {
    return this.records().filter(r =>
      r.status === 'absent' &&
      (typeof r.employee === 'string' ? r.employee : (r.employee as HrEmployee)._id) === empId
    ).length;
  }

  halfCount(empId: string): number {
    return this.records().filter(r =>
      r.status === 'half_day' &&
      (typeof r.employee === 'string' ? r.employee : (r.employee as HrEmployee)._id) === empId
    ).length;
  }
}
