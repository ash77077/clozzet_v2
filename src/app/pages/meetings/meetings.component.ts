import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { SelectModule } from 'primeng/select';
import { DatePicker } from 'primeng/datepicker';
import { TooltipModule } from 'primeng/tooltip';
import { CheckboxModule } from 'primeng/checkbox';
import { MessageService, ConfirmationService } from 'primeng/api';
import { MeetingsService } from '../../services/meetings.service';
import { CustomersService } from '../../services/customers.service';
import { DealsService, DealNextStepType, UpdateDealPayload } from '../../services/deals.service';
import { Meeting, MeetingStatus, CreateMeetingDto } from '../../models/meeting.model';
import { AppDatePipe } from '../../shared/pipes/app-date.pipe';
import { Customer } from '../../models/customer.model';

@Component({
  selector: 'app-meetings',
  standalone: true,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule,
    TableModule, ButtonModule, DialogModule, InputTextModule,
    TextareaModule, TagModule, ToastModule, ConfirmDialogModule,
    SelectModule, DatePicker, TooltipModule, CheckboxModule,
    AppDatePipe,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './meetings.component.html',
  styleUrl: './meetings.component.scss',
})
export class MeetingsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  meetings: Meeting[] = [];
  filteredMeetings: Meeting[] = [];
  isLoading = false;
  searchTerm = '';

  showDialog = false;
  isEditMode = false;
  isSaving = false;
  editingId: string | null = null;
  meetingForm!: FormGroup;
  MeetingStatus = MeetingStatus;

  // Pending meeting warning
  showPendingWarning = false;
  pendingMeeting: Meeting | null = null;
  isCompletingPending = false;
  pendingNewDto: CreateMeetingDto | null = null;

  // Customer / deal dropdowns in the meeting form
  allCustomers: Customer[] = [];
  meetingCustomerOptions: { label: string; value: string }[] = [];
  meetingDealOptions: { label: string; value: string }[] = [];
  isLoadingMeetingDeals = false;

  // Next-step dialog after completing a meeting
  showNextStepDialog = false;
  nextStepForm!: FormGroup;
  completingMeeting: Meeting | null = null;
  isSavingNextStep = false;
  nextStepDealOptions: { label: string; value: string }[] = [];
  nextStepTypeOptions: { label: string; value: DealNextStepType }[] = [
    { label: 'Call', value: 'call' },
    { label: 'Email', value: 'email' },
    { label: 'WhatsApp', value: 'whatsapp' },
    { label: 'Meeting', value: 'meeting' },
    { label: 'Send Sample', value: 'send_sample' },
    { label: 'Send Quote', value: 'send_quote' },
    { label: 'Other', value: 'other' },
  ];

  statusOptions = [
    { label: 'Scheduled', value: MeetingStatus.SCHEDULED },
    { label: 'Completed', value: MeetingStatus.COMPLETED },
    { label: 'Cancelled', value: MeetingStatus.CANCELLED },
    { label: 'No Show', value: MeetingStatus.NO_SHOW },
  ];

  statusFilterOptions = [
    { label: 'All', value: '' },
    { label: 'Scheduled', value: MeetingStatus.SCHEDULED },
    { label: 'Completed', value: MeetingStatus.COMPLETED },
    { label: 'Cancelled', value: MeetingStatus.CANCELLED },
    { label: 'No Show', value: MeetingStatus.NO_SHOW },
  ];

  selectedStatusFilter = '';

  constructor(
    private fb: FormBuilder,
    private meetingsService: MeetingsService,
    private customersService: CustomersService,
    private dealsService: DealsService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService,
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.initNextStepForm();
    this.loadMeetings();
    this.loadCustomers();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initForm(): void {
    this.meetingForm = this.fb.group({
      customerId: [null],
      title: ['', Validators.required],
      customerName: ['', Validators.required],
      contactPerson: [''],
      phone: [''],
      dealId: [null],
      meetingDate: [null, Validators.required],
      duration: [30],
      address: [''],
      notes: [''],
      status: [MeetingStatus.SCHEDULED],
      inviteCustomer: [false],
      customerEmail: [''],
    });

    this.meetingForm.get('customerId')!.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(id => {
      this.onMeetingCustomerChange(id);
    });
  }

  private initNextStepForm(): void {
    this.nextStepForm = this.fb.group({
      dealId: [null, Validators.required],
      type: ['call', Validators.required],
      date: [null, Validators.required],
      note: [''],
    });
  }

  private loadCustomers(): void {
    this.customersService.getAll().pipe(takeUntil(this.destroy$)).subscribe({
      next: (list) => {
        this.allCustomers = list;
        this.meetingCustomerOptions = list.map(c => ({ label: c.companyName, value: c._id! }));
      },
    });
  }

  onMeetingCustomerChange(customerId: string | null): void {
    this.meetingForm.patchValue({ dealId: null });
    this.meetingDealOptions = [];
    if (!customerId) return;
    const customer = this.allCustomers.find(c => c._id === customerId);
    if (customer) {
      const firstContact = customer.contacts?.[0];
      this.meetingForm.patchValue({
        customerName: customer.companyName,
        contactPerson: this.meetingForm.get('contactPerson')?.value || firstContact?.contactPerson || customer.contactPerson || '',
        phone: this.meetingForm.get('phone')?.value || firstContact?.phone || customer.phone || '',
        address: this.meetingForm.get('address')?.value || (customer as any).address || '',
      }, { emitEvent: false });
    }
    this.isLoadingMeetingDeals = true;
    this.dealsService.getAll({ customerId, isDeleted: false }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (deals) => {
        this.isLoadingMeetingDeals = false;
        this.meetingDealOptions = deals
          .filter(d => d.stageKey !== 'won' && d.stageKey !== 'lost')
          .map(d => ({ label: d.title, value: d._id }));
      },
      error: () => { this.isLoadingMeetingDeals = false; },
    });
  }

  loadMeetings(): void {
    this.isLoading = true;
    this.meetingsService.getAll().pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => { this.meetings = data; this.applyFilters(); this.isLoading = false; },
      error: () => { this.isLoading = false; }
    });
  }

  applyFilters(): void {
    let list = [...this.meetings];
    if (this.searchTerm) {
      const t = this.searchTerm.toLowerCase();
      list = list.filter(m =>
        m.title.toLowerCase().includes(t) ||
        m.customerName.toLowerCase().includes(t) ||
        (m.contactPerson || '').toLowerCase().includes(t)
      );
    }
    if (this.selectedStatusFilter) {
      list = list.filter(m => m.status === this.selectedStatusFilter);
    }
    // Sort: newest created first
    list.sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime());
    this.filteredMeetings = list;
  }

  openAddDialog(): void {
    this.isEditMode = false;
    this.editingId = null;
    this.meetingForm.reset({ status: MeetingStatus.SCHEDULED, duration: 30 });
    this.meetingDealOptions = [];
    this.showDialog = true;
  }

  checkPendingAndOpen(customerName: string): void {
    const pending = this.meetings.find(
      m => m.status === MeetingStatus.SCHEDULED &&
           m.customerName.toLowerCase() === customerName.toLowerCase()
    );
    if (pending) {
      this.pendingMeeting = pending;
      this.showPendingWarning = true;
    } else {
      this.openAddDialog();
    }
  }

  completePendingMeeting(): void {
    if (!this.pendingMeeting?._id) return;
    this.isCompletingPending = true;
    const meeting = this.pendingMeeting;
    this.meetingsService.updateStatus(meeting._id!, MeetingStatus.COMPLETED).subscribe({
      next: () => {
        this.isCompletingPending = false;
        this.showPendingWarning = false;
        this.messageService.add({ severity: 'success', summary: 'Done', detail: 'Meeting marked as completed.' });
        this.loadMeetings();
        if (meeting.customerId) this.openNextStepDialog(meeting);
      },
      error: () => {
        this.isCompletingPending = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to complete meeting.' });
      }
    });
  }

  editPendingMeeting(): void {
    if (!this.pendingMeeting) return;
    this.showPendingWarning = false;
    this.openEditDialog(this.pendingMeeting);
  }

  scheduleNewAnyway(): void {
    if (!this.pendingNewDto) { this.showPendingWarning = false; this.openAddDialog(); return; }
    const dto = this.pendingNewDto;
    this.isSaving = true;
    this.meetingsService.create(dto).subscribe({
      next: () => {
        this.isSaving = false;
        this.showPendingWarning = false;
        this.pendingNewDto = null;
        this.messageService.add({ severity: 'success', summary: 'Saved', detail: `Meeting "${dto.title}" scheduled.` });
        this.loadMeetings();
      },
      error: () => {
        this.isSaving = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save meeting.' });
      }
    });
  }

  openEditDialog(meeting: Meeting): void {
    this.isEditMode = true;
    this.editingId = meeting._id!;
    this.meetingDealOptions = [];
    this.meetingForm.patchValue({
      customerId: meeting.customerId || null,
      title: meeting.title,
      customerName: meeting.customerName,
      contactPerson: meeting.contactPerson || '',
      phone: meeting.phone || '',
      dealId: meeting.dealId || null,
      meetingDate: meeting.meetingDate ? new Date(meeting.meetingDate) : null,
      duration: meeting.duration || 30,
      address: meeting.address || '',
      notes: meeting.notes || '',
      status: meeting.status,
    }, { emitEvent: false });
    // Load deals for the customer so the deal dropdown is populated
    if (meeting.customerId) {
      this.isLoadingMeetingDeals = true;
      this.dealsService.getAll({ customerId: meeting.customerId, isDeleted: false }).pipe(takeUntil(this.destroy$)).subscribe({
        next: (deals) => {
          this.isLoadingMeetingDeals = false;
          this.meetingDealOptions = deals
            .filter(d => d.stageKey !== 'won' && d.stageKey !== 'lost')
            .map(d => ({ label: d.title, value: d._id }));
        },
        error: () => { this.isLoadingMeetingDeals = false; },
      });
    }
    this.showDialog = true;
  }

  saveMeeting(): void {
    if (this.meetingForm.invalid) { this.meetingForm.markAllAsTouched(); return; }
    this.isSaving = true;
    const v = this.meetingForm.value;
    const dto: CreateMeetingDto = {
      title: v.title,
      customerName: v.customerName,
      contactPerson: v.contactPerson || undefined,
      phone: v.phone || undefined,
      address: v.address || undefined,
      meetingDate: v.meetingDate instanceof Date ? v.meetingDate.toISOString() : v.meetingDate,
      duration: v.duration || undefined,
      notes: v.notes || undefined,
      status: v.status,
      customerId: v.customerId || undefined,
      dealId: v.dealId || undefined,
      inviteCustomer: v.inviteCustomer || undefined,
      customerEmail: v.inviteCustomer && v.customerEmail ? v.customerEmail : undefined,
    };

    const afterSave = () => {
      this.isSaving = false;
      this.showDialog = false;
      this.messageService.add({ severity: 'success', summary: 'Saved', detail: `Meeting "${dto.title}" saved.` });
      this.loadMeetings();
    };
    const onError = () => {
      this.isSaving = false;
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save meeting.' });
    };

    if (!this.isEditMode) {
      const pending = this.meetings.find(
        m => m.status === MeetingStatus.SCHEDULED &&
             (v.customerId ? m.customerId === v.customerId : m.customerName.toLowerCase() === v.customerName.toLowerCase())
      );
      if (pending) {
        this.pendingMeeting = pending;
        this.pendingNewDto = dto;
        this.isSaving = false;
        this.showDialog = false;
        this.showPendingWarning = true;
        return;
      }
    }

    if (this.isEditMode && this.editingId) {
      const editingMeeting = this.meetings.find(m => m._id === this.editingId);
      const statusChanged = editingMeeting && v.status !== editingMeeting.status;
      const detailsDto = { ...dto };
      delete (detailsDto as any).status;
      this.meetingsService.update(this.editingId, detailsDto).subscribe({
        next: () => {
          if (statusChanged) {
            this.meetingsService.updateStatus(this.editingId!, v.status).subscribe({
              next: afterSave, error: onError,
            });
          } else {
            afterSave();
          }
        },
        error: onError,
      });
    } else {
      this.meetingsService.create(dto).subscribe({ next: afterSave, error: onError });
    }
  }

  updateStatus(meeting: Meeting, status: MeetingStatus): void {
    this.meetingsService.updateStatus(meeting._id!, status).subscribe({
      next: () => {
        this.loadMeetings();
        this.messageService.add({ severity: 'success', summary: 'Updated', detail: 'Status updated.' });
        if (status === MeetingStatus.COMPLETED && meeting.customerId) {
          this.openNextStepDialog(meeting);
        }
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to update.' })
    });
  }

  private openNextStepDialog(meeting: Meeting): void {
    this.completingMeeting = meeting;
    this.nextStepDealOptions = [];
    this.nextStepForm.reset({ type: 'call', date: null, note: '', dealId: null });
    if (meeting.dealId) {
      this.nextStepForm.patchValue({ dealId: meeting.dealId });
      this.nextStepDealOptions = this.meetingDealOptions.length
        ? this.meetingDealOptions
        : [{ label: 'Current deal', value: meeting.dealId }];
      this.showNextStepDialog = true;
    } else if (meeting.customerId) {
      this.dealsService.getAll({ customerId: meeting.customerId, isDeleted: false }).pipe(takeUntil(this.destroy$)).subscribe({
        next: (deals) => {
          const open = deals.filter(d => d.stageKey !== 'won' && d.stageKey !== 'lost');
          this.nextStepDealOptions = open.map(d => ({ label: d.title, value: d._id }));
          if (open.length === 1) this.nextStepForm.patchValue({ dealId: open[0]._id });
          if (open.length > 0) this.showNextStepDialog = true;
        },
      });
    }
  }

  saveNextStep(): void {
    if (this.nextStepForm.invalid) { this.nextStepForm.markAllAsTouched(); return; }
    const v = this.nextStepForm.value;
    const payload: UpdateDealPayload = {
      nextStepDate: v.date instanceof Date ? v.date.toISOString() : v.date,
      nextStepType: v.type,
      nextStepNote: v.note || undefined,
    };
    this.isSavingNextStep = true;
    this.dealsService.update(v.dealId, payload).subscribe({
      next: () => {
        this.isSavingNextStep = false;
        this.showNextStepDialog = false;
        this.completingMeeting = null;
        this.messageService.add({ severity: 'success', summary: 'Saved', detail: 'Next step saved on deal.' });
      },
      error: () => {
        this.isSavingNextStep = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save next step.' });
      },
    });
  }

  skipNextStep(): void {
    this.showNextStepDialog = false;
    this.completingMeeting = null;
  }

  deleteMeeting(meeting: Meeting): void {
    this.confirmationService.confirm({
      message: `Delete meeting "${meeting.title}"?`,
      header: 'Confirm Delete',
      icon: 'pi pi-exclamation-triangle',
      acceptButtonStyleClass: 'p-button-danger p-button-text',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => {
        this.meetingsService.delete(meeting._id!).subscribe({
          next: () => {
            this.loadMeetings();
            this.messageService.add({ severity: 'success', summary: 'Deleted', detail: 'Meeting deleted.' });
          },
          error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to delete.' })
        });
      }
    });
  }

  getStatusSeverity(status: MeetingStatus): 'success' | 'info' | 'warning' | 'danger' | 'secondary' {
    switch (status) {
      case MeetingStatus.SCHEDULED: return 'info';
      case MeetingStatus.COMPLETED: return 'success';
      case MeetingStatus.CANCELLED: return 'danger';
      case MeetingStatus.NO_SHOW: return 'warning';
      default: return 'secondary';
    }
  }

  getStatusLabel(status: MeetingStatus): string {
    return this.statusOptions.find(s => s.value === status)?.label || status;
  }

  isUpcoming(m: Meeting): boolean {
    return m.status === MeetingStatus.SCHEDULED && new Date(m.meetingDate) >= new Date();
  }

  isOverdue(m: Meeting): boolean {
    return m.status === MeetingStatus.SCHEDULED && new Date(m.meetingDate) < new Date();
  }

  onNumberWheel(e: WheelEvent): void { (e.target as HTMLElement).blur(); }

  get scheduledCount(): number {
    return this.meetings.filter(m => m.status === MeetingStatus.SCHEDULED).length;
  }

  get completedCount(): number {
    return this.meetings.filter(m => m.status === MeetingStatus.COMPLETED).length;
  }
}
