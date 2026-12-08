import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';

import { HrService } from '../../../services/hr.service';
import { HrEmployee, HrDepartment } from '../../../models/hr.models';

type Filter = 'all' | HrDepartment | 'Former';

@Component({
  selector: 'app-hr-employees',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, TranslateModule, ButtonModule, InputTextModule, TagModule],
  templateUrl: './hr-employees.component.html',
  styleUrl: './hr-employees.component.scss',
})
export class HrEmployeesComponent implements OnInit {
  private hrService = inject(HrService);
  private router = inject(Router);

  employees = signal<HrEmployee[]>([]);
  loading = signal(true);
  activeFilter = signal<Filter>('all');
  search = signal('');

  filtered = computed(() => {
    const f = this.activeFilter();
    const q = this.search().toLowerCase();
    return this.employees().filter(e => {
      const matchFilter =
        f === 'all' ? e.status === 'Active' :
        f === 'Former' ? e.status === 'Former' :
        e.department === f && e.status === 'Active';
      const matchSearch = !q ||
        `${e.firstName} ${e.lastName}`.toLowerCase().includes(q) ||
        (e.phone ?? '').includes(q);
      return matchFilter && matchSearch;
    });
  });

  counts = computed(() => {
    const all = this.employees();
    return {
      all: all.filter(e => e.status === 'Active').length,
      production: all.filter(e => e.department === 'Production' && e.status === 'Active').length,
      officeAndSales: all.filter(e => (e.department === 'Office' || e.department === 'Sales') && e.status === 'Active').length,
      former: all.filter(e => e.status === 'Former').length,
    };
  });

  ngOnInit() {
    this.hrService.getEmployees(true).subscribe({
      next: data => { this.employees.set(data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  setFilter(f: Filter) { this.activeFilter.set(f); }

  openProfile(id: string) { this.router.navigate(['/hr/employees', id]); }

  getInitials(e: HrEmployee): string { return (e.firstName[0] + e.lastName[0]).toUpperCase(); }

  getAvatarColor(e: HrEmployee): string {
    const colors = ['#6366f1','#f59e0b','#10b981','#ef4444','#8b5cf6','#ec4899'];
    return colors[(e.firstName.charCodeAt(0) + e.lastName.charCodeAt(0)) % colors.length];
  }

  getDeptClass(dept: string): string {
    if (dept === 'Production') return 'dept-production';
    if (dept === 'Office') return 'dept-office';
    return 'dept-sales';
  }

  getDocTagSeverity(status: string): 'success' | 'danger' | 'warn' | 'secondary' {
    if (status === 'Complete') return 'success';
    if (status?.includes('missing') || status?.includes('Missing')) return 'danger';
    if (status?.includes('ends') || status?.includes('Ends')) return 'warn';
    return 'secondary';
  }

  formatPay(e: HrEmployee): string {
    if (e.payType === 'daily_wage') return `Daily wage · ${e.rate.toLocaleString()} / day`;
    return `Monthly · ${e.rate.toLocaleString()} / month`;
  }
}
