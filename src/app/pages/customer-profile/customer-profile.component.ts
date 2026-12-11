import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Location } from '@angular/common';
import { Subject, takeUntil, forkJoin } from 'rxjs';
import { trigger, transition, style, animate } from '@angular/animations';
import { TimelineModule } from 'primeng/timeline';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { Select } from 'primeng/select';
import { DatePicker } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ChipModule } from 'primeng/chip';
import { SkeletonModule } from 'primeng/skeleton';
import { MessageModule } from 'primeng/message';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { CustomersService } from '../../services/customers.service';
import { InteractionsService } from '../../services/interactions.service';
import { AiService } from '../../services/ai.service';
import { UsersService, User as AppUser } from '../../services/users.service';
import { MeetingsService } from '../../services/meetings.service';
import { DealsService, Deal, CreateDealPayload } from '../../services/deals.service';
import { PipelineStagesService, PipelineStage } from '../../services/pipeline-stages.service';
import { AuthService } from '../../services/auth.service';
import { Meeting, MeetingStatus, CreateMeetingDto } from '../../models/meeting.model';
import { Customer, CustomerStatus, AssignmentLogEntry } from '../../models/customer.model';
import { Interaction, InteractionType, CallOutcome, CreateInteractionDto } from '../../models/interaction.model';
import { CustomerAiPayload, CustomerAiResult } from '../../models/ai.models';
import { ExternalLinkPipe } from '../../pipes/external-link.pipe';
import { TranslateModule } from '@ngx-translate/core';
import { Tooltip } from 'primeng/tooltip';
import { AmdPipe } from '../../shared/pipes/amd.pipe';
import { AppDatePipe } from '../../shared/pipes/app-date.pipe';

@Component({
  selector: 'app-customer-profile',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    TimelineModule,
    CardModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TextareaModule,
    Select,
    DatePicker,
    InputNumberModule,
    TagModule,
    ToastModule,
    ChipModule,
    SkeletonModule,
    MessageModule,
    ConfirmDialogModule,
    ExternalLinkPipe,
    TranslateModule,
    Tooltip,
    AmdPipe,
    AppDatePipe,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './customer-profile.component.html',
  styleUrl: './customer-profile.component.scss',
  animations: [
    trigger('slideDown', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-12px)' }),
        animate('220ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ]
})
export class CustomerProfileComponent implements OnInit, OnDestroy {
  customer: Customer | null = null;
  interactions: Interaction[] = [];
  isLoading = false;
  showInteractionDialog = false;
  showAddContactDialog = false;
  interactionForm!: FormGroup;
  addContactForm!: FormGroup;
  isSubmitting = false;
  isSavingContact = false;
  customerId: string = '';
  InteractionType = InteractionType;
  CallOutcome = CallOutcome;
  minFollowUpDate = new Date();
  isEditingNotes = false;
  editedNotes = '';
  isEditMode = false;
  editingInteractionId: string | null = null;

  // Profile edit mode
  isEditingProfile = false;
  isSavingProfile = false;
  profileEditForm!: FormGroup;

  // Contact-person inline edit
  editingContactIndex: number | null = null;
  editingContactForm!: FormGroup;
  isSavingContactEdit = false;
  deletingContactIndex: number | null = null;

  // Assignment
  assignableUsers: AppUser[] = [];
  selectedAssigneeId: string | null = null;
  isReassigning = false;
  showAssignmentLog = false;
  assignmentLog: AssignmentLogEntry[] = [];
  isLoadingLog = false;

  // Meeting
  showMeetingDialog = false;
  meetingForm!: FormGroup;
  isSavingMeeting = false;
  customerMeetings: Meeting[] = [];
  showPendingMeetingWarning = false;
  pendingMeeting: Meeting | null = null;
  isCompletingMeeting = false;
  showEditMeetingDialog = false;
  editMeetingForm!: FormGroup;
  isSavingEditMeeting = false;
  profileMeetingDealOptions: { label: string; value: string }[] = [];
  isLoadingProfileMeetingDeals = false;
  // Next step after completing a meeting
  showMeetingNextStepDialog = false;
  meetingNextStepForm!: FormGroup;
  isSavingMeetingNextStep = false;
  meetingNextStepDealOptions: { label: string; value: string }[] = [];
  meetingNextStepTypeOptions = [
    { label: 'Call', value: 'call' },
    { label: 'Email', value: 'email' },
    { label: 'WhatsApp', value: 'whatsapp' },
    { label: 'Meeting', value: 'meeting' },
    { label: 'Send Sample', value: 'send_sample' },
    { label: 'Send Quote', value: 'send_quote' },
    { label: 'Other', value: 'other' },
  ];

  // Deals (pipeline) — inline section
  customerDeals: Deal[] = [];
  isLoadingDeals = false;
  pipelineStages: PipelineStage[] = [];
  showNewDealDialog = false;
  profileDealForm!: FormGroup;
  isSavingDeal = false;
  openStageOptions: { label: string; value: string }[] = [];
  closedDealsExpanded = false;

  get openCustomerDeals(): Deal[] {
    return this.customerDeals.filter(d => d.stageKey !== 'won' && d.stageKey !== 'lost');
  }
  get closedCustomerDeals(): Deal[] {
    return this.customerDeals.filter(d => d.stageKey === 'won' || d.stageKey === 'lost');
  }

  private destroy$ = new Subject<void>();

  get aiEnabled$() { return this.aiService.aiEnabled$; }
  isAnalyzing = false;
  aiResult: CustomerAiResult | null = null;
  aiError = false;

  interactionTypeOptions = [
    { label: 'Phone Call', value: InteractionType.CALL, icon: 'pi pi-phone' },
    { label: 'Email', value: InteractionType.EMAIL, icon: 'pi pi-envelope' },
    { label: 'WhatsApp', value: InteractionType.WHATSAPP, icon: 'pi pi-whatsapp' },
    { label: 'Telegram', value: InteractionType.TELEGRAM, icon: 'pi pi-send' },
    { label: 'LinkedIn', value: InteractionType.LINKEDIN, icon: 'pi pi-linkedin' },
    { label: 'In Person', value: InteractionType.IN_PERSON, icon: 'pi pi-users' },
  ];

  callOutcomeOptions = [
    { label: 'Answered', value: CallOutcome.ANSWERED },
    { label: 'Busy', value: CallOutcome.BUSY },
    { label: 'No Answer', value: CallOutcome.NO_ANSWER },
    { label: 'Voicemail', value: CallOutcome.VOICEMAIL },
    { label: 'Follow-up Needed', value: CallOutcome.FOLLOW_UP_NEEDED },
  ];

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private location: Location,
    private customersService: CustomersService,
    private interactionsService: InteractionsService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService,
    private aiService: AiService,
    private usersService: UsersService,
    private meetingsService: MeetingsService,
    private dealsService: DealsService,
    private pipelineStagesService: PipelineStagesService,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.customerId = this.route.snapshot.paramMap.get('id') || '';
    if (!this.customerId) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Customer ID not found',
      });
      this.router.navigate(['/crm-dashboard']);
      return;
    }

    this.initializeForm();
    this.initializeAddContactForm();
    this.initializeProfileEditForm();
    this.initializeMeetingForm();
    this.initializeProfileDealForm();
    this.loadCustomerData();
    this.loadAssignableUsers();
    this.loadDealsAndStages();
    const cached = this.aiService.getCachedAnalysis(this.customerId);
    if (cached) this.aiResult = cached;
  }

  private initializeProfileDealForm(): void {
    this.profileDealForm = this.fb.group({
      title:          ['', [Validators.required, Validators.minLength(2)]],
      stageId:        [null, Validators.required],
      estimatedValue: [null],
      nextStepDate:   [null, Validators.required],
    });
  }

  private loadDealsAndStages(): void {
    this.isLoadingDeals = true;
    forkJoin({
      deals:  this.dealsService.getAll({ customerId: this.customerId, isDeleted: false }),
      stages: this.pipelineStagesService.getAll(),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.pipelineStages = data.stages.filter(s => s.isActive);
          this.customerDeals = data.deals;
          const openStages = this.pipelineStages
            .filter(s => s.type === 'open')
            .sort((a, b) => a.order - b.order);
          this.openStageOptions = openStages.map(s => ({
            label: s.nameHy || s.nameEn,
            value: s._id,
          }));
          this.isLoadingDeals = false;
        },
        error: () => { this.isLoadingDeals = false; },
      });
  }

  openNewDealForCustomer(): void {
    const first = this.openStageOptions[0];
    this.profileDealForm.reset({
      title: '',
      stageId: first?.value || null,
      estimatedValue: null,
      nextStepDate: null,
    });
    this.showNewDealDialog = true;
  }

  saveCustomerDeal(): void {
    if (this.profileDealForm.invalid) {
      this.profileDealForm.markAllAsTouched();
      return;
    }
    const me = this.authService.getCurrentUser();
    if (!me) return;
    const v = this.profileDealForm.value;
    const dto: CreateDealPayload = {
      title: v.title.trim(),
      customerId: this.customerId,
      ownerId: me.id,
      stageId: v.stageId,
      estimatedValue: v.estimatedValue ?? undefined,
      nextStepDate: v.nextStepDate instanceof Date ? v.nextStepDate.toISOString() : undefined,
    };
    this.isSavingDeal = true;
    this.dealsService.create(dto).pipe(takeUntil(this.destroy$)).subscribe({
      next: (created) => {
        this.customerDeals = [created, ...this.customerDeals];
        this.isSavingDeal = false;
        this.showNewDealDialog = false;
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Deal created',
        });
      },
      error: () => {
        this.isSavingDeal = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to create deal',
        });
      },
    });
  }

  getDealStageName(deal: Deal): string {
    if (typeof deal.stageId !== 'string' && deal.stageId) {
      return (deal.stageId as PipelineStage).nameHy || (deal.stageId as PipelineStage).nameEn;
    }
    const stage = this.pipelineStages.find(s => s.key === deal.stageKey);
    return stage ? (stage.nameHy || stage.nameEn) : deal.stageKey;
  }

  getDealStageSeverity(deal: Deal): 'success' | 'danger' | 'info' {
    const stage = this.pipelineStages.find(s => s.key === deal.stageKey);
    if (!stage) return 'info';
    if (stage.type === 'won') return 'success';
    if (stage.type === 'lost') return 'danger';
    return 'info';
  }

  isDealOverdue(deal: Deal): boolean {
    if (!deal.nextStepDate) return false;
    return new Date(deal.nextStepDate).getTime() < Date.now();
  }



  goToPipeline(dealId: string): void {
    this.router.navigate(['/pipeline'], { queryParams: { deal: dealId } });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get contactPersonOptions(): { label: string; value: string }[] {
    const contacts = this.customer?.contacts || [];
    if (contacts.length > 0) {
      return contacts.map(c => ({ label: c.contactPerson, value: c.contactPerson }));
    }
    if (this.customer?.contactPerson) {
      return [{ label: this.customer.contactPerson, value: this.customer.contactPerson }];
    }
    return [];
  }

  private initializeForm(): void {
    this.interactionForm = this.fb.group({
      type: [InteractionType.CALL, [Validators.required]],
      contactPerson: [null, [Validators.required]],
      subject: [''],
      summary: ['', [Validators.required, Validators.minLength(5)]],
      outcome: [null],
      duration: [null],
      interactionDate: [new Date(), [Validators.required]],
      nextFollowUpDate: [null],
    });

    // No required validators on call-specific fields — all optional
  }

  loadCustomerData(): void {
    this.isLoading = true;
    forkJoin({
      customer: this.customersService.getById(this.customerId),
      interactions: this.interactionsService.getByCustomer(this.customerId),
      meetings: this.meetingsService.getByCustomer(this.customerId),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.customer = data.customer;
          this.interactions = data.interactions.sort((a, b) =>
            new Date(b.interactionDate).getTime() - new Date(a.interactionDate).getTime()
          );
          this.customerMeetings = data.meetings;
          this.isLoading = false;
          this.syncSelectedAssignee();
        },
        error: () => {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to load customer data',
          });
          this.isLoading = false;
          this.router.navigate(['/crm-dashboard']);
        },
      });
  }

  private initializeAddContactForm(): void {
    this.addContactForm = this.fb.group({
      contactPerson: ['', [Validators.required, Validators.minLength(2)]],
      position: [''],
      phone: [''],
      email: ['', [Validators.email]],
      linkedinPage: [''],
    });
  }

  // ─── Customer profile edit ───────────────────────────────────────────────

  private initializeProfileEditForm(): void {
    this.profileEditForm = this.fb.group({
      companyName:      ['', [Validators.required, Validators.minLength(2)]],
      contactPerson:    ['', [Validators.required, Validators.minLength(2)]],
      phone:            [''],
      email:            ['', [Validators.email]],
      website:          [''],
      linkedinPage:     [''],
      industry:         [''],
      address:          [''],
      lastContactedAt:  [null],
      nextFollowUpAt:   [null],
    });
  }

  startEditProfile(): void {
    if (!this.customer) return;
    if (!this.profileEditForm) this.initializeProfileEditForm();
    this.profileEditForm.reset({
      companyName:      this.customer.companyName || '',
      contactPerson:    this.customer.contactPerson || '',
      phone:            this.customer.phone || '',
      email:            this.customer.email || '',
      website:          this.customer.website || '',
      linkedinPage:     this.customer.linkedinPage || '',
      industry:         this.customer.industry || '',
      address:          this.customer.address || '',
      lastContactedAt:  this.customer.lastContactedAt ? new Date(this.customer.lastContactedAt) : null,
      nextFollowUpAt:   this.customer.nextFollowUpAt ? new Date(this.customer.nextFollowUpAt) : null,
    });
    this.isEditingProfile = true;
  }

  cancelEditProfile(): void {
    this.isEditingProfile = false;
    this.profileEditForm?.reset();
  }

  saveProfile(): void {
    if (!this.customer || !this.profileEditForm) return;
    if (this.profileEditForm.invalid) {
      this.markFormGroupTouched(this.profileEditForm);
      this.messageService.add({
        severity: 'warn',
        summary: 'Validation',
        detail: 'Please fill required fields correctly.',
      });
      return;
    }

    this.isSavingProfile = true;
    const v = this.profileEditForm.value;
    const dto: any = {
      companyName:     v.companyName?.trim(),
      contactPerson:   v.contactPerson?.trim(),
      phone:           v.phone || undefined,
      email:           v.email || undefined,
      website:         v.website || undefined,
      linkedinPage:    v.linkedinPage || undefined,
      industry:        v.industry || undefined,
      address:         v.address || undefined,
      lastContactedAt: v.lastContactedAt instanceof Date ? v.lastContactedAt.toISOString() : (v.lastContactedAt || null),
      nextFollowUpAt:  v.nextFollowUpAt  instanceof Date ? v.nextFollowUpAt.toISOString()  : (v.nextFollowUpAt || null),
    };

    this.customersService.update(this.customerId, dto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (customer) => {
          this.customer = customer;
          this.isEditingProfile = false;
          this.isSavingProfile = false;
          this.messageService.add({
            severity: 'success',
            summary: 'Saved',
            detail: 'Customer profile updated.',
          });
        },
        error: (err) => {
          this.isSavingProfile = false;
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: err.error?.message || 'Failed to update profile.',
          });
        },
      });
  }

  openInteractionDialog(type?: InteractionType): void {
    if (type) {
      this.interactionForm.patchValue({ type });
    }
    // Auto-fill contact person if only one exists
    const options = this.contactPersonOptions;
    if (options.length === 1) {
      this.interactionForm.patchValue({ contactPerson: options[0].value });
    }
    this.showInteractionDialog = true;
  }

  openAddContactDialog(): void {
    this.addContactForm.reset();
    this.showAddContactDialog = true;
  }

  closeAddContactDialog(): void {
    this.showAddContactDialog = false;
    this.addContactForm.reset();
  }

  private stripContactId(c: any): any {
    const { _id, ...rest } = c;
    return rest;
  }

  saveContact(): void {
    if (this.addContactForm.invalid || !this.customer) return;
    this.isSavingContact = true;
    const newContact = this.addContactForm.value;
    const existingContacts = (this.customer.contacts || []).map(c => this.stripContactId(c));
    const updatedContacts = [...existingContacts, newContact];

    this.customersService.update(this.customerId, { contacts: updatedContacts } as any)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (customer) => {
          this.customer = customer;
          this.isSavingContact = false;
          this.closeAddContactDialog();
          this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Contact person added' });
        },
        error: () => {
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to add contact person' });
          this.isSavingContact = false;
        },
      });
  }

  // ─── Per-contact inline edit / delete ────────────────────────────────────

  startEditContact(index: number): void {
    const contact = this.customer?.contacts?.[index];
    if (!contact) return;
    this.editingContactForm = this.fb.group({
      contactPerson: [contact.contactPerson || '', [Validators.required, Validators.minLength(2)]],
      position:      [contact.position || ''],
      phone:         [contact.phone || ''],
      email:         [contact.email || '', [Validators.email]],
      linkedinPage:  [contact.linkedinPage || ''],
    });
    this.editingContactIndex = index;
  }

  cancelEditContact(): void {
    this.editingContactIndex = null;
    this.editingContactForm?.reset();
  }

  saveEditContact(): void {
    if (!this.customer || this.editingContactIndex === null || !this.editingContactForm) return;
    if (this.editingContactForm.invalid) {
      this.markFormGroupTouched(this.editingContactForm);
      return;
    }

    const idx = this.editingContactIndex;
    const updated = { ...this.editingContactForm.value };
    const contacts = (this.customer.contacts || []).map(c => this.stripContactId(c));
    contacts[idx] = updated;

    this.isSavingContactEdit = true;
    this.customersService.update(this.customerId, { contacts } as any)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (customer) => {
          this.customer = customer;
          this.isSavingContactEdit = false;
          this.editingContactIndex = null;
          this.messageService.add({ severity: 'success', summary: 'Saved', detail: 'Contact updated.' });
        },
        error: () => {
          this.isSavingContactEdit = false;
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to update contact.' });
        },
      });
  }

  deleteContact(index: number): void {
    const contact = this.customer?.contacts?.[index];
    if (!contact || !this.customer) return;

    this.confirmationService.confirm({
      header: 'Delete Contact',
      message: `Remove <strong>${contact.contactPerson}</strong> from this customer?`,
      icon: 'pi pi-exclamation-triangle',
      acceptButtonStyleClass: 'p-button-danger',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      accept: () => {
        const contacts = (this.customer!.contacts || []).map(c => this.stripContactId(c));
        contacts.splice(index, 1);
        this.deletingContactIndex = index;
        this.customersService.update(this.customerId, { contacts } as any)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (customer) => {
              this.customer = customer;
              this.deletingContactIndex = null;
              if (this.editingContactIndex === index) this.editingContactIndex = null;
              this.messageService.add({ severity: 'success', summary: 'Deleted', detail: 'Contact removed.' });
            },
            error: () => {
              this.deletingContactIndex = null;
              this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to delete contact.' });
            },
          });
      },
    });
  }

  onSubmitInteraction(): void {
    if (this.interactionForm.invalid) {
      this.markFormGroupTouched(this.interactionForm);
      return;
    }

    this.isSubmitting = true;
    const formValue = { ...this.interactionForm.value };

    // Convert Date objects to ISO strings
    if (formValue.interactionDate instanceof Date) {
      formValue.interactionDate = formValue.interactionDate.toISOString();
    }

    if (formValue.nextFollowUpDate instanceof Date) {
      formValue.nextFollowUpDate = formValue.nextFollowUpDate.toISOString();
    } else {
      // Remove the field entirely if it's not a valid date
      delete formValue.nextFollowUpDate;
    }

    if (this.isEditMode && this.editingInteractionId) {
      // Update existing interaction
      this.interactionsService
        .update(this.editingInteractionId, formValue)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Interaction updated successfully',
            });
            this.closeInteractionDialog();
            this.isSubmitting = false;
            this.loadCustomerData();
          },
          error: (error) => {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: error.error?.message || 'Failed to update interaction',
            });
            this.isSubmitting = false;
          },
        });
    } else {
      // Create new interaction
      const dto: CreateInteractionDto = {
        ...formValue,
        customerId: this.customerId,
      };

      this.interactionsService
        .create(dto)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.messageService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Interaction logged successfully',
            });
            this.closeInteractionDialog();
            this.isSubmitting = false;
            this.loadCustomerData();
          },
          error: (error) => {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: error.error?.message || 'Failed to log interaction',
            });
            this.isSubmitting = false;
          },
        });
    }
  }

  openEditInteractionDialog(interaction: Interaction): void {
    this.isEditMode = true;
    this.editingInteractionId = interaction._id || null;
    this.interactionForm.patchValue({
      type: interaction.type,
      contactPerson: interaction.contactPerson || null,
      subject: interaction.subject,
      summary: interaction.summary,
      outcome: interaction.outcome,
      duration: interaction.duration,
      interactionDate: interaction.interactionDate ? new Date(interaction.interactionDate) : new Date(),
      nextFollowUpDate: interaction.nextFollowUpDate ? new Date(interaction.nextFollowUpDate) : null,
    });
    this.showInteractionDialog = true;
  }

  closeInteractionDialog(): void {
    this.showInteractionDialog = false;
    this.isEditMode = false;
    this.editingInteractionId = null;
    this.interactionForm.reset({
      type: InteractionType.CALL,
      contactPerson: null,
      interactionDate: new Date(),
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

  getInteractionIcon(type: InteractionType): string {
    const option = this.interactionTypeOptions.find(opt => opt.value === type);
    return option?.icon || 'pi pi-comment';
  }

  getInteractionColor(type: InteractionType): string {
    switch (type) {
      case InteractionType.CALL:
        return '#3b82f6'; // blue
      case InteractionType.EMAIL:
        return '#8b5cf6'; // purple
      case InteractionType.WHATSAPP:
        return '#10b981'; // green
      case InteractionType.TELEGRAM:
        return '#06b6d4'; // cyan
      case InteractionType.LINKEDIN:
        return '#0077b5'; // linkedin blue
      case InteractionType.IN_PERSON:
        return '#f59e0b'; // amber
      default:
        return '#6b7280'; // gray
    }
  }

  formatDuration(minutes: number | undefined): string {
    if (!minutes) return 'N/A';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins} minutes`;
  }

  triggerAiAnalysis(): void {
    if (!this.customer) return;
    this.isAnalyzing = true;
    this.aiError = false;
    const payload = this.buildAiPayload();
    this.aiService.analyzeCustomer(payload).subscribe({
      next: (result) => {
        this.aiResult = result;
        this.aiService.setCachedAnalysis(this.customerId, result);
        this.isAnalyzing = false;
      },
      error: () => {
        this.aiError = true;
        this.isAnalyzing = false;
        this.messageService.add({ severity: 'error', summary: 'AI Error', detail: 'Analysis failed. Please try again.' });
      }
    });
  }

  private buildAiPayload(): CustomerAiPayload {
    const c = this.customer!;
    return {
      id: c._id || '',
      name: c.companyName,
      notes: c.notes || '',
      last_contact_date: c.lastContactedAt ? new Date(c.lastContactedAt).toISOString() : null,
      order_history: [],
      tags: [],
      reply_language: 'English',
    };
  }

  getAiStatusSeverity(status: string): string {
    const map: Record<string, string> = {
      'hot lead': 'danger',
      'warm lead': 'warning',
      'cold lead': 'info',
      'loyal customer': 'success',
      'new contact': 'secondary',
      'at risk': 'danger',
    };
    return map[status] || 'info';
  }

  getUrgencyColor(urgency: number): string {
    if (urgency >= 8) return 'bg-red-500';
    if (urgency >= 5) return 'bg-yellow-500';
    return 'bg-blue-500';
  }

  getUrgencyTextColor(urgency: number): string {
    if (urgency >= 8) return 'text-red-600';
    if (urgency >= 5) return 'text-yellow-600';
    return 'text-blue-600';
  }

  getSentimentIcon(sentiment: string): string {
    const map: Record<string, string> = {
      positive: 'pi pi-heart',
      neutral: 'pi pi-minus',
      hesitant: 'pi pi-question',
      negative: 'pi pi-times',
    };
    return map[sentiment] || 'pi pi-minus';
  }

  getActionBorderColor(actionType: string): string {
    const map: Record<string, string> = {
      call: '#f97316',
      nurture: '#3b82f6',
      close: '#22c55e',
      alert: '#ef4444',
    };
    return map[actionType] || '#6b7280';
  }

  getActionIcon(actionType: string): string {
    const map: Record<string, string> = {
      call: 'pi pi-phone',
      nurture: 'pi pi-send',
      close: 'pi pi-check-circle',
      alert: 'pi pi-exclamation-triangle',
    };
    return map[actionType] || 'pi pi-info-circle';
  }

  goBack(): void {
    this.location.back();
  }

  openCreateOrderDialog(): void {
    if (!this.customer) return;

    // Navigate to orders management page with customer data as query params
    this.router.navigate(['/orders'], {
      queryParams: {
        createOrder: 'true',
        companyName: this.customer.companyName,
        clientName: this.customer.contactPerson,
        customerId: this.customerId
      }
    });
  }

  startEditNotes(): void {
    this.editedNotes = this.customer?.notes || '';
    this.isEditingNotes = true;
  }

  saveNotes(): void {
    if (!this.customer) return;

    const updateDto = {
      notes: this.editedNotes,
    };

    this.customersService
      .update(this.customerId, updateDto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (customer) => {
          this.customer = customer;
          this.isEditingNotes = false;
          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Notes updated successfully',
          });
        },
        error: (error) => {
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: error.error?.message || 'Failed to update notes',
          });
        },
      });
  }

  cancelEditNotes(): void {
    this.isEditingNotes = false;
    this.editedNotes = '';
  }

  loadAssignableUsers(): void {
    this.usersService.getManagers().pipe(takeUntil(this.destroy$)).subscribe({
      next: (users) => {
        this.assignableUsers = users;
        this.syncSelectedAssignee();
      },
    });
  }

  // Keep selectedAssigneeId in sync with the customer's assignedTo only (no createdBy fallback)
  private syncSelectedAssignee(): void {
    if (!this.customer) return;
    const owner = this.customer.assignedTo ?? null;
    if (!owner) { this.selectedAssigneeId = null; return; }
    this.selectedAssigneeId = typeof owner === 'string' ? owner : (owner as any)?._id ?? null;
  }

  getAssigneeName(id: string | null): string {
    if (!id) return 'Չնշանակված';
    const user = this.assignableUsers.find(u => u._id === id);
    return user ? `${user.firstName} ${user.lastName}` : 'Չնշանակված';
  }

  getContactInitials(name: string | undefined): string {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    const first = parts[0]?.[0] ?? '';
    const last  = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + last).toUpperCase() || '?';
  }

  getContactAvatarColor(name: string | undefined): string {
    const palette = ['#6366f1', '#f59e0b', '#10b981', '#3b82f6', '#a855f7', '#ef4444', '#ec4899', '#14b8a6'];
    if (!name) return palette[0];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    return palette[hash % palette.length];
  }

  getOwnerInitials(customer: Customer): string {
    const owner = customer.assignedTo ?? null;
    if (!owner || typeof owner === 'string') return '—';
    const first = (owner as any).firstName?.[0] ?? '';
    const last = (owner as any).lastName?.[0] ?? '';
    return (first + last).toUpperCase() || '—';
  }

  reassignCustomer(): void {
    if (!this.customer?._id) return;
    const newOwnerId = this.selectedAssigneeId;
    const hasOpenDeals = this.customerDeals.some(d => d.stageKey !== 'won' && d.stageKey !== 'lost');

    if (hasOpenDeals && newOwnerId) {
      this.confirmationService.confirm({
        message: 'Փոխանցե՞լ բոլոր բաց գործարքները նոր պատասխանատուին',
        header: 'Բաց գործարքներ',
        icon: 'pi pi-info-circle',
        acceptLabel: 'Այո, փոխանցել',
        rejectLabel: 'Ոչ, միայն հաճախորդը',
        accept: () => this.doReassign(newOwnerId, true),
        reject:  () => this.doReassign(newOwnerId, false),
      });
    } else {
      this.doReassign(newOwnerId, false);
    }
  }

  private doReassign(newOwnerId: string | null, moveDeals: boolean): void {
    if (!this.customer?._id) return;
    this.isReassigning = true;
    this.customersService.reassign(this.customer._id, newOwnerId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updated) => {
          this.customer = updated;
          this.syncSelectedAssignee();
          if (moveDeals && newOwnerId && this.customer?._id) {
            this.dealsService.reassignOpenDealsForCustomer(this.customer._id, newOwnerId)
              .pipe(takeUntil(this.destroy$))
              .subscribe({
                next: (res) => {
                  this.isReassigning = false;
                  this.messageService.add({ severity: 'success', summary: 'Reassigned', detail: `Customer and ${res.updated} deals reassigned` });
                  this.loadDealsAndStages();
                },
                error: () => {
                  this.isReassigning = false;
                  this.messageService.add({ severity: 'warn', summary: 'Partial', detail: 'Customer reassigned but deals could not be moved' });
                },
              });
          } else {
            this.isReassigning = false;
            this.messageService.add({ severity: 'success', summary: 'Reassigned', detail: 'Customer assignment updated' });
          }
        },
        error: () => {
          this.isReassigning = false;
          this.syncSelectedAssignee();
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to reassign customer' });
        },
      });
  }

  openAssignmentLogModal(): void {
    this.showAssignmentLog = true;
    this.loadAssignmentLog();
  }

  loadAssignmentLog(): void {
    if (!this.customer?._id) return;
    this.isLoadingLog = true;
    this.assignmentLog = [];
    this.customersService.getAssignmentLog(this.customer._id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (log) => {
          this.assignmentLog = log;
          this.isLoadingLog = false;
        },
        error: () => { this.isLoadingLog = false; },
      });
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach((key) => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }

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
    });
    this.meetingNextStepForm = this.fb.group({
      dealId: [null, Validators.required],
      type: ['call', Validators.required],
      date: [null, Validators.required],
      note: [''],
    });
  }

  openSetupMeetingDialog(): void {
    if (!this.customer) return;
    const pending = this.customerMeetings.find(m => m.status === MeetingStatus.SCHEDULED);
    if (pending) {
      this.pendingMeeting = pending;
      this.showPendingMeetingWarning = true;
      return;
    }
    this.openNewMeetingForm();
  }

  openNewMeetingForm(): void {
    if (!this.customer) return;
    const firstContact = this.customer.contacts?.[0];
    this.meetingForm.reset();
    this.meetingForm.patchValue({
      title: `Meeting with ${this.customer.companyName}`,
      customerName: this.customer.companyName || '',
      dealId: null,
      contactPerson: firstContact?.contactPerson || this.customer.contactPerson || '',
      phone: firstContact?.phone || this.customer.phone || '',
      address: (this.customer as any).address || '',
      duration: 30,
    });
    // Load open deals for deal dropdown
    this.profileMeetingDealOptions = [];
    if (this.customerId) {
      this.isLoadingProfileMeetingDeals = true;
      this.dealsService.getAll({ customerId: this.customerId, isDeleted: false })
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (deals) => {
            this.isLoadingProfileMeetingDeals = false;
            this.profileMeetingDealOptions = deals
              .filter(d => d.stageKey !== 'won' && d.stageKey !== 'lost')
              .map(d => ({ label: d.title, value: d._id }));
            if (this.profileMeetingDealOptions.length === 1) {
              this.meetingForm.patchValue({ dealId: this.profileMeetingDealOptions[0].value });
            }
          },
          error: () => { this.isLoadingProfileMeetingDeals = false; },
        });
    }
    this.showPendingMeetingWarning = false;
    this.showMeetingDialog = true;
  }

  completePendingMeeting(): void {
    if (!this.pendingMeeting?._id) return;
    this.isCompletingMeeting = true;
    const meeting = this.pendingMeeting;
    this.meetingsService.updateStatus(meeting._id!, MeetingStatus.COMPLETED)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isCompletingMeeting = false;
          this.showPendingMeetingWarning = false;
          this.messageService.add({ severity: 'success', summary: 'Done', detail: 'Meeting marked as completed.' });
          this.loadCustomerData();
          this.openMeetingNextStepDialog(meeting);
        },
        error: () => {
          this.isCompletingMeeting = false;
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to complete meeting.' });
        },
      });
  }

  private openMeetingNextStepDialog(meeting: Meeting): void {
    this.meetingNextStepDealOptions = [];
    this.meetingNextStepForm.reset({ type: 'call', date: null, note: '', dealId: null });
    if (meeting.dealId) {
      this.meetingNextStepForm.patchValue({ dealId: meeting.dealId });
      this.meetingNextStepDealOptions = this.profileMeetingDealOptions.length
        ? this.profileMeetingDealOptions
        : [{ label: 'Current deal', value: meeting.dealId }];
      this.showMeetingNextStepDialog = true;
    } else {
      const open = this.customerDeals.filter(d => d.stageKey !== 'won' && d.stageKey !== 'lost');
      this.meetingNextStepDealOptions = open.map(d => ({ label: d.title, value: d._id }));
      if (open.length === 1) this.meetingNextStepForm.patchValue({ dealId: open[0]._id });
      if (open.length > 0) this.showMeetingNextStepDialog = true;
    }
  }

  saveMeetingNextStep(): void {
    if (!this.meetingNextStepForm || this.meetingNextStepForm.invalid) {
      this.meetingNextStepForm?.markAllAsTouched();
      return;
    }
    const v = this.meetingNextStepForm.value;
    this.isSavingMeetingNextStep = true;
    this.dealsService.update(v.dealId, {
      nextStepDate: v.date instanceof Date ? v.date.toISOString() : v.date,
      nextStepType: v.type,
      nextStepNote: v.note || undefined,
    }).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.isSavingMeetingNextStep = false;
        this.showMeetingNextStepDialog = false;
        this.messageService.add({ severity: 'success', summary: 'Saved', detail: 'Next step saved on deal.' });
      },
      error: () => {
        this.isSavingMeetingNextStep = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save next step.' });
      },
    });
  }

  skipMeetingNextStep(): void {
    this.showMeetingNextStepDialog = false;
  }

  openEditPendingMeeting(): void {
    if (!this.pendingMeeting) return;
    if (!this.editMeetingForm) {
      this.editMeetingForm = this.fb.group({
        title:         ['', Validators.required],
        meetingDate:   [null, Validators.required],
        contactPerson: [''],
        phone:         [''],
        address:       [''],
        duration:      [30],
        notes:         [''],
      });
    }
    this.editMeetingForm.patchValue({
      title:         this.pendingMeeting.title,
      meetingDate:   this.pendingMeeting.meetingDate ? new Date(this.pendingMeeting.meetingDate) : null,
      contactPerson: this.pendingMeeting.contactPerson || '',
      phone:         this.pendingMeeting.phone || '',
      address:       this.pendingMeeting.address || '',
      duration:      this.pendingMeeting.duration || 30,
      notes:         this.pendingMeeting.notes || '',
    });
    this.showPendingMeetingWarning = false;
    this.showEditMeetingDialog = true;
  }

  saveEditMeeting(): void {
    if (!this.editMeetingForm || this.editMeetingForm.invalid || !this.pendingMeeting?._id) {
      this.editMeetingForm?.markAllAsTouched();
      return;
    }
    this.isSavingEditMeeting = true;
    const v = this.editMeetingForm.value;
    const dto: Partial<CreateMeetingDto> = {
      title:         v.title,
      meetingDate:   v.meetingDate instanceof Date ? v.meetingDate.toISOString() : v.meetingDate,
      contactPerson: v.contactPerson || undefined,
      phone:         v.phone || undefined,
      address:       v.address || undefined,
      duration:      v.duration || undefined,
      notes:         v.notes || undefined,
    };
    this.meetingsService.update(this.pendingMeeting._id, dto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.isSavingEditMeeting = false;
          this.showEditMeetingDialog = false;
          this.messageService.add({ severity: 'success', summary: 'Updated', detail: 'Meeting updated successfully.' });
          this.loadCustomerData();
        },
        error: () => {
          this.isSavingEditMeeting = false;
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to update meeting.' });
        },
      });
  }

  saveMeeting(): void {
    if (this.meetingForm.invalid) { this.meetingForm.markAllAsTouched(); return; }
    this.isSavingMeeting = true;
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
      customerId: this.customerId,
      dealId: v.dealId || undefined,
    };
    this.meetingsService.create(dto).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.isSavingMeeting = false;
        this.showMeetingDialog = false;
        this.messageService.add({ severity: 'success', summary: 'Meeting Saved', detail: `Meeting "${dto.title}" scheduled.` });
        this.loadCustomerData();
      },
      error: () => {
        this.isSavingMeeting = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save meeting.' });
      },
    });
  }
}
