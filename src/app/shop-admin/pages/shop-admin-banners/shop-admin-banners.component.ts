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
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { TabsModule } from 'primeng/tabs';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';

import {
  ShopAdminService,
  AdminBanner,
  BannerPlacement,
  ShopImage,
} from '../../services/shop-admin.service';

@Component({
  selector: 'app-shop-admin-banners',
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
    TextareaModule,
    SelectModule,
    ToggleSwitch,
    TabsModule,
    ToastModule,
    ConfirmDialogModule,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './shop-admin-banners.component.html',
  styleUrls: ['./shop-admin-banners.component.scss'],
})
export class ShopAdminBannersComponent implements OnInit {
  private api = inject(ShopAdminService);
  private fb = inject(FormBuilder);
  private toast = inject(MessageService);
  private confirm = inject(ConfirmationService);
  private translate = inject(TranslateService);

  readonly LANG_TABS = ['hy', 'en', 'ru'] as const;
  readonly items = signal<AdminBanner[]>([]);
  readonly loading = signal(false);
  readonly dialogOpen = signal(false);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly activeTab = signal<string>('hy');

  /** Staged image — set by upload or paste-URL mode */
  readonly stagedImage = signal<ShopImage | null>(null);
  readonly imageInputMode = signal<'upload' | 'url'>('upload');

  readonly placementOptions: { label: string; value: BannerPlacement }[] = [
    { label: 'shopAdmin.banners.placements.home_hero', value: 'home_hero' },
    { label: 'shopAdmin.banners.placements.home_story', value: 'home_story' },
    { label: 'shopAdmin.banners.placements.announcement', value: 'announcement' },
  ];

  form: FormGroup = this.buildForm();

  ngOnInit(): void {
    this.load();
  }

  private buildForm(): FormGroup {
    const lang = () =>
      this.fb.group({
        title: [''],
        text: [''],
        ctaLabel: [''],
      });
    return this.fb.group({
      placement: ['home_hero', [Validators.required]],
      ctaUrl: [''],
      sortOrder: [0],
      isActive: [true],
      imageUrl: [''],
      hy: this.fb.group({
        title: ['', [Validators.required]],
        text: [''],
        ctaLabel: [''],
      }),
      en: lang(),
      ru: lang(),
    });
  }

  load(): void {
    this.loading.set(true);
    this.api.getBanners().subscribe({
      next: (list) => {
        this.items.set(
          [...(list ?? [])].sort(
            (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
          ),
        );
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to load banners',
        });
      },
    });
  }

  placementLabel(placement: string): string {
    const key = `shopAdmin.banners.placements.${placement}`;
    const v = this.translate.instant(key);
    return v === key ? placement : v;
  }

  openCreate(): void {
    this.editingId.set(null);
    this.stagedImage.set(null);
    this.imageInputMode.set('upload');
    this.form.reset({
      placement: 'home_hero',
      ctaUrl: '',
      sortOrder: 0,
      isActive: true,
      imageUrl: '',
      hy: { title: '', text: '', ctaLabel: '' },
      en: { title: '', text: '', ctaLabel: '' },
      ru: { title: '', text: '', ctaLabel: '' },
    });
    this.activeTab.set('hy');
    this.dialogOpen.set(true);
  }

  openEdit(b: AdminBanner): void {
    this.editingId.set(b._id);
    this.stagedImage.set(b.image ?? null);
    this.imageInputMode.set('upload');
    this.form.reset({
      placement: b.placement,
      ctaUrl: b.ctaUrl || '',
      sortOrder: b.sortOrder ?? 0,
      isActive: b.isActive,
      imageUrl: '',
      hy: {
        title: b.title?.hy ?? '',
        text: b.text?.hy ?? '',
        ctaLabel: b.ctaLabel?.hy ?? '',
      },
      en: {
        title: b.title?.en ?? '',
        text: b.text?.en ?? '',
        ctaLabel: b.ctaLabel?.en ?? '',
      },
      ru: {
        title: b.title?.ru ?? '',
        text: b.text?.ru ?? '',
        ctaLabel: b.ctaLabel?.ru ?? '',
      },
    });
    this.activeTab.set('hy');
    this.dialogOpen.set(true);
  }

  closeDialog(): void {
    this.dialogOpen.set(false);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.uploading.set(true);
    this.api.uploadBannerImage(file).subscribe({
      next: (res) => {
        this.stagedImage.set({ url: res.url, publicId: res.publicId, width: res.width, height: res.height });
        this.uploading.set(false);
      },
      error: (err) => {
        this.uploading.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Upload failed',
        });
      },
    });
    input.value = '';
  }

  applyPastedUrl(): void {
    const url = (this.form.get('imageUrl')?.value ?? '').trim();
    if (!url) return;
    this.stagedImage.set({ url, publicId: '', width: 0, height: 0 });
    this.form.patchValue({ imageUrl: '' });
  }

  clearImage(): void {
    this.stagedImage.set(null);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.activeTab.set('hy');
      return;
    }
    const v = this.form.value;
    const localized = (field: 'title' | 'text' | 'ctaLabel') => {
      const out: any = { hy: v.hy[field] || '' };
      if (v.en[field]) out.en = v.en[field];
      if (v.ru[field]) out.ru = v.ru[field];
      return out;
    };

    const hasText = v.hy.text || v.en.text || v.ru.text;
    const hasCta = v.hy.ctaLabel || v.en.ctaLabel || v.ru.ctaLabel;
    const img = this.stagedImage();

    const dto: Partial<AdminBanner> = {
      placement: v.placement,
      title: localized('title'),
      text: hasText ? localized('text') : undefined,
      ctaLabel: hasCta ? localized('ctaLabel') : undefined,
      ctaUrl: v.ctaUrl || undefined,
      sortOrder: Number(v.sortOrder) || 0,
      isActive: !!v.isActive,
      image: img ? { url: img.url, publicId: img.publicId ?? '', width: img.width ?? 0, height: img.height ?? 0 } : undefined,
    };

    this.saving.set(true);
    const id = this.editingId();
    const op$ = id ? this.api.updateBanner(id, dto) : this.api.createBanner(dto);
    op$.subscribe({
      next: () => {
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.banners.saved'),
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

  toggleActive(b: AdminBanner, event: { checked: boolean }): void {
    this.api.updateBanner(b._id, { isActive: event.checked }).subscribe({
      next: () => {
        this.items.update((list) =>
          list.map((x) => (x._id === b._id ? { ...x, isActive: event.checked } : x)),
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

  askDelete(b: AdminBanner, event: Event): void {
    this.confirm.confirm({
      target: event.target as EventTarget,
      message: this.translate.instant('shopAdmin.banners.confirmDelete'),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.yes'),
      rejectLabel: this.translate.instant('common.no'),
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.doDelete(b),
    });
  }

  private doDelete(b: AdminBanner): void {
    this.api.deleteBanner(b._id).subscribe({
      next: () => {
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.banners.deleted'),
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
