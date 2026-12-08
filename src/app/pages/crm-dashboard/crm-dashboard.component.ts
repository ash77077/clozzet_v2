import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil, forkJoin, firstValueFrom } from 'rxjs';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { Select } from 'primeng/select';
import { DatePicker } from 'primeng/datepicker';
import { CheckboxModule } from 'primeng/checkbox';
import { AutoCompleteModule, AutoCompleteSelectEvent } from 'primeng/autocomplete';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { CardModule } from 'primeng/card';
import { TooltipModule } from 'primeng/tooltip';
import { MessageService, ConfirmationService } from 'primeng/api';
import { TranslateModule } from '@ngx-translate/core';
import { CustomersService } from '../../services/customers.service';
import { InteractionsService } from '../../services/interactions.service';
import { UsersService, User } from '../../services/users.service';
import { DealsService, Deal, DealNextStepType, UpdateDealPayload } from '../../services/deals.service';
import { AiService } from '../../services/ai.service';
import { MeetingsService } from '../../services/meetings.service';
import { Customer, CustomerStatus, CreateCustomerDto, UpdateCustomerDto } from '../../models/customer.model';
import { Interaction, InteractionType, CreateInteractionDto } from '../../models/interaction.model';
import { Meeting, MeetingStatus, CreateMeetingDto } from '../../models/meeting.model';
import { CustomerAiPayload } from '../../models/ai.models';
import { AiStatusCellComponent } from '../../shared/components/ai-status-cell/ai-status-cell.component';
import { AuthService } from '../../services/auth.service';
import { AppDatePipe } from '../../shared/pipes/app-date.pipe';
import { OverflowTooltipDirective } from '../../shared/directives/overflow-tooltip.directive';

@Component({
  selector: 'app-crm-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    TableModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TextareaModule,
    Select,
    DatePicker,
    AutoCompleteModule,
    TagModule,
    ToastModule,
    ConfirmDialogModule,
    CardModule,
    TooltipModule,
    OverflowTooltipDirective,
    TranslateModule,
    AiStatusCellComponent,
    CheckboxModule,
    AppDatePipe,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './crm-dashboard.component.html',
  styleUrl: './crm-dashboard.component.scss',
})
export class CrmDashboardComponent implements OnInit, OnDestroy {
  customers: Customer[] = [];
  filteredCustomers: Customer[] = [];
  selectedCustomer: Customer | null = null;
  customerForm!: FormGroup;
  followUpForm!: FormGroup;
  showCustomerDialog = false;
  showImportDialog = false;
  showFollowUpDialog = false;
  isEditMode = false;
  isLoading = false;
  isSubmitting = false;
  isImporting = false;
  isProcessingFollowUp = false;
  customerInteractions: Interaction[] = [];
  isLoadingInteractions = false;
  showAllInteractions = false;
  readonly INTERACTIONS_PREVIEW = 3;

  // Next-step dialog (shown after logging interaction)
  showNextStepDialog = false;
  nextStepForm!: FormGroup;
  nextStepOptions: { label: string; value: DealNextStepType }[] = [
    { label: 'Call', value: 'call' },
    { label: 'Email', value: 'email' },
    { label: 'WhatsApp', value: 'whatsapp' },
    { label: 'Meeting', value: 'meeting' },
    { label: 'Send Sample', value: 'send_sample' },
    { label: 'Send Quote', value: 'send_quote' },
    { label: 'Other', value: 'other' },
  ];
  customerOpenDeals: Deal[] = [];
  selectedDealId: string | null = null;
  isLoadingDeals = false;
  selectedFile: File | null = null;
  importResults: any = null;
  CustomerStatus = CustomerStatus;
  private destroy$ = new Subject<void>();

  // User filtering
  managerUsers: User[] = [];
  selectedUserIds: Set<string> = new Set();
  showUnassigned = false;
  isLoadingUsers = false;
  unassignedCustomersCount = 0;
  maxVisibleUsers = 5;

  // Follow-up quick filter
  activeQuickFilter: 'today' | 'overdue' | null = null;

  get aiEnabled$() { return this.aiService.aiEnabled$; }
  isAnalyzingAll = false;
  analyzeAllProgress: string | null = null;
  companySuggestions: string[] = [];
  showQuickViewDialog = false;
  quickViewCustomer: Customer | null = null;
  quickViewInteractions: Interaction[] = [];
  isLoadingQuickView = false;

  showDeletedDialog = false;
  deletedCustomers: Customer[] = [];
  isLoadingDeleted = false;
  isAdmin = false;

  showDeleteReasonDialog = false;
  deleteReasonText = '';
  customerToDelete: Customer | null = null;

  dateFrom: Date | null = null;
  dateTo: Date | null = null;

  // Meeting dialog
  showMeetingDialog = false;
  meetingForm!: FormGroup;
  isSavingMeeting = false;
  MeetingStatus = MeetingStatus;
  selectedMeetingCustomer: Customer | null = null;

  // Pending meeting warning (CRM dashboard)
  showCrmPendingWarning = false;
  crmPendingMeeting: Meeting | null = null;
  isCompletingCrmPending = false;
  crmPendingNewDto: CreateMeetingDto | null = null;

  // Statistics
  stats = {
    totalCustomers: 0,
    leads: 0,
    activeCustomers: 0,
    needingFollowUp: 0,
    followUpToday: 0,
    followUpOverdue: 0,
  };

  constructor(
    private fb: FormBuilder,
    private customersService: CustomersService,
    private interactionsService: InteractionsService,
    private usersService: UsersService,
    private dealsService: DealsService,
    private meetingsService: MeetingsService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService,
    private router: Router,
    private route: ActivatedRoute,
    private aiService: AiService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.initializeFollowUpForm();
    this.initializeNextStepForm();
    this.initializeMeetingForm();
    const user = this.authService.getCurrentUser();
    this.isAdmin = user?.role === 'admin';

    // Read filter state from URL before loading data
    const params = this.route.snapshot.queryParamMap;
    const users = params.get('users');
    if (users) {
      users.split(',').filter(Boolean).forEach(id => this.selectedUserIds.add(id));
    }
    this.showUnassigned = params.get('unassigned') === '1';
    const qf = params.get('qf');
    if (qf === 'today' || qf === 'overdue') this.activeQuickFilter = qf;
    const df = params.get('dateFrom');
    const dt = params.get('dateTo');
    if (df) this.dateFrom = new Date(df);
    if (dt) this.dateTo = new Date(dt);

    this.loadManagerUsers();
    this.loadCustomers();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForm(): void {
    this.customerForm = this.fb.group({
      companyName: ['', [Validators.required, Validators.minLength(2)]],
      industry: ['', [Validators.required]],
      contacts: this.fb.array([this.createContactGroup()]),
      address: [''],
      website: [''],
      notes: [''],
    });
  }

  private createContactGroup(): FormGroup {
    return this.fb.group({
      contactPerson: [''],
      position: [''],
      phone: [''],
      email: ['', [Validators.email]],
      linkedinPage: [''],
    });
  }

  get contacts(): FormArray {
    return this.customerForm.get('contacts') as FormArray;
  }

  addContact(): void {
    this.contacts.push(this.createContactGroup());
  }

  removeContact(index: number): void {
    if (this.contacts.length > 1) {
      this.contacts.removeAt(index);
    }
  }

  private initializeFollowUpForm(): void {
    this.followUpForm = this.fb.group({
      message: ['', [Validators.required, Validators.minLength(5)]],
    });
  }

  loadManagerUsers(): void {
    this.isLoadingUsers = true;
    this.usersService.getManagers()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (users) => {
          this.managerUsers = users;
          this.isLoadingUsers = false;
        },
        error: () => {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to load users',
          });
          this.isLoadingUsers = false;
        },
      });
  }

  loadCustomers(): void {
    this.isLoading = true;
    this.customersService.getAll()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (customers) => {
          // Sort newest first by default
          this.customers = customers.slice().sort((a, b) =>
            new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime()
          ).map(c => ({
            ...c,
            _searchIndex: (c.contacts || []).map(ct =>
              [ct.contactPerson, ct.phone, ct.email, ct.position].filter(Boolean).join(' ')
            ).join(' '),
          }));

          // Count unassigned: no assignedTo AND no createdBy
          this.unassignedCustomersCount = this.customers.filter(c => !c.assignedTo && !c.createdBy).length;

          this.applyUserFilter();
          this.isLoading = false;
        },
        error: () => {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to load customers',
          });
          this.isLoading = false;
        },
      });
  }

  private sortCustomersByFollowUp(customers: Customer[]): Customer[] {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return customers.sort((a, b) => {
      const dateA = a.earliestNextStepDate ? new Date(a.earliestNextStepDate) : null;
      const dateB = b.earliestNextStepDate ? new Date(b.earliestNextStepDate) : null;

      if (dateA) dateA.setHours(0, 0, 0, 0);
      if (dateB) dateB.setHours(0, 0, 0, 0);

      const isAToday = dateA && dateA.getTime() === today.getTime();
      const isBToday = dateB && dateB.getTime() === today.getTime();
      if (isAToday && !isBToday) return -1;
      if (!isAToday && isBToday) return 1;

      const isAOverdue = dateA && dateA < today;
      const isBOverdue = dateB && dateB < today;
      if (isAOverdue && !isBOverdue) return -1;
      if (!isAOverdue && isBOverdue) return 1;

      if (dateA && dateB) return dateA.getTime() - dateB.getTime();
      if (dateA && !dateB) return -1;
      if (!dateA && dateB) return 1;
      return 0;
    });
  }

  private calculateStats(customers: Customer[]): void {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    this.stats.totalCustomers = customers.length;
    this.stats.leads = customers.filter(c => c.status === CustomerStatus.LEAD).length;
    this.stats.activeCustomers = customers.filter(c => c.status === CustomerStatus.ACTIVE).length;

    this.stats.followUpToday = customers.filter(c => {
      if (!c.earliestNextStepDate) return false;
      const d = new Date(c.earliestNextStepDate);
      d.setHours(0, 0, 0, 0);
      return d.getTime() === today.getTime();
    }).length;

    this.stats.followUpOverdue = customers.filter(c => {
      if (!c.earliestNextStepDate) return false;
      const d = new Date(c.earliestNextStepDate);
      d.setHours(0, 0, 0, 0);
      return d < today;
    }).length;

    this.stats.needingFollowUp = this.stats.followUpToday + this.stats.followUpOverdue;
  }

  openNewCustomerDialog(): void {
    this.isEditMode = false;
    this.customerForm.reset();
    // Reset contacts array to single empty contact
    this.contacts.clear();
    this.contacts.push(this.createContactGroup());
    this.showCustomerDialog = true;
  }

  openEditCustomerDialog(customer: Customer): void {
    this.isEditMode = true;
    this.selectedCustomer = customer;

    // Clear existing contacts
    this.contacts.clear();

    // If customer has contacts array, load all contacts
    if (customer.contacts && customer.contacts.length > 0) {
      customer.contacts.forEach((contact, index) => {
        // For the first contact, use company linkedinPage if contact doesn't have one
        const linkedinPage = index === 0
          ? (contact.linkedinPage || customer.linkedinPage || '')
          : (contact.linkedinPage || '');

        this.contacts.push(this.fb.group({
          contactPerson: [contact.contactPerson || ''],
          position: [contact.position || ''],
          phone: [contact.phone || ''],
          email: [contact.email || ''],
          linkedinPage: [linkedinPage],
        }));
      });
    } else {
      // Fallback: use primary contact fields
      this.contacts.push(this.fb.group({
        contactPerson: [customer.contactPerson || ''],
        position: [''],
        phone: [customer.phone || ''],
        email: [customer.email || ''],
        linkedinPage: [customer.linkedinPage || ''],
      }));
    }

    this.customerForm.patchValue({
      companyName: customer.companyName,
      industry: customer.industry,
      address: customer.address,
      website: customer.website,
      notes: customer.notes,
    });
    this.showCustomerDialog = true;
  }

  onSubmitCustomer(): void {
    if (this.customerForm.invalid) {
      this.markFormGroupTouched(this.customerForm);
      return;
    }

    this.isSubmitting = true;
    const formValue = { ...this.customerForm.value };

    // Filter out empty contacts (where contactPerson is empty)
    const validContacts = (formValue.contacts || []).filter(
      (contact: any) => contact.contactPerson && contact.contactPerson.trim() !== ''
    );

    // Check if at least one contact exists
    if (validContacts.length === 0) {
      this.messageService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'At least one contact person is required',
      });
      this.isSubmitting = false;
      return;
    }

    // Use first contact as primary contact (backward compatibility)
    const primaryContact = validContacts[0];
    formValue.contactPerson = primaryContact.contactPerson;
    formValue.phone = primaryContact.phone;
    formValue.email = primaryContact.email;

    // Save contacts array to backend
    formValue.contacts = validContacts;

    // Block creating a new customer with an existing company name
    if (!this.isEditMode) {
      const duplicate = this.customers.find(
        c => c.companyName.toLowerCase().trim() === formValue.companyName.toLowerCase().trim()
      );
      if (duplicate) {
        this.messageService.add({
          severity: 'warn',
          summary: 'Company Already Exists',
          detail: `A customer with company name "${duplicate.companyName}" already exists. Use the search to edit it.`,
        });
        this.isSubmitting = false;
        return;
      }
    }

    if (this.isEditMode && this.selectedCustomer) {
      const dto: UpdateCustomerDto = formValue;
      this.customersService
        .update(this.selectedCustomer._id!, dto)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Customer updated successfully',
            });
            this.showCustomerDialog = false;
            this.isSubmitting = false;
            this.loadCustomers();
          },
          error: (error) => {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: error.error?.message || 'Failed to update customer',
            });
            this.isSubmitting = false;
          },
        });
    } else {
      const dto: CreateCustomerDto = formValue;
      this.customersService
        .create(dto)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Customer created successfully',
            });
            this.showCustomerDialog = false;
            this.isSubmitting = false;
            this.loadCustomers();
          },
          error: (error) => {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: error.error?.message || 'Failed to create customer',
            });
            this.isSubmitting = false;
          },
        });
    }
  }

  viewCustomerProfile(customer: Customer): void {
    this.router.navigate(['/customer-profile', customer._id]);
  }

  deleteCustomer(customer: Customer): void {
    this.customerToDelete = customer;
    this.deleteReasonText = '';
    this.showDeleteReasonDialog = true;
  }

  confirmDelete(): void {
    const customer = this.customerToDelete;
    if (!customer?._id) return;
    this.customersService.delete(customer._id, this.deleteReasonText).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Deleted', detail: `${customer.companyName} has been deleted` });
        this.showDeleteReasonDialog = false;
        this.customerToDelete = null;
        this.loadCustomers();
      },
      error: (error) => {
        this.messageService.add({ severity: 'error', summary: 'Delete Failed', detail: error.error?.message || 'Failed to delete customer' });
      }
    });
  }

  openDeletedDialog(): void {
    this.showDeletedDialog = true;
    this.isLoadingDeleted = true;
    this.customersService.getDeleted().pipe(takeUntil(this.destroy$)).subscribe({
      next: customers => { this.deletedCustomers = customers; this.isLoadingDeleted = false; },
      error: () => { this.isLoadingDeleted = false; }
    });
  }

  restoreCustomer(customer: Customer): void {
    this.customersService.restore(customer._id!).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Restored', detail: `${customer.companyName} has been restored` });
        this.deletedCustomers = this.deletedCustomers.filter(c => c._id !== customer._id);
        this.loadCustomers();
      }
    });
  }

  permanentlyDeleteCustomer(customer: Customer): void {
    this.confirmationService.confirm({
      message: `Permanently delete ${customer.companyName}? This cannot be undone.`,
      header: 'Permanent Delete',
      icon: 'pi pi-exclamation-triangle',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.customersService.hardDelete(customer._id!).pipe(takeUntil(this.destroy$)).subscribe({
          next: () => {
            this.messageService.add({ severity: 'success', summary: 'Deleted', detail: `${customer.companyName} permanently deleted` });
            this.deletedCustomers = this.deletedCustomers.filter(c => c._id !== customer._id);
          }
        });
      }
    });
  }

  getStatusSeverity(status: CustomerStatus): 'success' | 'warning' | 'info' {
    switch (status) {
      case CustomerStatus.ACTIVE:
        return 'success';
      case CustomerStatus.LEAD:
        return 'warning';
      case CustomerStatus.INACTIVE:
        return 'info';
      default:
        return 'info';
    }
  }

  isFollowUpOverdue(date: Date | undefined): boolean {
    if (!date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const followUpDate = new Date(date);
    followUpDate.setHours(0, 0, 0, 0);
    return followUpDate < today;
  }

  isFollowUpToday(date: Date | undefined): boolean {
    if (!date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const followUpDate = new Date(date);
    followUpDate.setHours(0, 0, 0, 0);
    return followUpDate.getTime() === today.getTime();
  }

  getFollowUpSeverity(date: Date | undefined): 'success' | 'warning' | 'danger' | 'info' | null {
    if (!date) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const followUpDate = new Date(date);
    followUpDate.setHours(0, 0, 0, 0);

    if (followUpDate.getTime() === today.getTime()) {
      return 'warning'; // Today - urgent
    } else if (followUpDate < today) {
      return 'danger'; // Overdue
    } else {
      return 'success'; // Future
    }
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach((key) => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }

  get visibleInteractions(): Interaction[] {
    const sorted = [...this.customerInteractions].sort(
      (a, b) => new Date(b.interactionDate).getTime() - new Date(a.interactionDate).getTime()
    );
    return this.showAllInteractions ? sorted : sorted.slice(0, this.INTERACTIONS_PREVIEW);
  }

  // Follow-up action methods
  openFollowUpDialog(customer: Customer): void {
    this.selectedCustomer = customer;
    this.showAllInteractions = false;
    this.customerInteractions = [];
    this.customerOpenDeals = [];
    this.selectedDealId = null;
    this.followUpForm.patchValue({ message: '' });
    this.showFollowUpDialog = true;

    this.isLoadingInteractions = true;
    this.isLoadingDeals = true;

    forkJoin({
      interactions: this.interactionsService.getByCustomer(customer._id!),
      deals: this.dealsService.getAll({ customerId: customer._id!, isDeleted: false }),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ interactions, deals }) => {
          this.customerInteractions = interactions;
          this.customerOpenDeals = deals.filter(d => d.stageKey !== 'won' && d.stageKey !== 'lost');
          if (this.customerOpenDeals.length === 1) {
            this.selectedDealId = this.customerOpenDeals[0]._id;
          }
          this.isLoadingInteractions = false;
          this.isLoadingDeals = false;
        },
        error: () => {
          this.isLoadingInteractions = false;
          this.isLoadingDeals = false;
        },
      });
  }

  closeFollowUpDialog(): void {
    this.showFollowUpDialog = false;
    this.selectedCustomer = null;
    this.customerInteractions = [];
    this.customerOpenDeals = [];
    this.selectedDealId = null;
    this.showAllInteractions = false;
    this.followUpForm.reset();
  }

  completeFollowUp(): void {
    if (this.followUpForm.invalid || !this.selectedCustomer) {
      this.markFormGroupTouched(this.followUpForm);
      return;
    }

    this.isProcessingFollowUp = true;
    const formValue = this.followUpForm.value;

    const interactionDto: CreateInteractionDto = {
      customerId: this.selectedCustomer._id!,
      type: InteractionType.CALL,
      subject: 'Follow-up completed',
      summary: formValue.message,
      interactionDate: new Date().toISOString(),
    };

    this.interactionsService.create(interactionDto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isProcessingFollowUp = false;
          this.showFollowUpDialog = false;
          // Open next-step dialog — pre-select deal if only one open deal
          this.nextStepForm.reset({
            dealId: this.selectedDealId,
            type: 'call',
            date: null,
            note: '',
          });
          this.showNextStepDialog = true;
        },
        error: (error) => {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: error.error?.message || 'Failed to log interaction',
          });
          this.isProcessingFollowUp = false;
        },
      });
  }

  private initializeNextStepForm(): void {
    this.nextStepForm = this.fb.group({
      dealId: [null, Validators.required],
      type: ['call', Validators.required],
      date: [null, Validators.required],
      note: [''],
    });
  }

  saveNextStep(): void {
    if (this.nextStepForm.invalid) {
      this.nextStepForm.markAllAsTouched();
      return;
    }

    const v = this.nextStepForm.value;
    const dealId: string = v.dealId;
    const payload: UpdateDealPayload = {
      nextStepDate: v.date instanceof Date ? v.date.toISOString() : v.date,
      nextStepType: v.type,
      nextStepNote: v.note || undefined,
    };

    this.dealsService.update(dealId, payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.messageService.add({
            severity: 'success',
            summary: 'Done',
            detail: 'Follow-up logged and next step saved',
          });
          this.showNextStepDialog = false;
          this.selectedCustomer = null;
          this.customerOpenDeals = [];
          this.selectedDealId = null;
          this.loadCustomers();
        },
        error: (error) => {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: error.error?.message || 'Failed to save next step',
          });
        },
      });
  }

  skipNextStep(): void {
    this.showNextStepDialog = false;
    this.selectedCustomer = null;
    this.customerOpenDeals = [];
    this.selectedDealId = null;
    this.loadCustomers();
  }

  // Import Excel functionality
  openImportDialog(): void {
    this.showImportDialog = true;
    this.selectedFile = null;
    this.importResults = null;
  }

  closeImportDialog(): void {
    this.showImportDialog = false;
    this.selectedFile = null;
    this.importResults = null;
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      const validTypes = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'];
      if (!validTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls)$/)) {
        this.messageService.add({
          severity: 'error',
          summary: 'Invalid File',
          detail: 'Please select a valid Excel file (.xlsx or .xls)',
        });
        return;
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        this.messageService.add({
          severity: 'error',
          summary: 'File Too Large',
          detail: 'File size must be less than 5MB',
        });
        return;
      }

      this.selectedFile = file;
      this.importResults = null;
    }
  }

  validateFile(): void {
    if (!this.selectedFile) return;

    this.isImporting = true;
    const formData = new FormData();
    formData.append('file', this.selectedFile);

    this.customersService.validateExcelImport(formData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.importResults = response.data;
          this.isImporting = false;

          // Show validation summary
          if (this.importResults.success > 0 && this.importResults.failed === 0) {
            this.messageService.add({
              severity: 'success',
              summary: 'Validation Successful',
              detail: `All ${this.importResults.success} rows are valid and ready to import`,
            });
          } else if (this.importResults.failed > 0) {
            this.messageService.add({
              severity: 'warn',
              summary: 'Validation Completed',
              detail: `${this.importResults.success} rows valid, ${this.importResults.failed} rows have errors`,
            });
          }
        },
        error: (error) => {
          this.messageService.add({
            severity: 'error',
            summary: 'Validation Failed',
            detail: error.error?.message || 'Failed to validate file',
          });
          this.isImporting = false;
        },
      });
  }

  confirmImport(): void {
    if (!this.selectedFile) return;

    this.isImporting = true;
    const formData = new FormData();
    formData.append('file', this.selectedFile);

    this.customersService.importFromExcel(formData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.importResults = response.data;
          this.isImporting = false;

          if (response.data.success > 0) {
            this.messageService.add({
              severity: 'success',
              summary: 'Import Successful',
              detail: `Successfully imported ${response.data.success} customers`,
            });
            this.loadCustomers();
          }

          if (response.data.failed > 0) {
            this.messageService.add({
              severity: 'warn',
              summary: 'Partial Import',
              detail: `${response.data.failed} rows failed to import`,
            });
          }
        },
        error: (error) => {
          this.messageService.add({
            severity: 'error',
            summary: 'Import Failed',
            detail: error.error?.message || 'Failed to import customers',
          });
          this.isImporting = false;
        },
      });
  }

  downloadTemplate(): void {
    // Use dynamic import for xlsx
    import('xlsx').then(XLSX => {
      // Create template data
      const templateData = [
        {
          'Company Name': 'Example Corp',
          'Contact Person': 'John Doe',
          'Phone': '+1234567890',
          'Email': 'john@example.com',
          'Status': 'Lead',
          'Address': '123 Main St, City, Country',
          'Website': 'https://example.com',
          'LinkedIn Page': 'https://linkedin.com/company/example',
          'Industry': 'Technology',
          'Notes': 'Sample notes',
          'First Contact Date': '2026-01-15',
          'Scheduled Meeting': '2026-04-20',
          'Next Follow Up': '2026-04-15'
        }
      ];

      // Create workbook and worksheet
      const worksheet = XLSX.utils.json_to_sheet(templateData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Customers');

      // Set column widths
      worksheet['!cols'] = [
        { wch: 20 }, // Company Name
        { wch: 20 }, // Contact Person
        { wch: 15 }, // Phone
        { wch: 25 }, // Email
        { wch: 12 }, // Status
        { wch: 30 }, // Address
        { wch: 25 }, // Website
        { wch: 35 }, // LinkedIn Page
        { wch: 15 }, // Industry
        { wch: 30 }, // Notes
        { wch: 18 }, // First Contact Date
        { wch: 18 }, // Scheduled Meeting
        { wch: 15 }, // Next Follow Up
      ];

      // Generate and download file
      XLSX.writeFile(workbook, 'customers_import_template.xlsx');

      this.messageService.add({
        severity: 'success',
        summary: 'Template Downloaded',
        detail: 'Excel template has been downloaded',
      });
    });
  }

  hideEmail(email?: string): string {
    if (!email) return 'N/A';
    return email;
  }

  truncateEmail(email?: string): string {
    if (!email) return 'N/A';
    return email.length > 25 ? email.slice(0, 25) + '…' : email;
  }

  copyEmail(email: string, event: Event): void {
    event.stopPropagation();
    navigator.clipboard.writeText(email);
  }

  getLinkedInUrl(customer: Customer): string | null {
    // First check if customer has contacts array with LinkedIn
    if (customer.contacts && customer.contacts.length > 0) {
      const firstContactWithLinkedIn = customer.contacts.find(c => c.linkedinPage);
      if (firstContactWithLinkedIn?.linkedinPage) {
        return this.ensureHttps(firstContactWithLinkedIn.linkedinPage);
      }
    }

    // Fallback to customer's primary LinkedIn field
    if (customer.linkedinPage) {
      return this.ensureHttps(customer.linkedinPage);
    }

    return null;
  }

  private ensureHttps(url: string): string {
    if (!url) return url;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return 'https://' + url;
  }

  // User filtering methods
  private syncFiltersToUrl(): void {
    const queryParams: Record<string, string | null> = {
      users: this.selectedUserIds.size > 0 ? [...this.selectedUserIds].join(',') : null,
      unassigned: this.showUnassigned ? '1' : null,
      qf: this.activeQuickFilter ?? null,
      dateFrom: this.dateFrom ? this.dateFrom.toISOString().split('T')[0] : null,
      dateTo: this.dateTo ? this.dateTo.toISOString().split('T')[0] : null,
    };
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  toggleUserFilter(userId: string): void {
    if (this.selectedUserIds.has(userId)) {
      this.selectedUserIds.delete(userId);
    } else {
      this.selectedUserIds.add(userId);
    }
    this.syncFiltersToUrl();
    this.applyUserFilter();
  }

  toggleUnassignedFilter(): void {
    this.showUnassigned = !this.showUnassigned;
    this.syncFiltersToUrl();
    this.applyUserFilter();
  }

  isUserSelected(userId: string): boolean {
    return this.selectedUserIds.has(userId);
  }

  clearAllFilters(): void {
    this.selectedUserIds.clear();
    this.showUnassigned = false;
    this.activeQuickFilter = null;
    this.dateFrom = null;
    this.dateTo = null;
    this.syncFiltersToUrl();
    this.applyUserFilter();
  }

  toggleQuickFilter(filter: 'today' | 'overdue'): void {
    this.activeQuickFilter = this.activeQuickFilter === filter ? null : filter;
    this.syncFiltersToUrl();
    this.applyUserFilter();
  }

  applyUserFilter(): void {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let base = this.customers;

    // Apply quick filter first (uses earliestNextStepDate from open deals)
    if (this.activeQuickFilter === 'today') {
      base = base.filter(c => {
        if (!c.earliestNextStepDate) return false;
        const d = new Date(c.earliestNextStepDate);
        d.setHours(0, 0, 0, 0);
        return d.getTime() === today.getTime();
      });
    } else if (this.activeQuickFilter === 'overdue') {
      base = base.filter(c => {
        if (!c.earliestNextStepDate) return false;
        const d = new Date(c.earliestNextStepDate);
        d.setHours(0, 0, 0, 0);
        return d < today;
      });
    }

    // Then apply user filter on top.
    // Effective owner = assignedTo if set, otherwise createdBy (fallback for legacy records).
    if (this.selectedUserIds.size === 0 && !this.showUnassigned) {
      this.filteredCustomers = base;
    } else {
      this.filteredCustomers = base.filter(customer => {
        const effectiveOwner = customer.assignedTo ?? customer.createdBy ?? null;
        if (this.showUnassigned && !effectiveOwner) return true;
        if (this.selectedUserIds.size === 0) return false;
        if (!effectiveOwner) return false;
        const ownerId = typeof effectiveOwner === 'string'
          ? effectiveOwner
          : (effectiveOwner as any)?._id;
        return ownerId && this.selectedUserIds.has(ownerId);
      });
    }

    // Apply date range filter (matches createdAt OR updatedAt within range)
    if (this.dateFrom || this.dateTo) {
      const to = this.dateTo ? new Date(this.dateTo) : null;
      if (to) to.setHours(23, 59, 59, 999);
      this.filteredCustomers = this.filteredCustomers.filter(c => {
        const dates = [c.createdAt, c.updatedAt].filter(Boolean).map(d => new Date(d!));
        return dates.some(d =>
          (!this.dateFrom || d >= this.dateFrom) && (!to || d <= to)
        );
      });
    }

    this.calculateStats(this.filteredCustomers);
  }

  onDateFilterChange(): void {
    this.syncFiltersToUrl();
    this.applyUserFilter();
  }

  clearDateFilters(): void {
    this.dateFrom = null;
    this.dateTo = null;
    this.syncFiltersToUrl();
    this.applyUserFilter();
  }

  openQuickView(companyName: string, event: Event): void {
    event.stopPropagation();
    const customer = this.customers.find(c => c.companyName === companyName);
    if (!customer) return;
    this.quickViewCustomer = customer;
    this.quickViewInteractions = [];
    this.showQuickViewDialog = true;
    this.isLoadingQuickView = true;
    this.interactionsService.getByCustomer(customer._id!)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (interactions) => {
          this.quickViewInteractions = interactions
            .sort((a, b) => new Date(b.interactionDate).getTime() - new Date(a.interactionDate).getTime())
            .slice(0, 5);
          this.isLoadingQuickView = false;
        },
        error: () => { this.isLoadingQuickView = false; }
      });
  }

  filterCompanies(event: { query: string }): void {
    const query = event.query.toLowerCase();
    const uniqueNames = [...new Set(this.customers.map(c => c.companyName))];
    this.companySuggestions = uniqueNames.filter(name =>
      name.toLowerCase().includes(query)
    );
  }

  onCompanySelected(event: AutoCompleteSelectEvent): void {
    const companyName = event.value as string;
    const match = this.customers.find(c => c.companyName === companyName);
    if (!match) return;

    // Switch to edit mode and fill all fields
    this.isEditMode = true;
    this.selectedCustomer = match;

    this.contacts.clear();

    if (match.contacts && match.contacts.length > 0) {
      match.contacts.forEach((contact, index) => {
        const linkedinPage = index === 0
          ? (contact.linkedinPage || match.linkedinPage || '')
          : (contact.linkedinPage || '');
        this.contacts.push(this.fb.group({
          contactPerson: [contact.contactPerson || ''],
          position: [contact.position || ''],
          phone: [contact.phone || ''],
          email: [contact.email || ''],
          linkedinPage: [linkedinPage],
        }));
      });
    } else {
      this.contacts.push(this.fb.group({
        contactPerson: [match.contactPerson || ''],
        position: [''],
        phone: [match.phone || ''],
        email: [match.email || ''],
        linkedinPage: [match.linkedinPage || ''],
      }));
    }

    this.customerForm.patchValue({
      companyName: match.companyName,
      industry: match.industry,
      address: match.address,
      website: match.website,
      notes: match.notes,
    });

    this.messageService.add({
      severity: 'info',
      summary: 'Existing Company',
      detail: `"${match.companyName}" already exists. You can edit it here.`,
    });
  }

  analyzeOne(customer: Customer): void {
    if (!customer._id) return;
    const payload = this.buildPayload(customer);
    this.aiService.analyzeCustomer(payload).subscribe({
      next: (result) => {
        this.aiService.setCachedAnalysis(customer._id!, result);
        (customer as any).ai_status = result.status;
        this.messageService.add({ severity: 'success', summary: 'AI Analysis', detail: `${customer.companyName}: ${result.status}` });
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'AI Error', detail: 'Analysis failed' });
      }
    });
  }

  async analyzeAll(): Promise<void> {
    this.isAnalyzingAll = true;
    const customers = this.filteredCustomers;
    for (let i = 0; i < customers.length; i++) {
      this.analyzeAllProgress = `${i + 1} / ${customers.length}`;
      await firstValueFrom(this.aiService.analyzeCustomer(this.buildPayload(customers[i]))).then(result => {
        this.aiService.setCachedAnalysis(customers[i]._id!, result);
        (customers[i] as any).ai_status = result.status;
      }).catch(() => {});
      await new Promise(r => setTimeout(r, 300));
    }
    this.isAnalyzingAll = false;
    this.analyzeAllProgress = null;
  }

  private buildPayload(customer: Customer): CustomerAiPayload {
    return {
      id: customer._id || '',
      name: customer.companyName,
      notes: customer.notes || '',
      last_contact_date: customer.lastContactedAt ? new Date(customer.lastContactedAt).toISOString() : null,
      order_history: [],
      tags: [],
      reply_language: 'English',
    };
  }

  // CRM meeting form: deal options for the selected customer
  crmMeetingDealOptions: { label: string; value: string }[] = [];
  isLoadingCrmMeetingDeals = false;

  private initializeMeetingForm(): void {
    this.meetingForm = this.fb.group({
      title: ['', Validators.required],
      customerName: ['', Validators.required],
      dealId: [null],
      contactPerson: [''],
      phone: [''],
      meetingDate: [null, Validators.required],
      duration: [30],
      address: [''],
      notes: [''],
      inviteCustomer: [false],
      customerEmail: [''],
    });
  }

  openMeetingForCustomer(customer: Customer): void {
    this.selectedMeetingCustomer = customer;
    const firstContact = customer.contacts?.[0];
    const email = firstContact?.email || customer.email || '';
    this.meetingForm.reset();
    this.meetingForm.patchValue({
      title: `Meeting with ${customer.companyName}`,
      customerName: customer.companyName || '',
      dealId: null,
      contactPerson: firstContact?.contactPerson || customer.contactPerson || '',
      phone: firstContact?.phone || customer.phone || '',
      address: (customer as any).address || '',
      duration: 30,
      inviteCustomer: false,
      customerEmail: email,
    });
    this.crmMeetingDealOptions = [];
    if (customer._id) {
      this.isLoadingCrmMeetingDeals = true;
      this.dealsService.getAll({ customerId: customer._id, isDeleted: false }).pipe(takeUntil(this.destroy$)).subscribe({
        next: (deals) => {
          this.isLoadingCrmMeetingDeals = false;
          this.crmMeetingDealOptions = deals
            .filter(d => d.stageKey !== 'won' && d.stageKey !== 'lost')
            .map(d => ({ label: d.title, value: d._id }));
          if (this.crmMeetingDealOptions.length === 1) {
            this.meetingForm.patchValue({ dealId: this.crmMeetingDealOptions[0].value });
          }
        },
        error: () => { this.isLoadingCrmMeetingDeals = false; },
      });
    }
    this.showMeetingDialog = true;
  }

  openMeetingFromCustomer(): void {
    const cv = this.customerForm.value;
    const firstContact = cv.contacts?.[0];
    this.meetingForm.reset();
    this.meetingForm.patchValue({
      title: cv.companyName ? `Meeting with ${cv.companyName}` : '',
      customerName: cv.companyName || '',
      contactPerson: firstContact?.contactPerson || '',
      phone: firstContact?.phone || '',
      address: cv.address || '',
      duration: 30,
    });
    this.showMeetingDialog = true;
  }

  importAddressFromCustomer(): void {
    const addr = this.customerForm.get('address')?.value;
    if (addr) this.meetingForm.patchValue({ address: addr });
  }

  saveMeeting(): void {
    if (this.meetingForm.invalid) {
      this.meetingForm.markAllAsTouched();
      return;
    }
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
      status: MeetingStatus.SCHEDULED,
      customerId: this.selectedMeetingCustomer?._id || undefined,
      dealId: v.dealId || undefined,
      inviteCustomer: v.inviteCustomer || undefined,
      customerEmail: v.inviteCustomer && v.customerEmail ? v.customerEmail : undefined,
    };

    // Check for existing scheduled meeting for this customer
    this.meetingsService.getAll().pipe(takeUntil(this.destroy$)).subscribe({
      next: (meetings) => {
        const pending = meetings.find(
          m => m.status === MeetingStatus.SCHEDULED &&
               m.customerName.toLowerCase() === v.customerName.toLowerCase()
        );
        if (pending) {
          this.crmPendingMeeting = pending;
          this.crmPendingNewDto = dto;
          this.showMeetingDialog = false;
          this.showCrmPendingWarning = true;
        } else {
          this.doCreateMeeting(dto);
        }
      },
      error: () => { this.doCreateMeeting(dto); }
    });
  }

  private doCreateMeeting(dto: CreateMeetingDto): void {
    this.isSavingMeeting = true;
    this.meetingsService.create(dto).subscribe({
      next: () => {
        this.isSavingMeeting = false;
        this.showMeetingDialog = false;
        this.showCrmPendingWarning = false;
        this.crmPendingNewDto = null;
        this.messageService.add({ severity: 'success', summary: 'Meeting Scheduled', detail: `Meeting "${dto.title}" has been saved.` });
      },
      error: () => {
        this.isSavingMeeting = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save meeting.' });
      }
    });
  }

  completeCrmPendingMeeting(): void {
    if (!this.crmPendingMeeting?._id) return;
    this.isCompletingCrmPending = true;
    this.meetingsService.updateStatus(this.crmPendingMeeting._id, MeetingStatus.COMPLETED).subscribe({
      next: () => {
        this.isCompletingCrmPending = false;
        this.showCrmPendingWarning = false;
        this.messageService.add({ severity: 'success', summary: 'Done', detail: 'Previous meeting marked as completed.' });
        this.loadCustomers();
      },
      error: () => {
        this.isCompletingCrmPending = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to complete meeting.' });
      }
    });
  }

  scheduleCrmNewAnyway(): void {
    if (!this.crmPendingNewDto) { this.showCrmPendingWarning = false; return; }
    this.doCreateMeeting(this.crmPendingNewDto);
  }

  getCreatedByName(createdBy: any): string | null {
    if (!createdBy) return null;
    if (typeof createdBy === 'string') return null;
    if (createdBy.firstName) return `${createdBy.firstName} ${createdBy.lastName || ''}`.trim();
    return null;
  }

  // Returns the name of whoever currently owns the customer:
  // assignedTo takes priority over createdBy (legacy).
  getOwnerName(customer: Customer): string | null {
    const owner = customer.assignedTo ?? customer.createdBy ?? null;
    return this.getCreatedByName(owner);
  }

  getUserInitials(user: User): string {
    return (user.firstName.charAt(0) + user.lastName.charAt(0)).toUpperCase();
  }

  getUserFullName(user: User): string {
    return `${user.firstName} ${user.lastName}`;
  }

  get visibleManagerUsers(): User[] {
    return this.managerUsers.slice(0, this.maxVisibleUsers);
  }

  get dropdownManagerUsers(): User[] {
    return this.managerUsers.slice(this.maxVisibleUsers);
  }

  get hasDropdownUsers(): boolean {
    return this.managerUsers.length > this.maxVisibleUsers;
  }
}
