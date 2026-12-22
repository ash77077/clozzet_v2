import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { MultiSelectModule } from 'primeng/multiselect';
import { TabsModule } from 'primeng/tabs';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';

import {
  AdminCampaign,
  AdminCampaignInput,
  AdminSubscriber,
  Localized,
  NewsletterLang,
  ShopAdminService,
} from '../../services/shop-admin.service';

type EditLang = NewsletterLang;

interface ProductOption {
  label: string;
  value: string;
}

const emptyLoc = (): Localized => ({ hy: '', en: '', ru: '' });

@Component({
  selector: 'app-shop-admin-newsletter',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslateModule,
    TableModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TextareaModule,
    SelectModule,
    MultiSelectModule,
    TabsModule,
    TagModule,
    ToastModule,
    ConfirmDialogModule,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './shop-admin-newsletter.component.html',
  styleUrls: ['./shop-admin-newsletter.component.scss'],
})
export class ShopAdminNewsletterComponent implements OnInit {
  private api = inject(ShopAdminService);
  private toast = inject(MessageService);
  private confirm = inject(ConfirmationService);
  private translate = inject(TranslateService);
  private sanitizer = inject(DomSanitizer);
  private destroyRef = inject(DestroyRef);

  readonly tab = signal<'subscribers' | 'campaigns'>('subscribers');

  // ── Subscribers ─────────────────────────────────────────────────────────
  readonly subscribers = signal<AdminSubscriber[]>([]);
  readonly counts = signal({ active: 0, unsubscribed: 0, total: 0 });
  readonly subsLoading = signal(false);
  search = '';
  statusFilter = '';
  newEmail = '';
  newLang: NewsletterLang = 'hy';

  readonly statusOptions = [
    { label: 'shopAdmin.newsletter.all', value: '' },
    { label: 'shopAdmin.newsletter.statusActive', value: 'active' },
    { label: 'shopAdmin.newsletter.statusUnsubscribed', value: 'unsubscribed' },
  ];
  readonly langOptions = [
    { label: 'Հայերեն', value: 'hy' },
    { label: 'English', value: 'en' },
    { label: 'Русский', value: 'ru' },
  ];
  readonly testLangOptions = [
    { label: 'shopAdmin.newsletter.allLanguages', value: 'all' },
    ...this.langOptions,
  ];

  // ── Campaigns ───────────────────────────────────────────────────────────
  readonly campaigns = signal<AdminCampaign[]>([]);
  readonly campLoading = signal(false);
  readonly productOptions = signal<ProductOption[]>([]);

  readonly editorOpen = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly editingStatus = signal<AdminCampaign['status']>('draft');
  readonly saving = signal(false);
  readonly sendingTest = signal(false);
  editLang: EditLang = 'hy';
  form: AdminCampaignInput = this.emptyForm();

  previewLang: NewsletterLang = 'hy';
  readonly previewHtml = signal<SafeHtml | null>(null);
  readonly previewSubject = signal('');
  readonly previewLoading = signal(false);

  testEmails = '';
  testLang: NewsletterLang | 'all' = 'all';

  readonly isReadOnly = computed(() => this.editingStatus() !== 'draft');

  private pollTimer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.loadSubscribers();
    this.loadCampaigns();
    this.loadProducts();
    this.destroyRef.onDestroy(() => this.stopPolling());
  }

  // ── Subscribers ─────────────────────────────────────────────────────────
  loadSubscribers(): void {
    this.subsLoading.set(true);
    this.api.getSubscribers(this.search.trim(), this.statusFilter).subscribe({
      next: (res) => {
        this.subscribers.set(res.items);
        this.counts.set(res.counts);
        this.subsLoading.set(false);
      },
      error: () => {
        this.subsLoading.set(false);
        this.error();
      },
    });
  }

  addSubscriber(): void {
    const email = this.newEmail.trim();
    if (!this.isEmail(email)) {
      this.toast.add({ severity: 'warn', summary: this.t('shopAdmin.newsletter.invalidEmail') });
      return;
    }
    this.api.addSubscriber(email, this.newLang).subscribe({
      next: () => {
        this.newEmail = '';
        this.toast.add({ severity: 'success', summary: this.t('shopAdmin.newsletter.added') });
        this.loadSubscribers();
      },
      error: () => this.error(),
    });
  }

  removeSubscriber(s: AdminSubscriber): void {
    this.confirm.confirm({
      message: this.t('shopAdmin.newsletter.confirmDeleteSubscriber', { email: s.email }),
      accept: () =>
        this.api.deleteSubscriber(s._id).subscribe({
          next: () => this.loadSubscribers(),
          error: () => this.error(),
        }),
    });
  }

  exportCsv(): void {
    this.api.exportSubscribersCsv().subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.error(),
    });
  }

  // ── Campaigns list ──────────────────────────────────────────────────────
  loadCampaigns(): void {
    this.campLoading.set(true);
    this.api.getCampaigns().subscribe({
      next: (list) => {
        this.campaigns.set(list);
        this.campLoading.set(false);
        if (list.some((c) => c.status === 'sending')) this.startPolling();
        else this.stopPolling();
      },
      error: () => {
        this.campLoading.set(false);
        this.error();
      },
    });
  }

  private loadProducts(): void {
    this.api.getProducts({ status: 'active', limit: 200 }).subscribe({
      next: (res) =>
        this.productOptions.set(
          res.items.map((p) => ({ label: `${p.name.hy} · ${p.price} ֏`, value: p._id })),
        ),
    });
  }

  deleteCampaign(c: AdminCampaign): void {
    this.confirm.confirm({
      message: this.t('shopAdmin.newsletter.confirmDeleteCampaign'),
      accept: () =>
        this.api.deleteCampaign(c._id).subscribe({
          next: () => this.loadCampaigns(),
          error: () => this.error(),
        }),
    });
  }

  // ── Editor ──────────────────────────────────────────────────────────────
  openNew(): void {
    this.editingId.set(null);
    this.editingStatus.set('draft');
    this.form = this.emptyForm();
    this.editLang = 'hy';
    this.previewLang = 'hy';
    this.previewHtml.set(null);
    this.editorOpen.set(true);
    this.refreshPreview();
  }

  openEdit(c: AdminCampaign): void {
    this.editingId.set(c._id);
    this.editingStatus.set(c.status);
    this.form = {
      subject: { ...emptyLoc(), ...c.subject },
      heading: { ...emptyLoc(), ...c.heading },
      intro: { ...emptyLoc(), ...c.intro },
      ctaLabel: { ...emptyLoc(), ...c.ctaLabel },
      productIds: (c.productIds ?? []).map(String),
    };
    this.editLang = 'hy';
    this.previewLang = 'hy';
    this.editorOpen.set(true);
    this.refreshPreview();
  }

  refreshPreview(): void {
    this.previewLoading.set(true);
    this.api.previewCampaign(this.cleanForm(), this.previewLang).subscribe({
      next: (res) => {
        this.previewSubject.set(res.subject);
        this.previewHtml.set(this.sanitizer.bypassSecurityTrustHtml(res.html));
        this.previewLoading.set(false);
      },
      error: () => this.previewLoading.set(false),
    });
  }

  save(after?: (id: string) => void): void {
    if (this.isReadOnly()) return;
    if (!this.form.subject.hy.trim()) {
      this.toast.add({ severity: 'warn', summary: this.t('shopAdmin.newsletter.subjectRequired') });
      this.editLang = 'hy';
      return;
    }
    this.saving.set(true);
    const dto = this.cleanForm();
    const id = this.editingId();
    const req = id ? this.api.updateCampaign(id, dto) : this.api.createCampaign(dto);
    req.subscribe({
      next: (c) => {
        this.saving.set(false);
        this.editingId.set(c._id);
        this.loadCampaigns();
        if (after) after(c._id);
        else this.toast.add({ severity: 'success', summary: this.t('shopAdmin.newsletter.saved') });
      },
      error: () => {
        this.saving.set(false);
        this.error();
      },
    });
  }

  sendTest(): void {
    const emails = this.testEmails
      .split(/[\s,;]+/)
      .map((e) => e.trim())
      .filter(Boolean);
    if (!emails.length || emails.some((e) => !this.isEmail(e))) {
      this.toast.add({ severity: 'warn', summary: this.t('shopAdmin.newsletter.invalidEmail') });
      return;
    }
    if (emails.length > 10) {
      this.toast.add({ severity: 'warn', summary: this.t('shopAdmin.newsletter.tooManyTest') });
      return;
    }
    const run = (id: string) => {
      this.sendingTest.set(true);
      this.api.sendCampaignTest(id, emails, this.testLang).subscribe({
        next: (res) => {
          this.sendingTest.set(false);
          this.toast.add({
            severity: res.errors.length ? 'warn' : 'success',
            summary: this.t('shopAdmin.newsletter.testSent', { count: res.sent }),
            detail: res.errors.join('\n') || undefined,
            life: res.errors.length ? 10000 : 4000,
          });
        },
        error: (err) => {
          this.sendingTest.set(false);
          this.toast.add({
            severity: 'error',
            summary: this.t('shopAdmin.newsletter.testFailed'),
            detail: err?.error?.message || undefined,
            life: 10000,
          });
        },
      });
    };
    if (this.isReadOnly() && this.editingId()) run(this.editingId()!);
    else this.save(run);
  }

  sendToAll(): void {
    const n = this.counts().active;
    if (!n) {
      this.toast.add({ severity: 'warn', summary: this.t('shopAdmin.newsletter.noSubscribers') });
      return;
    }
    this.save((id) => {
      this.confirm.confirm({
        header: this.t('shopAdmin.newsletter.sendAllTitle'),
        message: this.t('shopAdmin.newsletter.sendAllConfirm', { count: n }),
        icon: 'pi pi-send',
        acceptLabel: this.t('shopAdmin.newsletter.sendAllAccept', { count: n }),
        rejectLabel: this.t('shopAdmin.newsletter.cancel'),
        accept: () =>
          this.api.sendCampaign(id).subscribe({
            next: (res) => {
              this.toast.add({
                severity: 'success',
                summary: this.t('shopAdmin.newsletter.sendStarted', { count: res.queued }),
              });
              this.editorOpen.set(false);
              this.tab.set('campaigns');
              this.loadCampaigns();
            },
            error: (err) =>
              this.toast.add({
                severity: 'error',
                summary: this.t('shopAdmin.newsletter.sendFailed'),
                detail: err?.error?.message || undefined,
              }),
          }),
      });
    });
  }

  // ── Helpers ─────────────────────────────────────────────────────────────
  setEditLang(l: string): void {
    this.editLang = l as EditLang;
  }

  /** A translation tab whose subject is still empty (falls back to Armenian). */
  isMissing(l: string): boolean {
    return !(this.form.subject as unknown as Record<string, string | undefined>)[l];
  }

  statusSeverity(s: string): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    return s === 'sent' || s === 'active'
      ? 'success'
      : s === 'sending'
        ? 'info'
        : s === 'failed'
          ? 'danger'
          : s === 'unsubscribed'
            ? 'secondary'
            : 'warn';
  }

  private startPolling(): void {
    if (this.pollTimer) return;
    this.pollTimer = setInterval(() => this.loadCampaigns(), 4000);
  }

  private stopPolling(): void {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = null;
  }

  private emptyForm(): AdminCampaignInput {
    return { subject: emptyLoc(), heading: emptyLoc(), intro: emptyLoc(), ctaLabel: emptyLoc(), productIds: [] };
  }

  private cleanForm(): AdminCampaignInput {
    const c = (l: Localized): Localized => ({ hy: (l.hy ?? '').trim(), en: (l.en ?? '').trim(), ru: (l.ru ?? '').trim() });
    return {
      subject: c(this.form.subject),
      heading: c(this.form.heading),
      intro: c(this.form.intro),
      ctaLabel: c(this.form.ctaLabel),
      productIds: [...this.form.productIds],
    };
  }

  private isEmail(v: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  }

  private t(key: string, params?: Record<string, unknown>): string {
    return this.translate.instant(key, params);
  }

  private error(): void {
    this.toast.add({ severity: 'error', summary: this.t('shopAdmin.newsletter.error') });
  }
}
