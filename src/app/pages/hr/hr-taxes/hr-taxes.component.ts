import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService } from 'primeng/api';

import { HrService } from '../../../services/hr.service';
import { TaxBreakdownRow, TaxRateData } from '../../../models/hr.models';

@Component({
  selector: 'app-hr-taxes',
  standalone: true,
  imports: [
    CommonModule, FormsModule, TranslateModule,
    ButtonModule, SelectModule, DialogModule, InputNumberModule, ToastModule, TooltipModule,
  ],
  providers: [MessageService],
  templateUrl: './hr-taxes.component.html',
  styleUrl: './hr-taxes.component.scss',
})
export class HrTaxesComponent implements OnInit {
  private hrService = inject(HrService);
  private msg = inject(MessageService);

  now = new Date();
  year = signal(this.now.getFullYear());
  month = signal(this.now.getMonth() + 1);

  rows = signal<TaxBreakdownRow[]>([]);
  hasEstimates = computed(() => this.rows().some(r => r.isEstimate));
  rates = signal<TaxRateData | null>(null);
  loading = signal(false);
  showRatesDialog = false;
  saving = signal(false);

  ratesForm: Partial<TaxRateData> = {};

  monthOptions = Array.from({ length: 12 }, (_, i) => ({
    label: new Date(2000, i).toLocaleString('en', { month: 'long' }),
    value: i + 1,
  }));

  yearOptions = [this.now.getFullYear(), this.now.getFullYear() - 1].map(y => ({ label: String(y), value: y }));

  ngOnInit() {
    this.load();
    this.hrService.getTaxRates().subscribe(r => this.rates.set(r));
  }

  load() {
    this.loading.set(true);
    this.hrService.getTaxBreakdown(this.year(), this.month()).subscribe({
      next: rows => { this.rows.set(rows); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  openRates() {
    const r = this.rates();
    if (r) this.ratesForm = { ...r };
    this.showRatesDialog = true;
  }

  saveRates() {
    this.saving.set(true);
    this.hrService.updateTaxRates(this.ratesForm).subscribe({
      next: updated => {
        this.rates.set(updated);
        this.showRatesDialog = false;
        this.saving.set(false);
        this.msg.add({ severity: 'success', summary: 'Saved', detail: 'Tax rates updated' });
        this.load();
      },
      error: () => {
        this.saving.set(false);
        this.msg.add({ severity: 'error', summary: 'Error', detail: 'Could not save rates' });
      },
    });
  }

  get totals() {
    const r = this.rows();
    return {
      gross: r.reduce((s, x) => s + x.gross, 0),
      incomeTax: r.reduce((s, x) => s + x.incomeTax, 0),
      pension: r.reduce((s, x) => s + x.pension, 0),
      stampDuty: r.reduce((s, x) => s + x.stampDuty, 0),
      healthInsurance: r.reduce((s, x) => s + x.healthInsurance, 0),
      totalTax: r.reduce((s, x) => s + x.totalTax, 0),
      bankNet: r.reduce((s, x) => s + x.bankNet, 0),
    };
  }

  monthLabel(): string {
    return new Date(this.year(), this.month() - 1).toLocaleString('en', { month: 'long', year: 'numeric' });
  }
}
