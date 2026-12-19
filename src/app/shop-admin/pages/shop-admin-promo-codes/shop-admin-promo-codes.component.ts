import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { DatePickerModule } from 'primeng/datepicker';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';

import {
  ShopAdminService,
  AdminPromoCode,
} from '../../services/shop-admin.service';

@Component({
  selector: 'app-shop-admin-promo-codes',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    TableModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    InputNumberModule,
    SelectModule,
    ToggleSwitch,
    DatePickerModule,
    ToastModule,
    ConfirmDialogModule,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './shop-admin-promo-codes.component.html',
  styleUrls: ['./shop-admin-promo-codes.component.scss'],
})
export class ShopAdminPromoCodesComponent implements OnInit {
  private api = inject(ShopAdminService);
  private fb = inject(FormBuilder);
  private toast = inject(MessageService);
  private confirm = inject(ConfirmationService);
  private translate = inject(TranslateService);

  readonly items = signal<AdminPromoCode[]>([]);
  readonly loading = signal(false);
  readonly dialogOpen = signal(false);
  readonly saving = signal(false);
  readonly editingId = signal<string | null>(null);

  form: FormGroup = this.buildForm();

  readonly typeOptions = [
    { label: 'shopAdmin.promoCodes.percent', value: 'percent' },
    { label: 'shopAdmin.promoCodes.fixed', value: 'fixed' },
  ];

  ngOnInit(): void {
    this.load();
  }

  private buildForm(): FormGroup {
    return this.fb.group({
      code: ['', [Validators.required]],
      type: ['percent', [Validators.required]],
      value: [0, [Validators.required, Validators.min(0)]],
      minOrderAmount: [null],
      maxUsages: [null],
      expiresAt: [null],
      isActive: [true],
    });
  }

  load(): void {
    this.loading.set(true);
    this.api.getPromoCodes().subscribe({
      next: (list) => {
        this.items.set(list ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to load promo codes',
        });
      },
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      code: '',
      type: 'percent',
      value: 0,
      minOrderAmount: null,
      maxUsages: null,
      expiresAt: null,
      isActive: true,
    });
    this.dialogOpen.set(true);
  }

  openEdit(p: AdminPromoCode): void {
    this.editingId.set(p._id);
    this.form.reset({
      code: p.code,
      type: p.type,
      value: p.value,
      minOrderAmount: p.minOrderAmount ?? null,
      maxUsages: p.maxUsages ?? null,
      expiresAt: p.expiresAt ? new Date(p.expiresAt) : null,
      isActive: p.isActive,
    });
    this.dialogOpen.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.value;
    const dto: Partial<AdminPromoCode> = {
      code: String(v.code || '').toUpperCase().trim(),
      type: v.type,
      value: Number(v.value) || 0,
      isActive: !!v.isActive,
    };
    if (v.minOrderAmount != null && v.minOrderAmount !== '') {
      dto.minOrderAmount = Number(v.minOrderAmount);
    }
    if (v.maxUsages != null && v.maxUsages !== '') {
      dto.maxUsages = Number(v.maxUsages);
    }
    if (v.expiresAt) {
      const d = v.expiresAt instanceof Date ? v.expiresAt : new Date(v.expiresAt);
      dto.expiresAt = d.toISOString();
    }

    this.saving.set(true);
    const id = this.editingId();
    const op$ = id ? this.api.updatePromoCode(id, dto) : this.api.createPromoCode(dto);
    op$.subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.promoCodes.saved'),
        });
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to save',
        });
      },
    });
  }

  toggleActive(p: AdminPromoCode, event: { checked: boolean }): void {
    this.api.updatePromoCode(p._id, { isActive: event.checked }).subscribe({
      next: () => {
        this.items.update((list) =>
          list.map((x) => (x._id === p._id ? { ...x, isActive: event.checked } : x)),
        );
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

  askDelete(p: AdminPromoCode, event: Event): void {
    this.confirm.confirm({
      target: event.target as EventTarget,
      message: this.translate.instant('shopAdmin.promoCodes.confirmDelete'),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.yes'),
      rejectLabel: this.translate.instant('common.no'),
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.doDelete(p),
    });
  }

  private doDelete(p: AdminPromoCode): void {
    this.api.deletePromoCode(p._id).subscribe({
      next: () => {
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.promoCodes.deleted'),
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
  }

  closeDialog(): void {
    this.dialogOpen.set(false);
  }

  formatValue(p: AdminPromoCode): string {
    return p.type === 'percent'
      ? `${p.value}%`
      : `${new Intl.NumberFormat('hy-AM').format(p.value)} ֏`;
  }
}
