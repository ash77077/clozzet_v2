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
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { TabsModule } from 'primeng/tabs';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';

import {
  ShopAdminService,
  AdminPage,
} from '../../services/shop-admin.service';

@Component({
  selector: 'app-shop-admin-pages',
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
    TextareaModule,
    ToggleSwitch,
    TabsModule,
    ToastModule,
    ConfirmDialogModule,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './shop-admin-pages.component.html',
  styleUrls: ['./shop-admin-pages.component.scss'],
})
export class ShopAdminPagesComponent implements OnInit {
  private api = inject(ShopAdminService);
  private fb = inject(FormBuilder);
  private toast = inject(MessageService);
  private confirm = inject(ConfirmationService);
  private translate = inject(TranslateService);

  readonly LANG_TABS = ['hy', 'en', 'ru'] as const;
  readonly items = signal<AdminPage[]>([]);
  readonly loading = signal(false);
  readonly dialogOpen = signal(false);
  readonly saving = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly activeTab = signal<string>('hy');

  form: FormGroup = this.buildForm();

  ngOnInit(): void {
    this.load();
  }

  private buildForm(): FormGroup {
    const lang = (titleRequired = false) =>
      this.fb.group({
        title: ['', titleRequired ? [Validators.required] : []],
        body: [''],
      });
    return this.fb.group({
      slug: ['', [Validators.required]],
      isActive: [true],
      hy: lang(true),
      en: lang(),
      ru: lang(),
    });
  }

  load(): void {
    this.loading.set(true);
    this.api.getPages().subscribe({
      next: (list) => {
        this.items.set(list ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to load pages',
        });
      },
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      slug: '',
      isActive: true,
      hy: { title: '', body: '' },
      en: { title: '', body: '' },
      ru: { title: '', body: '' },
    });
    this.activeTab.set('hy');
    this.dialogOpen.set(true);
  }

  openEdit(p: AdminPage): void {
    this.editingId.set(p._id);
    this.form.reset({
      slug: p.slug,
      isActive: p.isActive,
      hy: { title: p.title?.hy ?? '', body: p.body?.hy ?? '' },
      en: { title: p.title?.en ?? '', body: p.body?.en ?? '' },
      ru: { title: p.title?.ru ?? '', body: p.body?.ru ?? '' },
    });
    this.activeTab.set('hy');
    this.dialogOpen.set(true);
  }

  closeDialog(): void {
    this.dialogOpen.set(false);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.activeTab.set('hy');
      return;
    }
    const v = this.form.value;
    const localized = (field: 'title' | 'body') => {
      const out: any = { hy: v.hy[field] || '' };
      if (v.en[field]) out.en = v.en[field];
      if (v.ru[field]) out.ru = v.ru[field];
      return out;
    };

    const dto: Partial<AdminPage> = {
      slug: String(v.slug || '').trim(),
      title: localized('title'),
      body: localized('body'),
      isActive: !!v.isActive,
    };

    this.saving.set(true);
    const id = this.editingId();
    const op$ = id ? this.api.updatePage(id, dto) : this.api.createPage(dto);
    op$.subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.pages.saved'),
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

  toggleActive(p: AdminPage, event: { checked: boolean }): void {
    this.api.updatePage(p._id, { isActive: event.checked }).subscribe({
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

  askDelete(p: AdminPage, event: Event): void {
    this.confirm.confirm({
      target: event.target as EventTarget,
      message: this.translate.instant('shopAdmin.pages.confirmDelete'),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.yes'),
      rejectLabel: this.translate.instant('common.no'),
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.doDelete(p),
    });
  }

  private doDelete(p: AdminPage): void {
    this.api.deletePage(p._id).subscribe({
      next: () => {
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.pages.deleted'),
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
}
