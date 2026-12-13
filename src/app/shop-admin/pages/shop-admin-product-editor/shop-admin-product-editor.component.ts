import { Component, OnInit, OnDestroy, inject, signal, computed, effect } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpEventType } from '@angular/common/http';
import { Subject, Subscription, debounceTime, of, switchMap } from 'rxjs';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { TabsModule } from 'primeng/tabs';
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';
import { TagModule } from 'primeng/tag';
import { ColorPickerModule } from 'primeng/colorpicker';
import { AutoCompleteModule, AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { ProgressBarModule } from 'primeng/progressbar';
import { MessageService, ConfirmationService } from 'primeng/api';

import {
  ShopAdminService,
  ShopCategory,
  ShopProduct,
  ProductColor,
  ProductVariant,
  ProductStatus,
  CreateProductDto,
  UpdateProductDto,
  ShopImage,
} from '../../services/shop-admin.service';
import { HasUnsavedChanges } from '../../guards/unsaved-changes.guard';

type Lang = 'hy' | 'en' | 'ru';

interface EditableColor {
  key: string;
  name: { hy: string; en: string; ru: string };
  hex: string;
  images: ShopImage[];
}

const DEFAULT_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const LOW_STOCK_FALLBACK = 5;

@Component({
  selector: 'app-shop-admin-product-editor',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    TranslateModule,
    DragDropModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    TextareaModule,
    SelectModule,
    ToggleSwitch,
    TabsModule,
    TableModule,
    ToastModule,
    ConfirmDialogModule,
    TooltipModule,
    TagModule,
    ColorPickerModule,
    AutoCompleteModule,
    ProgressBarModule,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './shop-admin-product-editor.component.html',
  styleUrls: ['./shop-admin-product-editor.component.scss'],
})
export class ShopAdminProductEditorComponent implements OnInit, OnDestroy, HasUnsavedChanges {
  private api = inject(ShopAdminService);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(MessageService);
  private confirm = inject(ConfirmationService);
  private translate = inject(TranslateService);
  private platformId = inject(PLATFORM_ID);
  private sub = new Subscription();
  private searchRelated$ = new Subject<string>();

  readonly LANG_TABS: Lang[] = ['hy', 'en', 'ru'];

  readonly productId = signal<string | null>(null);
  readonly product = signal<ShopProduct | null>(null);
  readonly categories = signal<ShopCategory[]>([]);
  readonly lowStockThreshold = signal<number>(LOW_STOCK_FALLBACK);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly dirty = signal(false);
  readonly editorReady = signal(false);

  // Section-local state
  readonly mainInfoTab = signal<Lang>('hy');
  readonly seoTab = signal<Lang>('hy');
  readonly colorsImagesActiveKey = signal<string>('');
  readonly colors = signal<EditableColor[]>([]);
  readonly sizes = signal<string[]>([]);
  readonly variants = signal<ProductVariant[]>([]);
  readonly selectedVariants = signal<ProductVariant[]>([]);
  readonly uploadingByColor = signal<Record<string, number>>({});

  // Sub-forms / data
  form!: FormGroup;

  // For related products autocomplete
  relatedSuggestions = signal<ShopProduct[]>([]);
  relatedSelected = signal<ShopProduct[]>([]);

  bulkStockValue: number | null = null;
  bulkOosValue: 'made_to_order' | 'sold_out' | null = null;
  bulkActiveValue: boolean | null = null;
  customSizeDraft = '';

  readonly whenOutOptions = computed(() => [
    { label: this.translate.instant('shopAdmin.products.madeToOrder'), value: 'made_to_order' },
    { label: this.translate.instant('shopAdmin.products.soldOut'),     value: 'sold_out' },
  ]);

  readonly statusOptions = computed(() => [
    { label: this.translate.instant('shopAdmin.products.statusDraft'),  value: 'draft'  },
    { label: this.translate.instant('shopAdmin.products.statusActive'), value: 'active' },
    { label: this.translate.instant('shopAdmin.products.statusHidden'), value: 'hidden' },
  ]);

  readonly categoryOptions = computed(() =>
    this.categories().map(c => ({ label: c.name?.hy ?? '—', value: c._id })),
  );

  /** Used by the deactivate guard. */
  readonly isDirty = computed(() => this.dirty() && !this.saving());

  /** True when status is 'active' but no variant is both active and in-stock or MTO. */
  readonly activeWithNoVariantsWarning = computed(() => {
    const statusVal = this.form?.get('status')?.value;
    if (statusVal !== 'active') return false;
    return !this.variants().some(v => v.isActive);
  });

  readonly viewOnSiteUrl = computed(() => {
    const p = this.product();
    if (!p || p.status !== 'active') return null;
    const cat = this.categories().find(c => c._id === p.categoryId);
    const catSlug = cat?.slug?.hy ?? cat?.slug?.en ?? '';
    const prodSlug = p.slug?.hy ?? '';
    if (!catSlug || !prodSlug) return null;
    return `/hy/shop/${catSlug}/${prodSlug}`;
  });

  constructor() {
    this.form = this.buildForm();

    // Track dirty state
    effect(() => {
      // Depend on signals so any change flips the flag; the form marks itself dirty too.
      this.colors(); this.sizes();
      if (this.editorReady()) this.dirty.set(true);
    });

    // Related products search
    this.sub.add(
      this.searchRelated$.pipe(
        debounceTime(300),
        switchMap(q => q && q.length >= 2
          ? this.api.getProducts({ search: q, limit: 10 })
          : of({ items: [], total: 0, page: 1, limit: 10, totalPages: 0 } as any),
        ),
      ).subscribe({
        next: (res) => {
          const currentId = this.productId();
          const excluded = new Set<string>([
            ...(currentId ? [currentId] : []),
            ...this.relatedSelected().map(p => p._id),
          ]);
          this.relatedSuggestions.set(
            (res.items ?? []).filter((p: ShopProduct) => !excluded.has(p._id)),
          );
        },
        error: () => this.relatedSuggestions.set([]),
      }),
    );
  }

  private buildForm(): FormGroup {
    const langGroup = () => this.fb.group({
      name: [''],
      description: [''],
      composition: [''],
      care: [''],
      slug: [''],
      metaTitle: [''],
      metaDescription: [''],
    });
    return this.fb.group({
      hy: this.fb.group({
        name: ['', [Validators.required]],
        description: [''],
        composition: [''],
        care: [''],
        slug: [''],
        metaTitle: [''],
        metaDescription: [''],
      }),
      en: langGroup(),
      ru: langGroup(),
      categoryId: ['', [Validators.required]],
      price: [null, [Validators.required, Validators.min(0)]],
      compareAtPrice: [null],
      madeToOrderDays: [null],
      tags: [[] as string[]],
      status: ['draft'],
      isNew: [false],
    });
  }

  ngOnInit(): void {
    this.loading.set(true);
    this.api.getCategories().subscribe({
      next: (list) => this.categories.set(list),
      error: () => {},
    });
    this.api.getSettings().subscribe({
      next: (s) => this.lowStockThreshold.set(s?.lowStockThreshold ?? LOW_STOCK_FALLBACK),
      error: () => {},
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.productId.set(id);
      this.api.getProduct(id).subscribe({
        next: (p) => {
          this.loadProductIntoForm(p);
          this.loading.set(false);
          this.editorReady.set(true);
          // Load related product details for display chips
          if (p.relatedProductIds?.length) {
            this.api.getProducts({ limit: 100 }).subscribe({
              next: (res) => {
                const related = (res.items ?? []).filter(x => p.relatedProductIds?.includes(x._id));
                this.relatedSelected.set(related);
              },
              error: () => {},
            });
          }
          // Reset dirty after load
          setTimeout(() => this.dirty.set(false), 0);
        },
        error: (err) => {
          this.loading.set(false);
          this.toast.add({
            severity: 'error',
            summary: this.translate.instant('common.error'),
            detail: err?.error?.message ?? 'Failed to load product',
          });
        },
      });
    } else {
      // New product
      this.sizes.set([...DEFAULT_SIZES]);
      this.colors.set([]);
      this.variants.set([]);
      this.loading.set(false);
      this.editorReady.set(true);
      setTimeout(() => this.dirty.set(false), 0);
    }

    // Any form change marks dirty
    this.sub.add(
      this.form.valueChanges.subscribe(() => {
        if (this.editorReady()) this.dirty.set(true);
      }),
    );
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  // ─── Loading product into form ─────────────────────────────────────────

  private loadProductIntoForm(p: ShopProduct): void {
    this.product.set(p);
    this.form.patchValue({
      hy: {
        name: p.name?.hy ?? '',
        description: p.description?.hy ?? '',
        composition: p.composition?.hy ?? '',
        care: p.care?.hy ?? '',
        slug: p.slug?.hy ?? '',
        metaTitle: p.seo?.metaTitle?.hy ?? '',
        metaDescription: p.seo?.metaDescription?.hy ?? '',
      },
      en: {
        name: p.name?.en ?? '',
        description: p.description?.en ?? '',
        composition: p.composition?.en ?? '',
        care: p.care?.en ?? '',
        slug: p.slug?.en ?? '',
        metaTitle: p.seo?.metaTitle?.en ?? '',
        metaDescription: p.seo?.metaDescription?.en ?? '',
      },
      ru: {
        name: p.name?.ru ?? '',
        description: p.description?.ru ?? '',
        composition: p.composition?.ru ?? '',
        care: p.care?.ru ?? '',
        slug: p.slug?.ru ?? '',
        metaTitle: p.seo?.metaTitle?.ru ?? '',
        metaDescription: p.seo?.metaDescription?.ru ?? '',
      },
      categoryId: p.categoryId ?? '',
      price: p.price ?? null,
      compareAtPrice: p.compareAtPrice ?? null,
      madeToOrderDays: p.madeToOrderDays ?? null,
      tags: [...(p.tags ?? [])],
      status: p.status ?? 'draft',
      isNew: !!p.isNew,
    });

    const editableColors: EditableColor[] = (p.colors ?? []).map(c => ({
      key: c.key,
      name: {
        hy: c.name?.hy ?? '',
        en: c.name?.en ?? '',
        ru: c.name?.ru ?? '',
      },
      hex: c.hex ?? '#000000',
      images: [...(c.images ?? [])],
    }));
    this.colors.set(editableColors);
    this.colorsImagesActiveKey.set(editableColors[0]?.key ?? '');
    this.sizes.set([...(p.sizes ?? DEFAULT_SIZES)]);
    this.variants.set([...(p.variants ?? [])]);

    // Reconcile variants in case data stale
    this.rebuildVariants();
  }

  // ─── Slug / url helpers ────────────────────────────────────────────────

  private slugify(input: string): string {
    return (input || '')
      .toLowerCase()
      .replace(/[\s_]+/g, '-')
      .replace(/[^a-z0-9-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  onLangNameInput(lang: Lang): void {
    const g = this.form.get(lang) as FormGroup;
    if (!g) return;
    const slugCtrl = g.get('slug');
    if (!slugCtrl) return;
    if (!slugCtrl.dirty || !slugCtrl.value) {
      slugCtrl.setValue(this.slugify(g.get('name')?.value ?? ''), { emitEvent: false });
    }
  }

  nameMissing(lang: Lang): boolean {
    return !(this.form.get([lang, 'name'])?.value ?? '').trim();
  }

  slugFullPreview(lang: Lang): string {
    const cat = this.categories().find(c => c._id === this.form.value.categoryId);
    const catSlug = cat?.slug?.[lang] ?? cat?.slug?.hy ?? 'category';
    const slug = this.form.get([lang, 'slug'])?.value ?? '';
    return `/${lang}/shop/${catSlug}/${slug || '…'}`;
  }

  charCount(lang: Lang, field: 'metaTitle' | 'metaDescription'): number {
    return (this.form.get([lang, field])?.value ?? '').length;
  }

  // ─── Colors ────────────────────────────────────────────────────────────

  addColor(): void {
    const existing = this.colors();
    const key = `color${existing.length + 1}`;
    const newColor: EditableColor = {
      key,
      name: { hy: '', en: '', ru: '' },
      hex: '#000000',
      images: [],
    };
    const next = [...existing, newColor];
    this.colors.set(next);
    this.colorsImagesActiveKey.set(key);
    this.rebuildVariants();
    this.dirty.set(true);
  }

  removeColor(key: string): void {
    const next = this.colors().filter(c => c.key !== key);
    this.colors.set(next);
    if (this.colorsImagesActiveKey() === key) {
      this.colorsImagesActiveKey.set(next[0]?.key ?? '');
    }
    this.rebuildVariants();
    this.dirty.set(true);
  }

  onColorDrop(event: CdkDragDrop<EditableColor[]>): void {
    const arr = [...this.colors()];
    moveItemInArray(arr, event.previousIndex, event.currentIndex);
    this.colors.set(arr);
    this.dirty.set(true);
  }

  updateColorField(index: number, patch: Partial<EditableColor>): void {
    const arr = [...this.colors()];
    arr[index] = { ...arr[index], ...patch };
    this.colors.set(arr);
    this.dirty.set(true);
  }

  updateColorName(index: number, lang: Lang, value: string): void {
    const arr = [...this.colors()];
    arr[index] = { ...arr[index], name: { ...arr[index].name, [lang]: value } };
    this.colors.set(arr);
    this.dirty.set(true);
  }

  // ─── Sizes ────────────────────────────────────────────────────────────

  toggleSize(size: string): void {
    const arr = [...this.sizes()];
    const idx = arr.indexOf(size);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(size);
    this.sizes.set(arr);
    this.rebuildVariants();
    this.dirty.set(true);
  }

  hasSize(size: string): boolean {
    return this.sizes().includes(size);
  }

  readonly defaultSizes = DEFAULT_SIZES;

  addCustomSize(): void {
    const raw = (this.customSizeDraft || '').trim();
    if (!raw) return;
    const label = raw.toUpperCase();
    if (!this.sizes().includes(label)) {
      this.sizes.set([...this.sizes(), label]);
      this.rebuildVariants();
      this.dirty.set(true);
    }
    this.customSizeDraft = '';
  }

  removeSize(size: string): void {
    this.sizes.set(this.sizes().filter(s => s !== size));
    this.rebuildVariants();
    this.dirty.set(true);
  }

  onSizeDrop(event: CdkDragDrop<string[]>): void {
    const arr = [...this.sizes()];
    moveItemInArray(arr, event.previousIndex, event.currentIndex);
    this.sizes.set(arr);
    this.rebuildVariants();
    this.dirty.set(true);
  }

  // ─── Variants (derived: colors × sizes) ────────────────────────────────

  private rebuildVariants(): void {
    const colors = this.colors();
    const sizes = this.sizes();
    const existing = this.variants();
    const next: ProductVariant[] = [];
    const byKey = new Map(existing.map(v => [`${v.colorKey}|${v.size}`, v]));

    for (const c of colors) {
      for (const s of sizes) {
        const key = `${c.key}|${s}`;
        if (byKey.has(key)) {
          next.push(byKey.get(key)!);
        } else {
          next.push({
            sku: this.generateSku(c.key, s),
            colorKey: c.key,
            size: s,
            stock: 0,
            whenOutOfStock: 'made_to_order',
            isActive: true,
          });
        }
      }
    }
    this.variants.set(next);
  }

  private generateSku(colorKey: string, size: string): string {
    const base = (this.form.get(['hy', 'name'])?.value ?? 'PROD')
      .toString()
      .replace(/[^A-Za-z0-9]/g, '')
      .slice(0, 4)
      .toUpperCase() || 'PROD';
    const color = colorKey.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase();
    return `${base}-${color}-${size}`;
  }

  colorNameFor(colorKey: string): string {
    const c = this.colors().find(x => x.key === colorKey);
    return c?.name?.hy || colorKey;
  }

  colorHexFor(colorKey: string): string {
    return this.colors().find(x => x.key === colorKey)?.hex ?? '#000000';
  }

  updateVariant(v: ProductVariant, patch: Partial<ProductVariant>): void {
    const arr = this.variants().map(x =>
      x.colorKey === v.colorKey && x.size === v.size ? { ...x, ...patch } : x,
    );
    this.variants.set(arr);
    this.dirty.set(true);
  }

  isVariantLow(v: ProductVariant): boolean {
    return (v.stock ?? 0) <= this.lowStockThreshold();
  }

  applyBulkStock(): void {
    if (this.bulkStockValue == null) return;
    const sel = new Set(this.selectedVariants().map(v => `${v.colorKey}|${v.size}`));
    this.variants.set(this.variants().map(v =>
      sel.has(`${v.colorKey}|${v.size}`) ? { ...v, stock: this.bulkStockValue! } : v,
    ));
    this.dirty.set(true);
  }

  applyBulkOos(): void {
    if (!this.bulkOosValue) return;
    const sel = new Set(this.selectedVariants().map(v => `${v.colorKey}|${v.size}`));
    this.variants.set(this.variants().map(v =>
      sel.has(`${v.colorKey}|${v.size}`) ? { ...v, whenOutOfStock: this.bulkOosValue! } : v,
    ));
    this.dirty.set(true);
  }

  applyBulkActive(): void {
    if (this.bulkActiveValue == null) return;
    const sel = new Set(this.selectedVariants().map(v => `${v.colorKey}|${v.size}`));
    this.variants.set(this.variants().map(v =>
      sel.has(`${v.colorKey}|${v.size}`) ? { ...v, isActive: this.bulkActiveValue! } : v,
    ));
    this.dirty.set(true);
  }

  // ─── Images per color ──────────────────────────────────────────────────

  get activeColor(): EditableColor | null {
    return this.colors().find(c => c.key === this.colorsImagesActiveKey()) ?? null;
  }

  onImageDrop(colorKey: string, event: CdkDragDrop<ShopImage[]>): void {
    const arr = [...this.colors()];
    const idx = arr.findIndex(c => c.key === colorKey);
    if (idx < 0) return;
    const images = [...arr[idx].images];
    moveItemInArray(images, event.previousIndex, event.currentIndex);
    arr[idx] = { ...arr[idx], images };
    this.colors.set(arr);
    this.dirty.set(true);
  }

  updateImageAlt(colorKey: string, imgIdx: number, alt: string): void {
    const arr = [...this.colors()];
    const idx = arr.findIndex(c => c.key === colorKey);
    if (idx < 0) return;
    const images = [...arr[idx].images];
    images[imgIdx] = { ...images[imgIdx], alt };
    arr[idx] = { ...arr[idx], images };
    this.colors.set(arr);
    this.dirty.set(true);
  }

  removeImage(colorKey: string, imgIdx: number): void {
    const img = this.colors().find(c => c.key === colorKey)?.images?.[imgIdx];
    const removeLocal = () => {
      const arr = [...this.colors()];
      const idx = arr.findIndex(c => c.key === colorKey);
      if (idx < 0) return;
      const images = [...arr[idx].images];
      images.splice(imgIdx, 1);
      arr[idx] = { ...arr[idx], images };
      this.colors.set(arr);
      this.dirty.set(true);
    };
    if (img?.publicId) {
      this.api.deleteImage(img.publicId).subscribe({
        next: () => removeLocal(),
        error: () => removeLocal(), // still remove client-side
      });
    } else {
      removeLocal();
    }
  }

  onFileSelected(event: Event, colorKey: string): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const files = Array.from(input.files);
    input.value = '';

    const pid = this.productId();
    if (!pid) {
      // Can't upload without product; prompt user to save first
      this.toast.add({
        severity: 'warn',
        summary: this.translate.instant('common.error'),
        detail: 'Save the product first before uploading images.',
      });
      return;
    }

    for (const file of files) {
      this.uploadFile(pid, colorKey, file);
    }
  }

  private uploadFile(productId: string, colorKey: string, file: File): void {
    this.uploadingByColor.update(map => ({ ...map, [colorKey]: 0 }));
    this.api.uploadImage(productId, colorKey, file).subscribe({
      next: (evt) => {
        if (evt.type === HttpEventType.UploadProgress && evt.total) {
          const pct = Math.round((evt.loaded / evt.total) * 100);
          this.uploadingByColor.update(map => ({ ...map, [colorKey]: pct }));
        } else if (evt.type === HttpEventType.Response) {
          const body = evt.body;
          if (body) {
            const newImg: ShopImage = {
              url: body.url,
              publicId: body.publicId,
              width: body.width,
              height: body.height,
            };
            const arr = [...this.colors()];
            const idx = arr.findIndex(c => c.key === colorKey);
            if (idx >= 0) {
              arr[idx] = { ...arr[idx], images: [...arr[idx].images, newImg] };
              this.colors.set(arr);
            }
            this.dirty.set(true);
          }
          this.uploadingByColor.update(map => {
            const next = { ...map };
            delete next[colorKey];
            return next;
          });
        }
      },
      error: (err) => {
        this.uploadingByColor.update(map => {
          const next = { ...map };
          delete next[colorKey];
          return next;
        });
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Upload failed',
        });
      },
    });
  }

  uploadProgressFor(colorKey: string): number | null {
    return this.uploadingByColor()[colorKey] ?? null;
  }

  // ─── Related products ──────────────────────────────────────────────────

  searchRelated(event: AutoCompleteCompleteEvent): void {
    this.searchRelated$.next(event.query ?? '');
  }

  onRelatedSelected(event: { value: ShopProduct }): void {
    const chosen = event.value;
    if (!chosen) return;
    if (!this.relatedSelected().some(p => p._id === chosen._id)) {
      this.relatedSelected.set([...this.relatedSelected(), chosen]);
      this.dirty.set(true);
    }
  }

  removeRelated(id: string): void {
    this.relatedSelected.set(this.relatedSelected().filter(p => p._id !== id));
    this.dirty.set(true);
  }

  relatedThumb(p: ShopProduct): string | null {
    return p.colors?.[0]?.images?.[0]?.url ?? null;
  }

  // ─── Tags ──────────────────────────────────────────────────────────────

  addTag(input: HTMLInputElement): void {
    const raw = (input.value || '').trim();
    if (!raw) return;
    const tags = [...((this.form.value.tags ?? []) as string[])];
    if (!tags.includes(raw)) {
      tags.push(raw);
      this.form.patchValue({ tags });
    }
    input.value = '';
  }

  removeTag(tag: string): void {
    const tags = ((this.form.value.tags ?? []) as string[]).filter(t => t !== tag);
    this.form.patchValue({ tags });
  }

  // ─── Save ──────────────────────────────────────────────────────────────

  canSave(): boolean {
    if (this.saving()) return false;
    if (this.form.invalid) return false;
    if (!this.dirty()) return false;
    return true;
  }

  openViewOnSite(): void {
    const url = this.viewOnSiteUrl();
    if (!url) return;
    if (isPlatformBrowser(this.platformId)) {
      window.open(url, '_blank', 'noopener');
    }
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.mainInfoTab.set('hy');
      this.toast.add({
        severity: 'warn',
        summary: this.translate.instant('common.error'),
        detail: this.translate.instant('shopAdmin.products.name') + ' + ' + this.translate.instant('shopAdmin.products.category'),
      });
      return;
    }

    const v = this.form.value;
    const localized = (field: 'name' | 'description' | 'composition' | 'care') => {
      const out: any = { hy: v.hy?.[field] || '' };
      if (v.en?.[field]) out.en = v.en[field];
      if (v.ru?.[field]) out.ru = v.ru[field];
      return out;
    };
    const buildSlug = () => {
      const out: any = { hy: v.hy?.slug || this.slugify(v.hy?.name ?? '') };
      if (v.en?.slug) out.en = v.en.slug;
      else if (v.en?.name) out.en = this.slugify(v.en.name);
      if (v.ru?.slug) out.ru = v.ru.slug;
      else if (v.ru?.name) out.ru = this.slugify(v.ru.name);
      return out;
    };
    const seoHas =
      v.hy?.metaTitle || v.hy?.metaDescription ||
      v.en?.metaTitle || v.en?.metaDescription ||
      v.ru?.metaTitle || v.ru?.metaDescription;
    const buildSeo = () => {
      const metaTitle: any = { hy: v.hy?.metaTitle || '' };
      if (v.en?.metaTitle) metaTitle.en = v.en.metaTitle;
      if (v.ru?.metaTitle) metaTitle.ru = v.ru.metaTitle;
      const metaDescription: any = { hy: v.hy?.metaDescription || '' };
      if (v.en?.metaDescription) metaDescription.en = v.en.metaDescription;
      if (v.ru?.metaDescription) metaDescription.ru = v.ru.metaDescription;
      return { metaTitle, metaDescription };
    };

    const dto: CreateProductDto = {
      name: localized('name'),
      slug: buildSlug(),
      description: localized('description'),
      composition: v.hy?.composition || v.en?.composition || v.ru?.composition ? localized('composition') : undefined,
      care: v.hy?.care || v.en?.care || v.ru?.care ? localized('care') : undefined,
      categoryId: v.categoryId,
      price: Number(v.price) || 0,
      compareAtPrice: v.compareAtPrice != null ? Number(v.compareAtPrice) : undefined,
      status: v.status as ProductStatus,
      isNew: !!v.isNew,
      tags: Array.isArray(v.tags) ? v.tags : [],
      madeToOrderDays: v.madeToOrderDays != null ? Number(v.madeToOrderDays) : undefined,
      colors: this.colors().map<ProductColor>(c => ({
        key: c.key,
        name: { hy: c.name.hy || '', ...(c.name.en ? { en: c.name.en } : {}), ...(c.name.ru ? { ru: c.name.ru } : {}) },
        hex: c.hex,
        images: c.images.map(img => ({
          url: img.url,
          publicId: img.publicId,
          width: img.width,
          height: img.height,
          ...(img.alt ? { alt: img.alt } : {}),
        })),
      })),
      sizes: [...this.sizes()],
      variants: this.variants(),
      relatedProductIds: this.relatedSelected().map(p => p._id),
      seo: seoHas ? buildSeo() : undefined,
    };

    this.saving.set(true);
    const id = this.productId();
    const op$ = id
      ? this.api.updateProduct(id, dto as UpdateProductDto)
      : this.api.createProduct(dto);

    op$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.dirty.set(false);
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.products.saved'),
        });
        if (!id && saved?._id) {
          this.productId.set(saved._id);
          this.product.set(saved);
          this.router.navigate(['/shop-admin/products', saved._id], { replaceUrl: true });
        } else {
          this.product.set(saved);
        }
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

  back(): void {
    this.router.navigate(['/shop-admin/products']);
  }
}
