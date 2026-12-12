import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { PaginatorModule } from 'primeng/paginator';
import { MessageService } from 'primeng/api';

import {
  ShopAdminService,
  AdminCustomer,
} from '../../services/shop-admin.service';

@Component({
  selector: 'app-shop-admin-customers',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TranslateModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    ToastModule,
    PaginatorModule,
  ],
  providers: [MessageService],
  templateUrl: './shop-admin-customers.component.html',
  styleUrls: ['./shop-admin-customers.component.scss'],
})
export class ShopAdminCustomersComponent implements OnInit {
  private api = inject(ShopAdminService);
  private router = inject(Router);
  private toast = inject(MessageService);
  private translate = inject(TranslateService);

  readonly items = signal<AdminCustomer[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly limit = signal(20);
  readonly loading = signal(false);
  readonly search = signal('');

  searchDraft = '';
  private searchTimer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api
      .getCustomers({
        search: this.search() || undefined,
        page: this.page(),
        limit: this.limit(),
      })
      .subscribe({
        next: (res) => {
          this.items.set(res.items ?? []);
          this.total.set(res.total ?? 0);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.toast.add({
            severity: 'error',
            summary: this.translate.instant('common.error'),
            detail: err?.error?.message ?? 'Failed to load customers',
          });
        },
      });
  }

  onSearchChange(): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.search.set(this.searchDraft);
      this.page.set(1);
      this.load();
    }, 300);
  }

  onPageChange(event: any): void {
    const first = event?.first ?? 0;
    const rows = event?.rows ?? this.limit();
    this.limit.set(rows);
    this.page.set(Math.floor(first / rows) + 1);
    this.load();
  }

  openCustomer(c: AdminCustomer): void {
    this.router.navigate(['/shop-admin/customers', c._id]);
  }

  fullName(c: AdminCustomer): string {
    const parts = [c.firstName, c.lastName].filter(Boolean);
    return parts.join(' ') || '—';
  }
}
