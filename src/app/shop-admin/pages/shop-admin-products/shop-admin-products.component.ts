import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';
import { PaginatorModule } from 'primeng/paginator';
import { MessageService, ConfirmationService } from 'primeng/api';

import {
  ShopAdminService,
  ShopCategory,
  ShopProduct,
  ProductListFilters,
  ProductStatus,
} from '../../services/shop-admin.service';

@Component({
  selector: 'app-shop-admin-products',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    TranslateModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
    TagModule,
    ToastModule,
    ConfirmDialogModule,
    TooltipModule,
    PaginatorModule,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './shop-admin-products.component.html',
  styleUrls: ['./shop-admin-products.component.scss'],
})
export class ShopAdminProductsComponent implements OnInit {
  private api = inject(ShopAdminService);
  private router = inject(Router);
  private toast = inject(MessageService);
  private confirm = inject(ConfirmationService);
  private translate = inject(TranslateService);

  readonly items = signal<ShopProduct[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly limit = signal(20);
  readonly totalPages = signal(0);
  readonly loading = signal(false);
  readonly selected = signal<ShopProduct[]>([]);

  readonly categories = signal<ShopCategory[]>([]);

  readonly filters = signal<ProductListFilters>({
    category: undefined,
    status: '',
    availability: '',
    search: '',
    page: 1,
    limit: 20,
  });

  bulkStatus: ProductStatus | null = null;
  searchDraft = '';
  private searchTimer?: ReturnType<typeof setTimeout>;

  readonly statusOptions = computed(() => [
    { label: this.translate.instant('shopAdmin.products.statusAll'), value: '' },
    { label: this.translate.instant('shopAdmin.products.statusActive'), value: 'active' },
    { label: this.translate.instant('shopAdmin.products.statusDraft'), value: 'draft' },
    { label: this.translate.instant('shopAdmin.products.statusHidden'), value: 'hidden' },
  ]);

  readonly bulkStatusOptions = computed(() => [
    { label: this.translate.instant('shopAdmin.products.statusActive'), value: 'active' },
    { label: this.translate.instant('shopAdmin.products.statusDraft'), value: 'draft' },
    { label: this.translate.instant('shopAdmin.products.statusHidden'), value: 'hidden' },
  ]);

  readonly availabilityOptions = computed(() => [
    { label: this.translate.instant('shopAdmin.products.availabilityAll'), value: '' },
    { label: this.translate.instant('shopAdmin.products.availabilityIn'), value: 'in_stock' },
    { label: this.translate.instant('shopAdmin.products.availabilityLow'), value: 'low_stock' },
    { label: this.translate.instant('shopAdmin.products.availabilityOut'), value: 'out_of_stock' },
  ]);

  readonly categoryOptions = computed(() => [
    { label: this.translate.instant('shopAdmin.products.categoryAll'), value: '' },
    ...this.categories().map(c => ({ label: c.name?.hy ?? '—', value: c._id })),
  ]);

  ngOnInit(): void {
    this.api.getCategories().subscribe({
      next: (list) => this.categories.set(list),
      error: () => this.categories.set([]),
    });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    const f = { ...this.filters(), page: this.page(), limit: this.limit() };
    this.api.getProducts(f).subscribe({
      next: (res) => {
        this.items.set(res.items ?? []);
        this.total.set(res.total ?? 0);
        this.totalPages.set(res.totalPages ?? 0);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to load products',
        });
      },
    });
  }

  resetAndLoad(): void {
    this.page.set(1);
    this.load();
  }

  onSearchChange(): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.filters.update(f => ({ ...f, search: this.searchDraft || undefined }));
      this.resetAndLoad();
    }, 300);
  }

  onFilterChange<K extends keyof ProductListFilters>(key: K, value: ProductListFilters[K]): void {
    this.filters.update(f => ({ ...f, [key]: value || undefined }));
    this.resetAndLoad();
  }

  onPageChange(event: any): void {
    const first = event?.first ?? 0;
    const rows = event?.rows ?? this.limit();
    this.limit.set(rows);
    this.page.set(Math.floor(first / rows) + 1);
    this.load();
  }

  thumbnailFor(p: ShopProduct): string | null {
    const img = p.colors?.[0]?.images?.[0]?.url;
    return img ?? null;
  }

  totalStockFor(p: ShopProduct): number {
    return (p.variants ?? []).reduce((sum, v) => sum + (v.stock ?? 0), 0);
  }

  categoryNameFor(p: ShopProduct): string {
    const cat = this.categories().find(c => c._id === p.categoryId);
    return cat?.name?.hy ?? '—';
  }

  formatPrice(amount: number): string {
    if (amount == null) return '—';
    return `${new Intl.NumberFormat('hy-AM').format(amount)} ֏`;
  }

  statusSeverity(status: string): 'success' | 'warn' | 'secondary' | 'info' {
    switch (status) {
      case 'active': return 'success';
      case 'draft':  return 'warn';
      case 'hidden': return 'secondary';
      default:       return 'info';
    }
  }

  statusLabel(status: string): string {
    const key = status === 'active' ? 'shopAdmin.products.statusActive'
      : status === 'draft' ? 'shopAdmin.products.statusDraft'
      : status === 'hidden' ? 'shopAdmin.products.statusHidden'
      : '';
    return key ? this.translate.instant(key) : status;
  }

  gotoNew(): void {
    this.router.navigate(['/shop-admin/products/new']);
  }

  gotoEdit(p: ShopProduct): void {
    this.router.navigate(['/shop-admin/products', p._id]);
  }

  duplicate(p: ShopProduct, event: Event): void {
    event.stopPropagation();
    this.confirm.confirm({
      target: event.target as EventTarget,
      message: this.translate.instant('shopAdmin.products.confirmDuplicate'),
      icon: 'pi pi-copy',
      acceptLabel: this.translate.instant('common.yes'),
      rejectLabel: this.translate.instant('common.no'),
      accept: () => {
        this.api.duplicateProduct(p._id).subscribe({
          next: () => {
            this.toast.add({
              severity: 'success',
              summary: this.translate.instant('common.success'),
              detail: this.translate.instant('shopAdmin.products.duplicated'),
            });
            this.load();
          },
          error: (err) => {
            this.toast.add({
              severity: 'error',
              summary: this.translate.instant('common.error'),
              detail: err?.error?.message ?? 'Failed to duplicate',
            });
          },
        });
      },
    });
  }

  askDelete(p: ShopProduct, event: Event): void {
    event.stopPropagation();
    this.confirm.confirm({
      target: event.target as EventTarget,
      message: this.translate.instant('shopAdmin.products.confirmDelete'),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.yes'),
      rejectLabel: this.translate.instant('common.no'),
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.api.deleteProduct(p._id).subscribe({
          next: () => {
            this.toast.add({
              severity: 'success',
              summary: this.translate.instant('common.success'),
              detail: this.translate.instant('shopAdmin.products.deleted'),
            });
            this.load();
          },
          error: (err) => {
            this.toast.add({
              severity: 'error',
              summary: this.translate.instant('common.error'),
              detail: err?.error?.message ?? 'Failed to delete',
            });
          },
        });
      },
    });
  }

  applyBulkStatus(): void {
    const selected = this.selected();
    if (!this.bulkStatus || selected.length === 0) return;

    const ids = selected.map(p => p._id);
    this.api.bulkStatus(ids, this.bulkStatus).subscribe({
      next: () => {
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.products.saved'),
        });
        this.selected.set([]);
        this.bulkStatus = null;
        this.load();
      },
      error: (err) => {
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to update',
        });
      },
    });
  }
}
