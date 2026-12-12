import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormsModule,
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
} from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import {
  ShopAdminService,
  ShopAdminSettings,
} from '../../services/shop-admin.service';

@Component({
  selector: 'app-shop-admin-settings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TranslateModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    AutoCompleteModule,
    ToastModule,
  ],
  providers: [MessageService],
  templateUrl: './shop-admin-settings.component.html',
  styleUrls: ['./shop-admin-settings.component.scss'],
})
export class ShopAdminSettingsComponent implements OnInit {
  private api = inject(ShopAdminService);
  private fb = inject(FormBuilder);
  private toast = inject(MessageService);
  private translate = inject(TranslateService);

  readonly loading = signal(false);
  readonly saving = signal(false);

  form: FormGroup = this.buildForm();

  ngOnInit(): void {
    this.load();
  }

  private buildForm(): FormGroup {
    return this.fb.group({
      deliveryPrices: this.fb.group({
        courier_yerevan: [0],
        haypost: [0],
      }),
      freeDeliveryThreshold: [null],
      pickupAddress: this.fb.group({
        hy: [''],
        en: [''],
        ru: [''],
      }),
      defaultMadeToOrderDays: [14],
      lowStockThreshold: [2],
      orderNumberPrefix: ['CS'],
      notifications: this.fb.group({
        emails: [[] as string[]],
        telegramChatIds: [[] as string[]],
      }),
    });
  }

  load(): void {
    this.loading.set(true);
    this.api.getSettings().subscribe({
      next: (s: ShopAdminSettings) => {
        this.form.patchValue({
          deliveryPrices: {
            courier_yerevan: s?.deliveryPrices?.courier_yerevan ?? 0,
            haypost: s?.deliveryPrices?.haypost ?? 0,
          },
          freeDeliveryThreshold: s?.freeDeliveryThreshold ?? null,
          pickupAddress: {
            hy: s?.pickupAddress?.hy ?? '',
            en: s?.pickupAddress?.en ?? '',
            ru: s?.pickupAddress?.ru ?? '',
          },
          defaultMadeToOrderDays: s?.defaultMadeToOrderDays ?? 14,
          lowStockThreshold: s?.lowStockThreshold ?? 2,
          orderNumberPrefix: s?.orderNumberPrefix ?? 'CS',
          notifications: {
            emails: s?.notifications?.emails ?? [],
            telegramChatIds: s?.notifications?.telegramChatIds ?? [],
          },
        });
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.add({
          severity: 'error',
          summary: this.translate.instant('common.error'),
          detail: err?.error?.message ?? 'Failed to load settings',
        });
      },
    });
  }

  save(): void {
    this.saving.set(true);
    const v = this.form.value;
    const dto: Partial<ShopAdminSettings> = {
      deliveryPrices: {
        courier_yerevan: Number(v.deliveryPrices?.courier_yerevan) || 0,
        haypost: Number(v.deliveryPrices?.haypost) || 0,
      },
      freeDeliveryThreshold:
        v.freeDeliveryThreshold != null && v.freeDeliveryThreshold !== ''
          ? Number(v.freeDeliveryThreshold)
          : undefined,
      pickupAddress: {
        hy: v.pickupAddress?.hy ?? '',
        en: v.pickupAddress?.en ?? '',
        ru: v.pickupAddress?.ru ?? '',
      },
      defaultMadeToOrderDays: Number(v.defaultMadeToOrderDays) || 0,
      lowStockThreshold: Number(v.lowStockThreshold) || 0,
      orderNumberPrefix: v.orderNumberPrefix || 'CS',
      notifications: {
        emails: Array.isArray(v.notifications?.emails)
          ? v.notifications.emails
          : [],
        telegramChatIds: Array.isArray(v.notifications?.telegramChatIds)
          ? v.notifications.telegramChatIds
          : [],
      },
    };

    this.api.updateSettings(dto).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.add({
          severity: 'success',
          summary: this.translate.instant('common.success'),
          detail: this.translate.instant('shopAdmin.settings.saved'),
        });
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
}
