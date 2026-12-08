import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';

import { SumPipe } from '../../../shared/pipes/sum.pipe';
import { HrService } from '../../../services/hr.service';
import { AuthService } from '../../../services/auth.service';
import { HrDashboardData } from '../../../models/hr.models';

@Component({
  selector: 'app-hr-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslateModule, ButtonModule, TagModule, SumPipe],
  templateUrl: './hr-dashboard.component.html',
  styleUrl: './hr-dashboard.component.scss',
})
export class HrDashboardComponent implements OnInit {
  private hrService = inject(HrService);
  private translate = inject(TranslateService);
  private authService = inject(AuthService);

  data = signal<HrDashboardData | null>(null);
  loading = signal(true);

  today = new Date();

  greeting = computed(() => {
    // Touch this.langTick to recompute when the language changes (if we add a signal)
    const h = new Date().getHours();
    if (h < 12) return this.translate.instant('hr.dashboard.greetingMorning');
    if (h < 18) return this.translate.instant('hr.dashboard.greetingAfternoon');
    return this.translate.instant('hr.dashboard.greetingEvening');
  });

  userName = signal<string>('');

  ngOnInit() {
    this.authService.currentUser$.subscribe(u => {
      this.userName.set(u ? (u.firstName || (u as any).name || '') : '');
    });

    this.hrService.getDashboard().subscribe({
      next: d => { this.data.set(d); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  get nextPaydayDate(): string {
    const d = this.data();
    if (!d) return '';
    const { year, month, half } = d.nextPayday;
    if (half === 1) return `15 ${this.monthName(month)} ${year}`;
    const lastDay = new Date(year, month, 0).getDate();
    return `${lastDay} ${this.monthName(month)} ${year}`;
  }

  monthName(m: number): string {
    return new Date(2000, m - 1).toLocaleString('en', { month: 'long' });
  }

  absentPeople(d: HrDashboardData): number {
    return d.absencesByEmployee.filter(e => e.count > 0).length;
  }

  formatAMD(v: number): string {
    return v.toLocaleString('hy-AM') + ' AMD';
  }

  getDocTagSeverity(msg: string): 'danger' | 'warn' | 'secondary' {
    if (msg.includes('missing') || msg.includes('not uploaded')) return 'danger';
    if (msg.includes('expires') || msg.includes('ends')) return 'warn';
    return 'secondary';
  }
}
