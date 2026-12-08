import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { CheckboxModule } from 'primeng/checkbox';
import { MessageService } from 'primeng/api';

import { HrService } from '../../../services/hr.service';

@Component({
  selector: 'app-hr-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslateModule, ButtonModule, ToastModule, CheckboxModule],
  providers: [MessageService],
  templateUrl: './hr-settings.component.html',
  styleUrl: './hr-settings.component.scss',
})
export class HrSettingsComponent implements OnInit {
  private hrService = inject(HrService);
  private msg = inject(MessageService);

  workDays = signal<number[]>([1, 2, 3, 4, 5]);
  saving = signal(false);

  days = [
    { value: 1, labelKey: 'common.days.mon' },
    { value: 2, labelKey: 'common.days.tue' },
    { value: 3, labelKey: 'common.days.wed' },
    { value: 4, labelKey: 'common.days.thu' },
    { value: 5, labelKey: 'common.days.fri' },
    { value: 6, labelKey: 'common.days.sat' },
    { value: 7, labelKey: 'common.days.sun' },
  ];

  ngOnInit() {
    this.hrService.getHrSettings().subscribe(s => {
      if (s?.defaultWorkDays) this.workDays.set(s.defaultWorkDays);
    });
  }

  toggleDay(val: number) {
    const current = this.workDays();
    if (current.includes(val)) {
      this.workDays.set(current.filter(d => d !== val));
    } else {
      this.workDays.set([...current, val].sort());
    }
  }

  isChecked(val: number): boolean {
    return this.workDays().includes(val);
  }

  save() {
    this.saving.set(true);
    this.hrService.updateHrSettings({ defaultWorkDays: this.workDays() }).subscribe({
      next: () => {
        this.saving.set(false);
        this.msg.add({ severity: 'success', summary: 'Saved', detail: 'Settings saved' });
      },
      error: () => {
        this.saving.set(false);
        this.msg.add({ severity: 'error', summary: 'Error', detail: 'Could not save' });
      },
    });
  }
}
