import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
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
import { TooltipModule } from 'primeng/tooltip';
import { MessageService, ConfirmationService } from 'primeng/api';

import { ShopAdminService, ShopCategory, CreateCategoryDto } from '../../services/shop-admin.service';

@Component({
  selector: 'app-shop-admin-categories',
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
    TooltipModule,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './shop-admin-categories.component.html',
  styleUrls: ['./shop-admin-categories.component.scss'],
})
export class ShopAdminCategoriesComponent implements OnInit {
  private api = inject(ShopAdminService);
  private fb = inject(FormBuilder);
  private toast = inject(MessageService);
  private confirm = inject(ConfirmationService);
  private translate = inject(TranslateService);

  readonly LANG_TABS = ['hy', 'en', 'ru'] as const;
  readonly categories = signal<ShopCategory[]>([]);
  readonly loading = signal(false);
  readonly dialogOpen = signal(false);
  readonly saving = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly activeTab = signal<string>('hy');

  form: FormGroup = this.buildForm();

  readonly dialogTitle = computed(() => {
    if (this.editingId()) {
      const cat = this.categories().find(c => c._id === this.editingId());
      return cat?.name?.hy ?? this.translate.instant('shopAdmin.categories.name');
    }
    return this.translate.instant('shopAdmin.categories.new');
  });

  ngOnInit(): void {
    this.loadCategories();
  }

  private buildForm(): FormGroup {
    return this.fb.group({
      hy: this.fb.group({
        name: ['', [Validators.required]],
        slug: [''],
        description: [''],
        metaTitle: [''],
        metaDescription: [''],
      }),
      en: this.fb.group({
        name: [''],
        slug: [''],
        description: [''],
        metaTitle: [''],
        metaDescription: [''],
      }),
      ru: this.fb.group({
        name: [''],
        slug: [''],
        description: [''],
        metaTitle: [''],
        metaDescription: [''],
      }),
      isActive: [true],
    });
  }

  loadCategories(): void {
    this.loading.set(true);
    this.api.getCategories().subscribe({
      next: (list) => {
        this.categories.set(
          [...list].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
        );
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to load categories',
        });
      },
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      hy: { name: '', slug: '', description: '', metaTitle: '', metaDescription: '' },
      en: { name: '', slug: '', description: '', metaTitle: '', metaDescription: '' },
      ru: { name: '', slug: '', description: '', metaTitle: '', metaDescription: '' },
      isActive: true,
    });
    this.activeTab.set('hy');
    this.dialogOpen.set(true);
  }

  openEdit(cat: ShopCategory): void {
    this.editingId.set(cat._id);
    this.form.reset({
      hy: {
        name: cat.name?.hy ?? '',
        slug: cat.slug?.hy ?? '',
        description: cat.description?.hy ?? '',
        metaTitle: cat.seo?.metaTitle?.hy ?? '',
        metaDescription: cat.seo?.metaDescription?.hy ?? '',
      },
      en: {
        name: cat.name?.en ?? '',
        slug: cat.slug?.en ?? '',
        description: cat.description?.en ?? '',
        metaTitle: cat.seo?.metaTitle?.en ?? '',
        metaDescription: cat.seo?.metaDescription?.en ?? '',
      },
      ru: {
        name: cat.name?.ru ?? '',
        slug: cat.slug?.ru ?? '',
        description: cat.description?.ru ?? '',
        metaTitle: cat.seo?.metaTitle?.ru ?? '',
        metaDescription: cat.seo?.metaDescription?.ru ?? '',
      },
      isActive: cat.isActive,
    });
    this.activeTab.set('hy');
    this.dialogOpen.set(true);
  }

  closeDialog(): void {
    this.dialogOpen.set(false);
  }

  private slugify(input: string): string {
    return (input || '')
      .toLowerCase()
      .replace(/[\s_]+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  onNameInput(lang: 'hy' | 'en' | 'ru'): void {
    const g = this.form.get(lang) as FormGroup;
    if (!g) return;
    const slugCtrl = g.get('slug');
    if (!slugCtrl) return;
    if (!slugCtrl.dirty || !slugCtrl.value) {
      const auto = this.slugify(g.get('name')?.value ?? '');
      slugCtrl.setValue(auto, { emitEvent: false });
    }
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.activeTab.set('hy');
      this.toast.add({
        severity: 'warn',
        summary: this.translate.instant('common.error'),
        detail: this.translate.instant('shopAdmin.categories.nameRequired'),
      });
      return;
    }

    const v = this.form.value;
    const localized = (field: string) => {
      const out: any = { hy: v.hy[field] || '' };
      if (v.en[field]) out.en = v.en[field];
      if (v.ru[field]) out.ru = v.ru[field];
      return out;
    };

    const seoHas = v.hy.metaTitle || v.hy.metaDescription
      || v.en.metaTitle || v.en.metaDescription
      || v.ru.metaTitle || v.ru.metaDescription;

    const dto: CreateCategoryDto = {
      name: localized('name'),
      slug: {
        hy: v.hy.slug || this.slugify(v.hy.name),
        ...(v.en.slug ? { en: v.en.slug } : (v.en.name ? { en: this.slugify(v.en.name) } : {})),
        ...(v.ru.slug ? { ru: v.ru.slug } : (v.ru.name ? { ru: this.slugify(v.ru.name) } : {})),
      },
      description: (v.hy.description || v.en.description || v.ru.description) ? localized('description') : undefined,
      isActive: v.isActive,
      seo: seoHas
        ? {
            metaTitle: localized('metaTitle'),
            metaDescription: localized('metaDescription'),
          }
        : undefined,
    };

    this.saving.set(true);
    const id = this.editingId();
    const op$ = id ? this.api.updateCategory(id, dto) : this.api.createCategory(dto);

    op$.subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.categories.saved'),
        });
        this.loadCategories();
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

  toggleActive(cat: ShopCategory, event: { checked: boolean }): void {
    this.api.updateCategory(cat._id, { isActive: event.checked }).subscribe({
      next: () => {
        this.categories.update(list =>
          list.map(c => c._id === cat._id ? { ...c, isActive: event.checked } : c)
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

  askDelete(cat: ShopCategory, event: Event): void {
    this.confirm.confirm({
      target: event.target as EventTarget,
      message: this.translate.instant('shopAdmin.categories.confirmDelete'),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.yes'),
      rejectLabel: this.translate.instant('common.no'),
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.doDelete(cat),
    });
  }

  private doDelete(cat: ShopCategory): void {
    this.api.deleteCategory(cat._id).subscribe({
      next: () => {
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.categories.deleted'),
        });
        this.loadCategories();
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

  onRowReorder(_event: { dragIndex?: number; dropIndex?: number }): void {
    const ids = this.categories().map(c => c._id);
    this.api.reorderCategories(ids).subscribe({
      next: () => {
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.categories.reordered'),
          life: 1500,
        });
      },
      error: (err) => {
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to reorder',
        });
        this.loadCategories();
      },
    });
  }

  hasProducts(cat: ShopCategory): boolean {
    return (cat.productCount ?? 0) > 0;
  }
}
