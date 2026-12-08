import { Component, OnInit, OnDestroy, ViewChild, ElementRef, HostListener } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AppDatePipe } from '../../shared/pipes/app-date.pipe';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators, AbstractControl } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { Subject, ReplaySubject, takeUntil, take } from 'rxjs';
import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { SelectModule } from 'primeng/select';
import { MultiSelectModule } from 'primeng/multiselect';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { AccordionModule } from 'primeng/accordion';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitch } from 'primeng/toggleswitch';
import { DatePicker } from 'primeng/datepicker';
import { AutoCompleteModule, AutoCompleteSelectEvent } from 'primeng/autocomplete';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Tooltip } from 'primeng/tooltip';
import { AuthService, User } from '../../services/auth.service';
import { ProductDetailsService } from '../../services/product-details.service';
import { UsersService, User as ListUser } from '../../services/users.service';
import { CustomersService } from '../../services/customers.service';
import { Customer, CustomerStatus, CreateCustomerDto } from '../../models/customer.model';
import { OrderStatus, UserRole, ProductDetails } from '../../models/dashboard.models';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge/priority-badge.component';
import { OrderPrintTemplateComponent } from '../../shared/components/order-print-template/order-print-template.component';
import { NotificationService } from '../../services/notification.service';
import { ClothTypesService, ClothType } from '../../services/cloth-types.service';
import { FabricTypesService, FabricType } from '../../services/fabric-types.service';
import { FabricColorsService, FabricColor } from '../../services/fabric-colors.service';
import { ConsumptionTemplatesService, ConsumptionTemplate } from '../../services/consumption-templates.service';
import { TranslateModule } from '@ngx-translate/core';

// ─── Interfaces ────────────────────────────────────────────────────────────────

export interface KanbanColumn {
  status: OrderStatus;
  label: string;
  icon: string;
  colorClass: string;
  orders: ProductDetails[];
}

export interface ActivityItem {
  type: 'comment' | 'status_change' | 'created' | 'file_upload' | 'payment_change' | 'changes' | 'print';
  date: Date | string;
  author: string;
  content: string;
  avatarColor?: string;
}

// ─── Constants ─────────────────────────────────────────────────────────────────


const DESIGN_METHODS = [
  'Ասեղնագործություն',
  'DTF',
  'Մաղային'
];

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

@Component({
  selector: 'app-orders-management',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    DragDropModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    SelectModule,
    MultiSelectModule,
    TagModule,
    DialogModule,
    ConfirmDialogModule,
    ToastModule,
    AccordionModule,
    TextareaModule,
    ToggleSwitch,
    DatePicker,
    PriorityBadgeComponent,
    OrderPrintTemplateComponent,
    AutoCompleteModule,
    Tooltip,
    TranslateModule,
    AppDatePipe,
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './orders-management.component.html',
  styleUrl: './orders-management.component.scss',
})
export class OrdersManagementComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private ordersLoaded$ = new ReplaySubject<void>(1);

  @ViewChild('commentTextarea') commentTextareaRef!: ElementRef;
  @ViewChild('activityFeed') activityFeedRef!: ElementRef;
  @ViewChild('printContainer') printContainerRef!: ElementRef;

  // ─── Data ──────────────────────────────────────────────────────────────────
  allOrders: ProductDetails[] = [];
  filteredOrders: ProductDetails[] = [];
  currentUser: User | null = null;
  selectedOrder: ProductDetails | null = null;

  // ─── UI state ──────────────────────────────────────────────────────────────
  isLoading = true;
  error = '';
  showOrderDetails = false;
  showStatusDialog = false;
  showAddOrderDialog = false;
  viewMode: 'kanban' | 'table' = 'kanban';
  isSaving = false;
  mobileModalTab: 'details' | 'activity' = 'details';

  // ─── Sprint month filter ───────────────────────────────────────────────────
  sprintMonth: Date = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  showMonthPicker = false;

  get sprintMonthLabel(): string {
    return this.sprintMonth.toLocaleString('default', { month: 'long', year: 'numeric' });
  }

  prevMonth(): void {
    this.sprintMonth = new Date(this.sprintMonth.getFullYear(), this.sprintMonth.getMonth() - 1, 1);
    this.applyFilters();
  }

  nextMonth(): void {
    this.sprintMonth = new Date(this.sprintMonth.getFullYear(), this.sprintMonth.getMonth() + 1, 1);
    this.applyFilters();
  }

  onMonthPickerSelect(date: Date): void {
    if (!date) return;
    this.sprintMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    this.showMonthPicker = false;
    this.applyFilters();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.showMonthPicker) return;
    const target = event.target as HTMLElement;
    if (!target.closest('.sprint-label-wrap')) {
      this.showMonthPicker = false;
    }
  }

  isInSprintMonth(order: ProductDetails): boolean {
    const sm = this.sprintMonth;
    const smYear = sm.getFullYear();
    const smMonth = sm.getMonth();

    const now = new Date();
    const isCurrentMonth = smYear === now.getFullYear() && smMonth === now.getMonth();

    const isClosedStatus = order.status === OrderStatus.DELIVERED ||
      order.status === OrderStatus.CANCELLED ||
      order.status === OrderStatus.RETURNED;

    // In current month: show all unclosed orders regardless of deadline (overdue carry-overs)
    if (isCurrentMonth && !isClosedStatus) return true;

    const deadline = order.deadline ? new Date(order.deadline) : null;

    // No deadline on a closed order — only show in current month
    if (!deadline) return isCurrentMonth;

    // All other cases: show only if deadline is in the selected month
    return deadline.getFullYear() === smYear && deadline.getMonth() === smMonth;
  }

  // ─── Add-order stepper ─────────────────────────────────────────────────────
  currentStep = 1;
  totalSteps = 4;
  addOrderForm!: FormGroup;

  // Size quantities (kept for backward compatibility, but products use nested structure)
  sizeQuantities: { [size: string]: number} = {};
  sizes = SIZES;

  // Size breakdown mode: 'uni' (default) or 'split' (men/women/uni)
  sizeBreakdownMode: 'uni' | 'split' = 'uni';

  // Size category toggle — per product: 'adult' | 'children'
  sizeCategory: ('adult' | 'children')[] = ['adult'];
  readonly ADULT_SIZE_KEYS = ['xs', 's', 'm', 'l', 'xl', 'xxl', 'xxxl', 'xxxxl'];
  readonly CHILD_SIZE_KEYS = ['s1_2', 's3_4', 's5_6', 's7_8', 's9_10', 's11_12', 's13_14', 's15_16'];
  readonly CHILD_SIZE_LABELS: Record<string, string> = {
    s1_2: '1-2', s3_4: '3-4', s5_6: '5-6', s7_8: '7-8',
    s9_10: '9-10', s11_12: '11-12', s13_14: '13-14', s15_16: '15-16',
  };

  // Custom/extra sizes per product: productIndex → array of {label, key}
  customSizeKeys: { label: string; key: string }[][] = [[]];

  // State for the "add custom size" inline form per product
  showAddCustomSize: boolean[] = [false];
  newCustomSizeLabel: string[] = [''];

  getSizeLabelForKey(key: string): string {
    return this.CHILD_SIZE_LABELS[key] ?? key.toUpperCase();
  }

  getCustomSizeKeys(productIndex: number): { label: string; key: string }[] {
    return this.customSizeKeys[productIndex] || [];
  }

  toggleAddCustomSize(productIndex: number): void {
    this.showAddCustomSize[productIndex] = !this.showAddCustomSize[productIndex];
    this.newCustomSizeLabel[productIndex] = '';
  }

  confirmAddCustomSize(productIndex: number): void {
    const label = (this.newCustomSizeLabel[productIndex] || '').trim().toUpperCase();
    if (!label) return;

    // Derive a safe form key: lowercase + replace spaces/special chars with _
    const key = 'custom_' + label.toLowerCase().replace(/[^a-z0-9]/g, '_');

    // Avoid duplicates
    if (!this.customSizeKeys[productIndex]) this.customSizeKeys[productIndex] = [];
    if (this.customSizeKeys[productIndex].some(s => s.key === key)) {
      this.showAddCustomSize[productIndex] = false;
      return;
    }

    this.customSizeKeys[productIndex].push({ label, key });

    // Add the new size group to the form
    const sizesGroup = this.getProductSizes(productIndex);
    sizesGroup.addControl(key, this.fb.group({ men: [0], women: [0], uni: [0] }));

    this.showAddCustomSize[productIndex] = false;
    this.newCustomSizeLabel[productIndex] = '';
  }


  removeCustomSize(productIndex: number, key: string): void {
    this.customSizeKeys[productIndex] = this.customSizeKeys[productIndex].filter(s => s.key !== key);
    const sizesGroup = this.getProductSizes(productIndex);
    if (sizesGroup.contains(key)) sizesGroup.removeControl(key);
  }

  calculateCustomSizeTotal(gender: 'men' | 'women' | 'uni', productIndex: number): number {
    const sizesGroup = this.getProductSizes(productIndex);
    let total = 0;
    (this.customSizeKeys[productIndex] || []).forEach(({ key }) => {
      const g = sizesGroup.get(key) as FormGroup;
      if (g) total += Number(g.get(gender)?.value || 0);
    });
    return total;
  }

  // ─── Status change ─────────────────────────────────────────────────────────
  orderToUpdate: ProductDetails | null = null;
  newStatus: OrderStatus = OrderStatus.PENDING;

  // ─── Search & filter ───────────────────────────────────────────────────────
  searchTerm = '';
  selectedStatusFilter = '';
  selectedUserIds: Set<string> = new Set();
  maxVisibleUsers = window.innerWidth <= 768 ? 2 : 5;

  @HostListener('window:resize')
  onWindowResize(): void {
    this.maxVisibleUsers = window.innerWidth <= 768 ? 2 : 5;
  }

  // ─── Jira Modal — Edit mode ─────────────────────────────────────────────────
  isEditMode = false;
  isEditSaving = false;

  // ─── Jira Modal — Inline status ────────────────────────────────────────────
  detailStatus: OrderStatus = OrderStatus.PENDING;

  // ─── Jira Modal — Activity feed ────────────────────────────────────────────
  orderActivity: ActivityItem[] = [];

  // ─── Jira Modal — Comments & @mention ─────────────────────────────────────
  commentText = '';
  isSubmittingComment = false;
  allUsers: ListUser[] = [];
  mentionSuggestions: ListUser[] = [];
  showMentionDropdown = false;
  mentionQuery = '';
  mentionStartPos = -1;
  mentionDropdownIndex = 0;

  // ─── Jira Modal — File uploads ─────────────────────────────────────────────
  pendingFiles: File[] = [];
  isUploadingFiles = false;

  // ─── Add Order Modal — File uploads ────────────────────────────────────────
  addOrderPendingFiles: File[] = [];

  // ─── Jira Modal — Payment inline edit ─────────────────────────────────────
  isEditingPayment = false;
  editPaymentStatus = 'not_paid';
  editPaidAmount: number | null = null;
  editExpectedRevenue: number | null = null;
  isSavingPayment = false;

  // ─── CRM customer search ──────────────────────────────────────────────────
  crmCustomers: Customer[] = [];
  crmCompanySuggestions: Customer[] = [];
  showCreateCustomerDialog = false;
  isCreatingCustomer = false;
  createCustomerForm!: FormGroup;
  createCustomerContacts!: FormArray;
  selectedCrmCustomer: Customer | null = null;
  crmContactOptions: { label: string; value: string }[] = [];
  // ID passed via query params (Customer profile → Create Order)
  private pendingCustomerId: string | null = null;

  // ─── Image preview modal ───────────────────────────────────────────────────
  showImagePreview = false;
  previewImageUrl = '';
  previewImageName = '';
  previewImagePath = ''; // Store full path for download

  // ─── Avatar palette ────────────────────────────────────────────────────────
  private avatarColors = ['#6366f1','#f59e0b','#10b981','#3b82f6','#a855f7','#ef4444','#ec4899','#14b8a6'];

  // ─── Constants ─────────────────────────────────────────────────────────────
  OrderStatus = OrderStatus;
  UserRole = UserRole;
  clothTypes: ClothType[] = [];
  fabricTypes: FabricType[] = [];
  allTemplates: ConsumptionTemplate[] = [];
  // per-product index: fabric types available for the selected cloth type
  fabricTypesForProduct: FabricType[][] = [];
  // per-product index: fabric colors available for the selected fabric type
  fabricColorsForProduct: FabricColor[][] = [];
  designMethods = DESIGN_METHODS;

  readonly EXPENSE_UNITS = [
    { label: 'pcs',  value: 'pcs'  },
    { label: 'm',    value: 'm'    },
    { label: 'kg',   value: 'kg'   },
    { label: 'roll', value: 'roll' },
    { label: 'box',  value: 'box'  },
  ];

  expenseNameSuggestions: string[] = [];

  filterExpenseNames(query: string): void {
    const q = (query || '').toLowerCase().trim();
    const all = this.collectKnownExpenseNames();
    this.expenseNameSuggestions = q
      ? all.filter(n => n.toLowerCase().includes(q))
      : all.slice(0, 10);
  }

  private collectKnownExpenseNames(): string[] {
    const set = new Set<string>();
    for (const order of this.allOrders) {
      for (const product of order.products ?? []) {
        for (const exp of (product as any).expenses ?? []) {
          if (exp.name?.trim()) set.add(exp.name.trim());
        }
      }
    }
    return Array.from(set).sort();
  }


  availableStatuses = [
    { value: '', label: 'All Statuses' },
    { value: OrderStatus.PENDING, label: 'To-Do' },
    { value: OrderStatus.CONFIRMED, label: 'Confirmed' },
    { value: OrderStatus.IN_PROGRESS, label: 'In Progress' },
    { value: OrderStatus.READY_FOR_DELIVERY, label: 'Ready for Delivery' },
    { value: OrderStatus.DELIVERED, label: 'Delivered' },
    { value: OrderStatus.CANCELLED, label: 'Cancelled' },
    { value: OrderStatus.RETURNED, label: 'Returned' },
  ];

  statusOptions = [
    { value: OrderStatus.PENDING, label: 'To-Do' },
    { value: OrderStatus.CONFIRMED, label: 'Confirmed' },
    { value: OrderStatus.IN_PROGRESS, label: 'In Progress' },
    { value: OrderStatus.READY_FOR_DELIVERY, label: 'Ready for Delivery' },
    { value: OrderStatus.DELIVERED, label: 'Delivered' },
    { value: OrderStatus.CANCELLED, label: 'Cancelled' },
    { value: OrderStatus.RETURNED, label: 'Returned' },
  ];

  priorityOptions = [
    { value: 'low', label: 'Low' },
    { value: 'normal', label: 'Normal' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' },
  ];

  kanbanColumns: KanbanColumn[] = [
    { status: OrderStatus.PENDING, label: 'To-Do', icon: 'pi pi-circle', colorClass: 'col-todo', orders: [] },
    { status: OrderStatus.CONFIRMED, label: 'Confirmed', icon: 'pi pi-check-circle', colorClass: 'col-confirmed', orders: [] },
    { status: OrderStatus.IN_PROGRESS, label: 'In Progress', icon: 'pi pi-spinner', colorClass: 'col-inprogress', orders: [] },
    { status: OrderStatus.READY_FOR_DELIVERY, label: 'Ready', icon: 'pi pi-box', colorClass: 'col-ready', orders: [] },
    { status: OrderStatus.DELIVERED, label: 'Delivered', icon: 'pi pi-check-square', colorClass: 'col-delivered', orders: [] },
    { status: OrderStatus.CANCELLED, label: 'Cancelled', icon: 'pi pi-times-circle', colorClass: 'col-cancelled', orders: [] },
  ];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private productDetailsService: ProductDetailsService,
    private usersService: UsersService,
    private customersService: CustomersService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private notificationService: NotificationService,
    private route: ActivatedRoute,
    private router: Router,
    private clothTypesService: ClothTypesService,
    private fabricTypesService: FabricTypesService,
    private fabricColorsService: FabricColorsService,
    private consumptionTemplatesService: ConsumptionTemplatesService,
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$.pipe(takeUntil(this.destroy$)).subscribe((user) => {
      this.currentUser = user;
    });
    this.loadClothAndFabricTypes();
    this.loadOrders();
    this.initForm();
    this.initCreateCustomerForm();
    this.loadUsers();
    this.loadCrmCustomers();
    this.setupRealtimeActivityListener();
    this.handleNavigationFromNotification();
    this.handleCreateOrderFromCustomer();
  }

  // Handle navigation from notification
  handleNavigationFromNotification(): void {
    this.route.queryParams.pipe(take(1)).subscribe(params => {
      const orderId = params['order'];
      if (!orderId) return;

      // Clear the query param immediately so reloads don't re-trigger this
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: {},
        replaceUrl: true,
      });

      // Wait for orders to load once, then open the target order
      this.ordersLoaded$.pipe(take(1)).subscribe(() => {
        this.openOrderById(orderId);
      });
    });
  }

  // Open order by ID (from notification)
  openOrderById(orderId: string): void {
    // Check if this order is already open
    if (this.selectedOrder) {
      const currentOrderId = (this.selectedOrder as any)._id || this.selectedOrder.id;
      if (currentOrderId === orderId) {
        return;
      }
    }

    const order = this.allOrders.find(o => {
      const id = (o as any)._id || o.id;
      return id === orderId;
    });

    if (order) {
      this.viewOrderDetails(order);
    } else {
      // Try to fetch the specific order if not in current list
      this.fetchAndOpenOrder(orderId);
    }
  }

  // Handle creating order from customer profile page
  handleCreateOrderFromCustomer(): void {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const createOrder = params['createOrder'];
      const companyName = params['companyName'];
      const clientName = params['clientName'];
      const customerId = params['customerId'];

      if (createOrder === 'true') {
        // Wait a bit for form to be initialized
        setTimeout(() => {
          this.openAddOrderDialog();

          // Auto-select the CRM customer by ID when available
          if (customerId) {
            const match = this.crmCustomers.find(c => c._id === customerId);
            if (match) {
              this.selectedCrmCustomer = match;
              this.pendingCustomerId = null;
              const contacts = match.contacts?.filter(c => c.contactPerson?.trim()) ?? [];
              if (contacts.length > 0) {
                this.crmContactOptions = contacts.map(c => ({
                  label: c.position ? `${c.contactPerson} (${c.position})` : c.contactPerson,
                  value: c.contactPerson,
                }));
              } else if (match.contactPerson?.trim()) {
                this.crmContactOptions = [{ label: match.contactPerson, value: match.contactPerson }];
              } else {
                this.crmContactOptions = [];
              }
              this.addOrderForm.patchValue({
                companyName: match.companyName,
                clientName: this.crmContactOptions[0]?.value ?? (clientName || ''),
              });
            } else {
              // CRM list may not be loaded yet — keep ID for submit
              this.pendingCustomerId = customerId;
              if (companyName || clientName) {
                this.addOrderForm.patchValue({
                  companyName: companyName || '',
                  clientName: clientName || '',
                });
              }
            }
          } else if (companyName || clientName) {
            this.addOrderForm.patchValue({
              companyName: companyName || '',
              clientName: clientName || '',
            });
          }

          // Clear the query params to avoid reopening on refresh
          this.router.navigate([], {
            relativeTo: this.route,
            queryParams: {},
            replaceUrl: true
          });
        }, 300);
      }
    });
  }

  // Fetch and open a specific order by ID
  fetchAndOpenOrder(orderId: string): void {
    this.productDetailsService.getProductDetailsById(orderId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (response.data) {
            this.viewOrderDetails(response.data);
          }
        },
        error: (error) => {
          console.error('❌ Failed to fetch order:', error);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Could not find the order from notification.'
          });
        }
      });
  }

  // Setup real-time activity listener
  setupRealtimeActivityListener(): void {
    this.notificationService.onOrderActivity()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          // Only update if we're viewing this order
          if (this.selectedOrder && ((this.selectedOrder as any)._id || this.selectedOrder.id) === data.orderId) {
            // Add the activity to the bottom of the feed (new messages appear at bottom)
            this.orderActivity.push({
              type: data.activity.type,
              date: data.activity.date,
              author: data.activity.author,
              content: data.activity.content,
              avatarColor: this.getAvatarColor(data.activity.author),
            });

            // Auto-scroll to bottom to show new message
            setTimeout(() => this.scrollActivityToBottom(), 100);
          }
        },
        error: (err) => console.error('Error in activity listener:', err)
      });
  }

  // Scroll activity feed to bottom
  scrollActivityToBottom(): void {
    try {
      if (this.activityFeedRef && this.activityFeedRef.nativeElement) {
        const element = this.activityFeedRef.nativeElement;
        element.scrollTop = element.scrollHeight;
      }
    } catch (err) {
      console.error('Error scrolling to bottom:', err);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ─── Users for @mention ────────────────────────────────────────────────────

  loadUsers(): void {
    this.usersService.getManagers().pipe(takeUntil(this.destroy$)).subscribe({
      next: (users) => {
        this.allUsers = users;
      },
      error: () => {} // fail silently
    });
  }

  // ─── Form init ─────────────────────────────────────────────────────────────

  paymentStatusOptions = [
    { label: 'Not Paid', value: 'not_paid' },
    { label: 'Deposit', value: 'deposit' },
    { label: 'Partial', value: 'partial' },
    { label: 'Paid', value: 'paid' },
  ];

  initForm(): void {
    this.addOrderForm = this.fb.group({
      orderNumber:         ['', Validators.required],
      companyName:         ['', Validators.required],
      clientName:          ['', Validators.required],
      salesPerson:         ['', Validators.required],
      priority:            ['normal', Validators.required],
      status:              [OrderStatus.PENDING, Validators.required],
      startDate:           [null],
      deadline:            [null, Validators.required],
      specialInstructions: [''],
      packagingRequirements: [''],
      shippingAddress:     [''],
      paymentStatus:       ['not_paid'],
      paidAmount:          [null],
      expectedRevenue:     [null],
      products:            this.fb.array([this.createProductGroup()])
    });
  }

  // Create a product group with all necessary fields
  createExpenseRow(): FormGroup {
    return this.fb.group({
      name:         [''],
      quantity:     [null],
      unit:         [''],
      pricePerUnit: [null],
    });
  }

  getExpenses(productIndex: number): FormArray {
    return this.products.at(productIndex).get('expenses') as FormArray;
  }

  addExpense(productIndex: number): void {
    this.getExpenses(productIndex).push(this.createExpenseRow());
  }

  removeExpense(productIndex: number, expenseIndex: number): void {
    this.getExpenses(productIndex).removeAt(expenseIndex);
  }

  calcExpenseTotal(row: AbstractControl): number {
    const qty = +(row.get('quantity')?.value) || 0;
    const price = +(row.get('pricePerUnit')?.value) || 0;
    return qty * price;
  }

  calcProductExpensesTotal(productIndex: number): number {
    return this.getExpenses(productIndex).controls.reduce((sum, row) => sum + this.calcExpenseTotal(row), 0);
  }

  createProductGroup(): FormGroup {
    return this.fb.group({
      clothType:           ['', Validators.required],
      textileType:         ['', Validators.required],
      designMethod:        [''],
      colors:              [''],
      customColorDetails:  [''],
      logoPosition:        ['Ձախ կրծքին'],
      logoSize:            [''],
      comments:            [''],
      costPricePerUnit:             [null],
      sellingPricePerUnit:          [null],
      adultSellingPricePerUnit:     [null],
      childrenSellingPricePerUnit:  [null],
      expenses:            this.fb.array([this.createExpenseRow()]),
      sizes:               this.fb.group({
        xs:     this.fb.group({ men: [0], women: [0], uni: [0] }),
        s:      this.fb.group({ men: [0], women: [0], uni: [0] }),
        m:      this.fb.group({ men: [0], women: [0], uni: [0] }),
        l:      this.fb.group({ men: [0], women: [0], uni: [0] }),
        xl:     this.fb.group({ men: [0], women: [0], uni: [0] }),
        xxl:    this.fb.group({ men: [0], women: [0], uni: [0] }),
        xxxl:   this.fb.group({ men: [0], women: [0], uni: [0] }),
        xxxxl:  this.fb.group({ men: [0], women: [0], uni: [0] }),
        s1_2:   this.fb.group({ men: [0], women: [0], uni: [0] }),
        s3_4:   this.fb.group({ men: [0], women: [0], uni: [0] }),
        s5_6:   this.fb.group({ men: [0], women: [0], uni: [0] }),
        s7_8:   this.fb.group({ men: [0], women: [0], uni: [0] }),
        s9_10:  this.fb.group({ men: [0], women: [0], uni: [0] }),
        s11_12: this.fb.group({ men: [0], women: [0], uni: [0] }),
        s13_14: this.fb.group({ men: [0], women: [0], uni: [0] }),
        s15_16: this.fb.group({ men: [0], women: [0], uni: [0] }),
      })
    });
  }

  // Get products FormArray
  get products(): FormArray {
    return this.addOrderForm.get('products') as FormArray;
  }

  // Add a new product to the array
  addProduct(): void {
    this.products.push(this.createProductGroup());
    this.customSizeKeys.push([]);
    this.showAddCustomSize.push(false);
    this.newCustomSizeLabel.push('');
    this.fabricTypesForProduct.push([...this.fabricTypes]);
    this.fabricColorsForProduct.push([]);
    this.sizeCategory.push('adult');
  }

  // Remove a product from the array
  removeProduct(index: number): void {
    if (this.products.length > 1) {
      this.products.removeAt(index);
      this.customSizeKeys.splice(index, 1);
      this.showAddCustomSize.splice(index, 1);
      this.newCustomSizeLabel.splice(index, 1);
      this.fabricTypesForProduct.splice(index, 1);
      this.fabricColorsForProduct.splice(index, 1);
      this.sizeCategory.splice(index, 1);
    }
  }

  // Get sizes for a specific product
  getProductSizes(productIndex: number): FormGroup {
    return this.products.at(productIndex).get('sizes') as FormGroup;
  }

  // All size keys — adult + children combined
  readonly ALL_SIZE_KEYS = [...this.ADULT_SIZE_KEYS, ...this.CHILD_SIZE_KEYS];

  // Calculate total for a specific gender across ALL sizes (adult + children) for a product
  calculateProductTotal(gender: 'men' | 'women' | 'uni', productIndex: number): number {
    const product = this.products.at(productIndex);
    const sizes = product.get('sizes') as FormGroup;
    if (!sizes) return 0;

    let total = 0;
    this.ALL_SIZE_KEYS.forEach(sizeKey => {
      const sizeGroup = sizes.get(sizeKey) as FormGroup;
      if (sizeGroup) {
        total += Number(sizeGroup.get(gender)?.value || 0);
      }
    });
    return total;
  }

  // Calculate adult-only quantity for a product (for revenue split)
  calculateAdultTotal(productIndex: number): number {
    const product = this.products.at(productIndex);
    const sizes = product.get('sizes') as FormGroup;
    if (!sizes) return 0;
    let total = 0;
    this.ADULT_SIZE_KEYS.forEach(key => {
      const g = sizes.get(key) as FormGroup;
      if (g) total += Number(g.get('men')?.value || 0) + Number(g.get('women')?.value || 0) + Number(g.get('uni')?.value || 0);
    });
    return total;
  }

  // Calculate children-only quantity for a product (for revenue split)
  calculateChildrenTotal(productIndex: number): number {
    const product = this.products.at(productIndex);
    const sizes = product.get('sizes') as FormGroup;
    if (!sizes) return 0;
    let total = 0;
    this.CHILD_SIZE_KEYS.forEach(key => {
      const g = sizes.get(key) as FormGroup;
      if (g) total += Number(g.get('men')?.value || 0) + Number(g.get('women')?.value || 0) + Number(g.get('uni')?.value || 0);
    });
    // Also count custom sizes as children if child mode was active — custom sizes go under general count
    total += this.calculateCustomSizeTotal('men', productIndex) +
             this.calculateCustomSizeTotal('women', productIndex) +
             this.calculateCustomSizeTotal('uni', productIndex);
    return total;
  }

  // Calculate total quantity for a specific product (all sizes + custom sizes)
  calculateSingleProductTotal(productIndex: number): number {
    return this.calculateProductTotal('men', productIndex) +
           this.calculateProductTotal('women', productIndex) +
           this.calculateProductTotal('uni', productIndex) +
           this.calculateCustomSizeTotal('men', productIndex) +
           this.calculateCustomSizeTotal('women', productIndex) +
           this.calculateCustomSizeTotal('uni', productIndex);
  }

  // Calculate grand total across all products
  calculateGrandTotal(): number {
    let total = 0;
    for (let i = 0; i < this.products.length; i++) {
      total += this.calculateSingleProductTotal(i);
    }
    return total;
  }

  // ─── Product Display Helpers ──────────────────────────────────────────────

  /**
   * Get total quantity for a product (sum of all sizes across all genders)
   */
  getProductTotalQuantity(product: any): number {
    if (!product || !product.sizes) return 0;
    let total = 0;
    Object.values(product.sizes).forEach((sizeObj: any) => {
      if (sizeObj && typeof sizeObj === 'object') {
        total += (sizeObj.men || 0) + (sizeObj.women || 0) + (sizeObj.uni || 0);
      }
    });
    return total;
  }

  // Adult-only quantity from a saved product object (for view modal revenue breakdown)
  getProductAdultQuantity(product: any): number {
    if (!product || !product.sizes) return 0;
    let total = 0;
    this.ADULT_SIZE_KEYS.forEach(key => {
      const s = product.sizes[key];
      if (s) total += (s.men || 0) + (s.women || 0) + (s.uni || 0);
    });
    return total;
  }

  // Children-only quantity from a saved product object (for view modal revenue breakdown)
  getProductChildrenQuantity(product: any): number {
    if (!product || !product.sizes) return 0;
    let total = 0;
    // All keys that are NOT in the adult list count as children
    Object.keys(product.sizes).forEach(key => {
      if (!this.ADULT_SIZE_KEYS.includes(key)) {
        const s = product.sizes[key];
        if (s) total += (s.men || 0) + (s.women || 0) + (s.uni || 0);
      }
    });
    return total;
  }

  // ─── Order-level aggregate helpers (single source of truth for display) ───

  // Total quantity across every product on an order. Always sums the products
  // array; falls back to the stored quantity only for legacy orders that have
  // no products array at all.
  getOrderTotalQuantity(order: any): number {
    if (!order) return 0;
    const products = order.products;
    if (Array.isArray(products) && products.length > 0) {
      return products.reduce(
        (sum: number, p: any) => sum + this.getProductTotalQuantity(p),
        0
      );
    }
    return Number(order.quantity) || 0;
  }

  // Expected revenue computed from each product's adult/children prices ×
  // matching quantities. Falls back to legacy sellingPricePerUnit × total qty
  // when adult/children prices aren't set on a product.
  getOrderTotalRevenue(order: any): number {
    if (!order) return 0;
    const products = order.products;
    if (!Array.isArray(products) || products.length === 0) {
      return Number(order.expectedRevenue) || 0;
    }
    let total = 0;
    products.forEach((p: any) => {
      const adultQty    = this.getProductAdultQuantity(p);
      const childrenQty = this.getProductChildrenQuantity(p);
      const adultPrice    = Number(p.adultSellingPricePerUnit) || 0;
      const childrenPrice = Number(p.childrenSellingPricePerUnit) || 0;
      const legacyPrice   = Number(p.sellingPricePerUnit) || 0;

      if (adultPrice > 0 || childrenPrice > 0) {
        total += adultQty * adultPrice + childrenQty * childrenPrice;
      } else if (legacyPrice > 0) {
        total += (adultQty + childrenQty) * legacyPrice;
      }
    });
    return total;
  }

  /**
   * Get total for a specific size across all genders
   */
  getSizeTotal(sizeObj: any): number {
    if (!sizeObj) return 0;
    return (sizeObj.men || 0) + (sizeObj.women || 0) + (sizeObj.uni || 0);
  }

  /**
   * Get size value safely
   */
  getSizeValue(sizeObj: any, gender: 'men' | 'women' | 'uni'): number | undefined {
    return sizeObj?.[gender];
  }

  /**
   * Returns all size entries (adult + child) from a sizes object for the view modal,
   * preserving a consistent display order.
   */
  getAllSizeEntries(sizes: any): { label: string; value: any }[] {
    const ALL_SIZES: { key: string; label: string }[] = [
      { key: 'xs', label: 'XS' }, { key: 's', label: 'S' }, { key: 'm', label: 'M' },
      { key: 'l', label: 'L' }, { key: 'xl', label: 'XL' }, { key: 'xxl', label: 'XXL' },
      { key: 'xxxl', label: 'XXXL' }, { key: 'xxxxl', label: 'XXXXL' },
      { key: 's1_2', label: '1-2' }, { key: 's3_4', label: '3-4' }, { key: 's5_6', label: '5-6' },
      { key: 's7_8', label: '7-8' }, { key: 's9_10', label: '9-10' }, { key: 's11_12', label: '11-12' },
      { key: 's13_14', label: '13-14' }, { key: 's15_16', label: '15-16' },
    ];
    const knownKeys = new Set(ALL_SIZES.map(s => s.key));
    const entries = ALL_SIZES.map(({ key, label }) => ({ label, value: sizes[key] }));
    // Append any custom keys (e.g. custom_5xl) not in the standard list
    Object.keys(sizes || {}).forEach(key => {
      if (!knownKeys.has(key)) {
        const label = key.startsWith('custom_')
          ? key.replace('custom_', '').replace(/_/g, ' ').toUpperCase()
          : key.toUpperCase();
        entries.push({ label, value: sizes[key] });
      }
    });
    return entries;
  }

  // ─── Keyboard Navigation ──────────────────────────────────────────────────

  /**
   * Handle Enter key press to move to next size input
   * @param event - Keyboard event
   * @param currentSize - Current size (xs, s, m, l, xl, xxl, xxxl, xxxxl)
   * @param currentGender - Current gender field (men, women, uni)
   * @param productIndex - Index of the current product
   */
  onSizeInputKeydown(event: KeyboardEvent, currentSize: string, currentGender: string, productIndex: number): void {
    if (event.key !== 'Enter') return;

    event.preventDefault();

    const sizes = this.sizeCategory[productIndex] === 'children' ? this.CHILD_SIZE_KEYS : this.ADULT_SIZE_KEYS;
    const genders = this.sizeBreakdownMode === 'uni' ? ['uni'] : ['men', 'women', 'uni'];

    const currentSizeIndex = sizes.indexOf(currentSize);
    const currentGenderIndex = genders.indexOf(currentGender);

    let nextSize = currentSize;
    let nextGender = currentGender;

    // Move to next gender in the same size row
    if (currentGenderIndex < genders.length - 1) {
      nextGender = genders[currentGenderIndex + 1];
    }
    // Move to first gender of next size row
    else if (currentSizeIndex < sizes.length - 1) {
      nextSize = sizes[currentSizeIndex + 1];
      nextGender = genders[0];
    }
    // We're at the last input, focus on next product or step
    else {
      // Try to focus on the next product's first size input
      if (productIndex < this.products.length - 1) {
        // Focus on first size of next product
        setTimeout(() => {
          const nextInput = document.querySelector(
            `[data-product="${productIndex + 1}"][data-size="${sizes[0]}"][data-gender="${genders[0]}"]`
          ) as HTMLInputElement;
          if (nextInput) nextInput.focus();
        }, 50);
      }
      return;
    }

    // Focus on the next input
    setTimeout(() => {
      const nextInput = document.querySelector(
        `[data-product="${productIndex}"][data-size="${nextSize}"][data-gender="${nextGender}"]`
      ) as HTMLInputElement;
      if (nextInput) {
        nextInput.focus();
        nextInput.select(); // Select the content for easy overwriting
      }
    }, 50);
  }

  // ─── Financial Calculations ───────────────────────────────────────────────

  // True if a product has any price declared (adult or children)
  hasSellingPrice(productIndex: number): boolean {
    const p = this.products.at(productIndex);
    const adult    = p.get('adultSellingPricePerUnit')?.value;
    const children = p.get('childrenSellingPricePerUnit')?.value;
    return (adult != null && adult > 0) || (children != null && children > 0);
  }

  // Adult revenue for one product
  calculateAdultRevenue(productIndex: number): number {
    const p = this.products.at(productIndex);
    const price = Number(p.get('adultSellingPricePerUnit')?.value || 0);
    return price * this.calculateAdultTotal(productIndex);
  }

  // Children revenue for one product
  calculateChildrenRevenue(productIndex: number): number {
    const p = this.products.at(productIndex);
    const price = Number(p.get('childrenSellingPricePerUnit')?.value || 0);
    return price * this.calculateChildrenTotal(productIndex);
  }

  // Total revenue for one product (adult + children)
  calculateProductRevenue(productIndex: number): number {
    return this.calculateAdultRevenue(productIndex) + this.calculateChildrenRevenue(productIndex);
  }

  // Sum of all products' revenue
  get calculatedExpectedRevenue(): number {
    let total = 0;
    for (let i = 0; i < this.products.length; i++) {
      total += this.calculateProductRevenue(i);
    }
    return total;
  }

  // Grand adult revenue across all products
  get calculatedAdultRevenue(): number {
    let total = 0;
    for (let i = 0; i < this.products.length; i++) total += this.calculateAdultRevenue(i);
    return total;
  }

  // Grand children revenue across all products
  get calculatedChildrenRevenue(): number {
    let total = 0;
    for (let i = 0; i < this.products.length; i++) total += this.calculateChildrenRevenue(i);
    return total;
  }

  // ─── Add Order dialog ──────────────────────────────────────────────────────

  openAddOrderDialog(): void {
    this.currentStep = 1;

    const salesPersonName = this.currentUser
      ? `${this.currentUser.firstName} ${this.currentUser.lastName}`.trim()
      : '';

    // Clear products array and add one product
    while (this.products.length > 0) {
      this.products.removeAt(0);
    }
    this.products.push(this.createProductGroup());

    this.addOrderForm.reset({ priority: 'normal', status: OrderStatus.PENDING });
    this.addOrderForm.patchValue({
      orderNumber: this.generateOrderNumber(),
      salesPerson: salesPersonName,
    });

    this.customSizeKeys = [[]];
    this.showAddCustomSize = [false];
    this.newCustomSizeLabel = [''];
    this.fabricTypesForProduct = [[...this.fabricTypes]];
    this.fabricColorsForProduct = [[]];
    this.sizeCategory = ['adult'];

    this.showAddOrderDialog = true;
  }

  closeAddOrderDialog(): void {
    this.showAddOrderDialog = false;
    this.addOrderForm.reset();
    // Clear products array
    while (this.products.length > 0) {
      this.products.removeAt(0);
    }
    this.addOrderPendingFiles = [];
    this.customSizeKeys = [[]];
    this.showAddCustomSize = [false];
    this.newCustomSizeLabel = [''];
    this.fabricTypesForProduct = [[...this.fabricTypes]];
    this.fabricColorsForProduct = [[]];
    this.sizeCategory = ['adult'];
    this.selectedCrmCustomer = null;
    this.crmContactOptions = [];
    this.pendingCustomerId = null;
  }

  // ─── CRM customer search ──────────────────────────────────────────────────

  loadCrmCustomers(): void {
    this.customersService.getAll().pipe(takeUntil(this.destroy$)).subscribe({
      next: (customers) => { this.crmCustomers = customers; },
      error: () => {}
    });
  }

  filterCrmCompanies(event: { query: string }): void {
    const q = (event.query || '').toLowerCase();
    this.crmCompanySuggestions = this.crmCustomers.filter(c =>
      c.companyName.toLowerCase().includes(q)
    );
  }

  onCrmCompanySelected(event: AutoCompleteSelectEvent): void {
    const customer = event.value as Customer;
    this.selectedCrmCustomer = customer;

    // Build contact options from the contacts array; fall back to legacy contactPerson
    const contacts = customer.contacts?.filter(c => c.contactPerson?.trim()) ?? [];
    if (contacts.length > 0) {
      this.crmContactOptions = contacts.map(c => ({
        label: c.position ? `${c.contactPerson} (${c.position})` : c.contactPerson,
        value: c.contactPerson,
      }));
    } else if (customer.contactPerson?.trim()) {
      this.crmContactOptions = [{ label: customer.contactPerson, value: customer.contactPerson }];
    } else {
      this.crmContactOptions = [];
    }

    const autoFillName = this.crmContactOptions[0]?.value ?? '';
    this.addOrderForm.patchValue({
      companyName: customer.companyName,
      clientName: autoFillName,
    });
  }

  onCrmCompanyCleared(): void {
    this.selectedCrmCustomer = null;
    this.crmContactOptions = [];
    this.addOrderForm.patchValue({ companyName: '', clientName: '' });
  }

  onCrmCompanyInput(): void {
    // User typed freely — no longer a confirmed CRM match
    if (this.selectedCrmCustomer) {
      this.selectedCrmCustomer = null;
      this.crmContactOptions = [];
      this.addOrderForm.patchValue({ clientName: '' });
    }
  }

  get crmSearchHasNoMatch(): boolean {
    const raw = this.addOrderForm.get('companyName')?.value;
    // raw can be a Customer object (just selected) or a string (typing)
    const typed = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    if (!typed) return false;
    return !this.crmCustomers.some(c => c.companyName.toLowerCase().includes(typed));
  }

  // ─── Create customer inline ───────────────────────────────────────────────

  initCreateCustomerForm(): void {
    this.createCustomerForm = this.fb.group({
      companyName: ['', [Validators.required, Validators.minLength(2)]],
      industry: ['', Validators.required],
      contacts: this.fb.array([this.createCustomerContactGroup()]),
      status: [CustomerStatus.LEAD, Validators.required],
      address: [''],
      website: [''],
      notes: [''],
      nextFollowUpAt: [null],
    });
    this.createCustomerContacts = this.createCustomerForm.get('contacts') as FormArray;
  }

  private createCustomerContactGroup(): FormGroup {
    return this.fb.group({
      contactPerson: [''],
      position: [''],
      phone: [''],
      email: ['', Validators.email],
      linkedinPage: [''],
    });
  }

  get newCustomerContacts(): FormArray {
    return this.createCustomerForm.get('contacts') as FormArray;
  }

  addNewCustomerContact(): void {
    this.newCustomerContacts.push(this.createCustomerContactGroup());
  }

  removeNewCustomerContact(i: number): void {
    if (this.newCustomerContacts.length > 1) this.newCustomerContacts.removeAt(i);
  }

  openCreateCustomerDialog(): void {
    const typed = (this.addOrderForm.get('companyName')?.value || '').trim();
    this.initCreateCustomerForm();
    this.createCustomerForm.patchValue({ companyName: typed });
    this.showCreateCustomerDialog = true;
  }

  submitCreateCustomer(): void {
    if (this.createCustomerForm.invalid) {
      this.createCustomerForm.markAllAsTouched();
      return;
    }
    this.isCreatingCustomer = true;
    const v = this.createCustomerForm.value;
    const validContacts = (v.contacts || []).filter((c: any) => c.contactPerson?.trim());
    if (validContacts.length === 0) {
      this.messageService.add({ severity: 'error', summary: 'Validation', detail: 'At least one contact person is required' });
      this.isCreatingCustomer = false;
      return;
    }
    const primary = validContacts[0];
    const dto: CreateCustomerDto = {
      companyName: v.companyName,
      industry: v.industry,
      contactPerson: primary.contactPerson,
      phone: primary.phone || undefined,
      email: primary.email || undefined,
      contacts: validContacts,
      status: v.status,
      address: v.address || undefined,
      website: v.website || undefined,
      notes: v.notes || undefined,
      nextFollowUpAt: v.nextFollowUpAt ? new Date(v.nextFollowUpAt).toISOString() : undefined,
    };
    this.customersService.create(dto).pipe(takeUntil(this.destroy$)).subscribe({
      next: (created) => {
        this.isCreatingCustomer = false;
        this.showCreateCustomerDialog = false;
        this.crmCustomers = [...this.crmCustomers, created];
        this.selectedCrmCustomer = created;
        const createdContacts = validContacts.filter((c: any) => c.contactPerson?.trim());
        this.crmContactOptions = createdContacts.map((c: any) => ({
          label: c.position ? `${c.contactPerson} (${c.position})` : c.contactPerson,
          value: c.contactPerson,
        }));
        this.addOrderForm.patchValue({
          companyName: created.companyName,
          clientName: primary.contactPerson,
        });
        this.messageService.add({ severity: 'success', summary: 'Customer Created', detail: `${created.companyName} added to CRM` });
      },
      error: (err) => {
        this.isCreatingCustomer = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err.error?.message || 'Failed to create customer' });
      }
    });
  }

  generateOrderNumber(): string {
    const date = new Date();
    const d = `${date.getFullYear()}${String(date.getMonth()+1).padStart(2,'0')}${String(date.getDate()).padStart(2,'0')}`;
    return `ORD-${d}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  // ─── Stepper ───────────────────────────────────────────────────────────────

  nextStep(): void {
    if (this.isCurrentStepValid() && this.currentStep < this.totalSteps) {
      this.currentStep++;
      // Sync expected revenue when entering step 4.
      //  • Create mode: fill it only if empty.
      //  • Edit mode: always refresh from the current quantities × prices so the
      //    user sees the recomputed total after they change items.
      if (this.currentStep === 4 && this.calculatedExpectedRevenue > 0) {
        const current = this.addOrderForm.get('expectedRevenue')?.value;
        const shouldSync = this.isEditMode
          ? Number(current) !== this.calculatedExpectedRevenue
          : (!current || current === 0);
        if (shouldSync) {
          this.addOrderForm.patchValue({ expectedRevenue: this.calculatedExpectedRevenue });
        }
      }
    } else if (!this.isCurrentStepValid()) {
      this.markCurrentStepTouched();
      this.messageService.add({ severity: 'warn', summary: 'Validation', detail: 'Please fill all required fields.' });
    }
  }

  prevStep(): void { if (this.currentStep > 1) this.currentStep--; }

  goToStep(step: number): void { if (step < this.currentStep) this.currentStep = step; }

  isCurrentStepValid(): boolean {
    switch (this.currentStep) {
      case 1: return this.step1Fields.every(f => this.addOrderForm.get(f)?.valid) && (this.isEditMode || !!this.selectedCrmCustomer);
      case 2: {
        // Check if all products have required fields filled
        const productsArray = this.addOrderForm.get('products') as FormArray;
        if (!productsArray || productsArray.length === 0) return false;

        return productsArray.controls.every(productGroup => {
          const product = productGroup as FormGroup;
          return product.get('clothType')?.valid &&
                 product.get('textileType')?.valid;
        });
      }
      case 3: return true; // File upload is optional
      case 4: return this.step4Fields.every(f => this.addOrderForm.get(f)?.valid);
      default: return true;
    }
  }

  private markCurrentStepTouched(): void {
    switch (this.currentStep) {
      case 1:
        this.step1Fields.forEach(f => this.addOrderForm.get(f)?.markAsTouched());
        break;
      case 2:
        // Mark all product fields as touched
        const productsArray = this.addOrderForm.get('products') as FormArray;
        productsArray.controls.forEach((productGroup, index) => {
          const product = productGroup as FormGroup;
          product.get('clothType')?.markAsTouched();
          product.get('textileType')?.markAsTouched();
        });
        break;
      case 3:
        // No required fields in step 3
        break;
      case 4:
        this.step4Fields.forEach(f => this.addOrderForm.get(f)?.markAsTouched());
        break;
    }
  }

  private step1Fields = ['orderNumber','companyName','clientName','salesPerson','priority','status'];
  private step4Fields = ['deadline'];

  isStepDone(step: number): boolean { return step < this.currentStep; }

  isFieldInvalid(field: string): boolean {
    const ctrl = this.addOrderForm.get(field);
    return !!(ctrl?.invalid && ctrl?.touched);
  }

  // Check if a product field is invalid
  isProductFieldInvalid(productIndex: number, fieldName: string): boolean {
    const product = this.products.at(productIndex);
    const field = product.get(fieldName);
    return !!(field?.invalid && field?.touched);
  }

  // Get error message for a product field
  getProductFieldError(productIndex: number, fieldName: string): string | null {
    const product = this.products.at(productIndex);
    const field = product.get(fieldName);

    if (!field || !field.errors || !field.touched) return null;

    if (field.errors['required']) {
      return `${this.getFieldLabel(fieldName)} is required`;
    }
    return null;
  }

  // Get user-friendly field label
  private getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      clothType: 'Հագուստի տեսակ',
      textileType: 'Գործվածքի տեսակ',
      designMethod: 'Design Method',
      colors: 'Colors',
      logoPosition: 'Logo Position',
      logoSize: 'Logo Size',
      customColorDetails: 'Custom Color Details',
      comments: 'Comments'
    };
    return labels[fieldName] || fieldName;
  }

  get totalQuantity(): number {
    return Object.values(this.sizeQuantities).reduce((sum, v) => sum + (v || 0), 0);
  }

  // ─── Add Order File Upload ────────────────────────────────────────────────

  onAddOrderFileSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.addOrderPendingFiles = [...this.addOrderPendingFiles, ...Array.from(input.files)];
      input.value = '';
    }
  }

  removeAddOrderFile(index: number): void {
    this.addOrderPendingFiles.splice(index, 1);
  }

  // ─── Submit order ──────────────────────────────────────────────────────────

  submitOrder(): void {
    if (!this.addOrderForm.get('deadline')?.valid) {
      this.addOrderForm.get('deadline')?.markAsTouched();
      this.messageService.add({ severity: 'warn', summary: 'Validation', detail: 'Deadline is required.' });
      return;
    }

    this.isSaving = true;

    // If there are files, upload them first
    if (this.addOrderPendingFiles.length > 0) {
      this.productDetailsService.uploadFiles(this.addOrderPendingFiles).subscribe({
        next: (response) => {
          if (response?.success && response.data?.uploadedFiles) {
            const uploadedFileUrls = response.data.uploadedFiles.map((file: any) => file.url || file.path);
            this.createOrderWithFiles(uploadedFileUrls);
          } else {
            this.isSaving = false;
            this.messageService.add({ severity: 'error', summary: 'Error', detail: 'File upload failed.' });
          }
        },
        error: () => {
          this.isSaving = false;
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to upload files.' });
        },
      });
    } else {
      // No files, create order directly
      this.createOrderWithFiles([]);
    }
  }

  private createOrderWithFiles(fileUrls: string[]): void {
    const v = this.addOrderForm.value;
    const resolvedCustomerId = this.selectedCrmCustomer?._id ?? this.pendingCustomerId ?? undefined;
    const resolvedSalesPersonId = this.currentUser?.id ?? undefined;
    const payload: any = {
      orderNumber: v.orderNumber,
      companyName: v.companyName || undefined,
      clientName: v.clientName,
      salesPerson: v.salesPerson,
      priority: v.priority,
      status: v.status,
      startDate: v.startDate instanceof Date ? v.startDate.toISOString() : (v.startDate || undefined),
      deadline: v.deadline instanceof Date ? v.deadline.toISOString() : v.deadline,
      specialInstructions: v.specialInstructions || undefined,
      packagingRequirements: v.packagingRequirements || undefined,
      shippingAddress: v.shippingAddress || undefined,
      paymentStatus: v.paymentStatus || 'not_paid',
      paidAmount: v.paidAmount || undefined,
      expectedRevenue: v.expectedRevenue || undefined,
      products: (v.products || []).map((p: any) => ({
        ...p,
        colors: Array.isArray(p.colors) ? p.colors.join(', ') : (p.colors || ''),
      })),
      quantity: this.calculateGrandTotal(),
      referenceImages: fileUrls.length > 0 ? fileUrls : undefined,
      customerId: resolvedCustomerId,
      salesPersonId: resolvedSalesPersonId,
    };

    this.productDetailsService.submitProductDetails(payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.messageService.add({ severity: 'success', summary: 'Order Created', detail: `Order ${payload.orderNumber} created successfully.` });
        this.closeAddOrderDialog();
        this.loadOrders();
      },
      error: () => {
        this.isSaving = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to create order. Please try again.' });
      },
    });
  }

  // ─── Load cloth & fabric types from Settings ───────────────────────────────

  private loadClothAndFabricTypes(): void {
    this.clothTypesService.getActive().pipe(takeUntil(this.destroy$)).subscribe({
      next: (types) => { this.clothTypes = types; },
      error: () => {}
    });
    this.fabricTypesService.getActive().pipe(takeUntil(this.destroy$)).subscribe({
      next: (types) => { this.fabricTypes = types; },
      error: () => {}
    });
    this.consumptionTemplatesService.getAll().pipe(takeUntil(this.destroy$)).subscribe({
      next: (templates) => { this.allTemplates = templates; },
      error: () => {}
    });
  }

  // Returns fabric types linked to a given cloth type name via consumption templates
  getFabricTypesForCloth(clothTypeName: string): FabricType[] {
    if (!clothTypeName) return this.fabricTypes;
    const cloth = this.clothTypes.find(c => c.nameArm === clothTypeName);
    if (!cloth) return this.fabricTypes;
    const linkedFabricIds = new Set(
      this.allTemplates
        .filter(t => t.clothTypeId === cloth._id)
        .map(t => t.fabricTypeId)
    );
    if (linkedFabricIds.size === 0) return this.fabricTypes;
    return this.fabricTypes.filter(f => linkedFabricIds.has(f._id));
  }

  onClothTypeChange(productIndex: number): void {
    const clothTypeName = this.products.at(productIndex).get('clothType')?.value;
    this.fabricTypesForProduct[productIndex] = this.getFabricTypesForCloth(clothTypeName);
    // Clear fabric and color selections since cloth type changed
    this.products.at(productIndex).patchValue({ textileType: '', colors: [] });
    this.fabricColorsForProduct[productIndex] = [];
  }

  onFabricTypeChange(productIndex: number): void {
    const fabricName = this.products.at(productIndex).get('textileType')?.value;
    this.products.at(productIndex).patchValue({ colors: [] });
    this.fabricColorsForProduct[productIndex] = [];
    if (!fabricName) return;
    const fabric = this.fabricTypes.find(f => f.nameArm === fabricName);
    if (!fabric) return;
    this.fabricColorsService.getByFabric(fabric._id).pipe(take(1)).subscribe({
      next: (colors) => { this.fabricColorsForProduct[productIndex] = colors; },
      error: () => { this.fabricColorsForProduct[productIndex] = []; }
    });
  }

  getFabricOptionsForProduct(productIndex: number): FabricType[] {
    return this.fabricTypesForProduct[productIndex] ?? this.fabricTypes;
  }

  getColorOptionsForProduct(productIndex: number): FabricColor[] {
    return this.fabricColorsForProduct[productIndex] ?? [];
  }

  // ─── Load & filter ─────────────────────────────────────────────────────────

  protected loadOrders(silent = false): void {
    if (!silent) this.isLoading = true;
    this.productDetailsService.getAllProductDetails().pipe(takeUntil(this.destroy$)).subscribe({
      next: (response) => {
        this.allOrders = response.data || [];
        this.applyFilters();
        this.isLoading = false;
        this.ordersLoaded$.next();
      },
      error: () => {
        this.error = 'Failed to load orders';
        this.isLoading = false;
        this.ordersLoaded$.next();
      },
    });
  }

  onSearchChange(): void { this.applyFilters(); }
  onStatusFilterChange(): void { this.applyFilters(); }

  toggleUserFilter(userId: string): void {
    if (this.selectedUserIds.has(userId)) {
      this.selectedUserIds.delete(userId);
    } else {
      this.selectedUserIds.add(userId);
    }
    this.applyFilters();
  }

  isUserSelected(userId: string): boolean {
    return this.selectedUserIds.has(userId);
  }

  getUserInitials(user: ListUser): string {
    const firstName = user.firstName || '';
    const lastName = user.lastName || '';
    return (firstName.charAt(0) + lastName.charAt(0)).toUpperCase() || '?';
  }

  getUserFullName(user: ListUser): string {
    return `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Unknown';
  }

  get visibleUsers(): ListUser[] {
    return this.allUsers.slice(0, this.maxVisibleUsers);
  }

  get dropdownUsers(): ListUser[] {
    return this.allUsers.slice(this.maxVisibleUsers);
  }

  get hasDropdownUsers(): boolean {
    return this.allUsers.length > this.maxVisibleUsers;
  }

  applyFilters(): void {
    let filtered = [...this.allOrders];

    // Sprint month filter — skipped when user is actively searching so past-month orders are findable
    if (!this.searchTerm) {
      filtered = filtered.filter(o => this.isInSprintMonth(o));
    }

    // Search filter
    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      filtered = filtered.filter(o =>
        (o.orderNumber ?? '').toLowerCase().includes(term) ||
        (o.clientName ?? '').toLowerCase().includes(term) ||
        (o.salesPerson ?? '').toLowerCase().includes(term) ||
        ((o as any).companyName ?? '').toLowerCase().includes(term)
      );
    }

    // Status filter
    if (this.selectedStatusFilter) {
      filtered = filtered.filter(o => o.status === this.selectedStatusFilter);
    }

    // User filter
    if (this.selectedUserIds.size > 0) {
      filtered = filtered.filter(o => {
        const createdById = (o as any).createdBy;
        return createdById && this.selectedUserIds.has(createdById);
      });
    }

    this.filteredOrders = filtered;
    this.buildKanbanColumns(filtered);
  }

  buildKanbanColumns(orders: ProductDetails[]): void {
    this.kanbanColumns.forEach(col => {
      col.orders = orders.filter(o => o.status === col.status);
    });
  }

  // ─── Stats ─────────────────────────────────────────────────────────────────

  get totalOrders(): number { return this.filteredOrders.length; }
  get pendingCount(): number { return this.filteredOrders.filter(o => o.status === OrderStatus.PENDING).length; }
  get inProgressCount(): number { return this.filteredOrders.filter(o => o.status === OrderStatus.IN_PROGRESS || o.status === OrderStatus.CONFIRMED).length; }
  get deliveredCount(): number { return this.filteredOrders.filter(o => o.status === OrderStatus.DELIVERED).length; }
  get urgentCount(): number { return this.filteredOrders.filter(o => (o as any).priority === 'urgent').length; }

  isDeliveredUnpaid(order: ProductDetails): boolean {
    return order.status === OrderStatus.DELIVERED &&
      order.paymentStatus !== 'paid';
  }

  // ─── Order details (Jira modal) ────────────────────────────────────────────

  // Copy order link to clipboard
  copyOrderLink(): void {
    if (!this.selectedOrder) return;

    const orderId = (this.selectedOrder as any)._id || this.selectedOrder.id;
    const baseUrl = window.location.origin;
    const orderLink = `${baseUrl}/orders?order=${orderId}`;

    navigator.clipboard.writeText(orderLink).then(() => {
      this.messageService.add({
        severity: 'success',
        summary: 'Link Copied',
        detail: 'Order link copied to clipboard!',
        life: 3000
      });
    }).catch(err => {
      console.error('❌ Failed to copy link:', err);
      this.messageService.add({
        severity: 'error',
        summary: 'Copy Failed',
        detail: 'Failed to copy link to clipboard.'
      });
    });
  }

  viewOrderDetails(order: ProductDetails): void {
    this.selectedOrder = order;
    this.isEditMode = false;
    this.commentText = '';
    this.pendingFiles = [];
    this.showMentionDropdown = false;
    this.detailStatus = (order.status as OrderStatus) || OrderStatus.PENDING;
    this.mobileModalTab = 'details';
    this.loadOrderActivity(order);
    this.showOrderDetails = true;

    // Join the order room for real-time updates
    const orderId = (order as any)._id || order.id;
    if (orderId) {
      this.notificationService.joinOrderRoom(orderId);

      // Update URL with order query parameter (for sharing)
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { order: orderId },
        queryParamsHandling: 'merge'
      });
    }
  }

  closeOrderDetails(): void {
    // Leave the order room
    if (this.selectedOrder) {
      const orderId = (this.selectedOrder as any)._id || this.selectedOrder.id;
      if (orderId) {
        this.notificationService.leaveOrderRoom(orderId);
      }
    }

    this.showOrderDetails = false;
    this.selectedOrder = null;
    this.isEditMode = false;
    this.isEditingPayment = false;
    this.orderActivity = [];
    this.pendingFiles = [];
    this.commentText = '';

    // Clear the order query parameter from URL
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
      replaceUrl: true
    });
  }

  // ─── Payment inline edit (Jira modal) ─────────────────────────────────────

  startEditingPayment(): void {
    if (!this.selectedOrder) return;
    const o = this.selectedOrder as any;
    this.editPaymentStatus  = o.paymentStatus || 'not_paid';
    this.editPaidAmount     = o.paidAmount ?? null;
    this.editExpectedRevenue = o.expectedRevenue ?? null;
    this.isEditingPayment   = true;
  }

  cancelEditingPayment(): void {
    this.isEditingPayment = false;
  }

  onModalPaymentStatusChange(status: string): void {
    if (status === 'paid') {
      this.editPaidAmount = this.editExpectedRevenue ?? (this.selectedOrder as any)?.totalRevenue ?? null;
    } else if (status === 'not_paid') {
      this.editPaidAmount = 0;
    }
  }

  getPaymentStatusLabel(status: string | undefined): string {
    return this.paymentStatusOptions.find(o => o.value === status)?.label ?? 'Not Paid';
  }

  getPaymentStatusSeverity(status: string | undefined): 'success' | 'warn' | 'danger' | 'info' | 'secondary' {
    switch (status) {
      case 'paid':    return 'success';
      case 'partial': return 'warn';
      case 'deposit': return 'info';
      default:        return 'danger';
    }
  }

  paidPercent(): number {
    const o = this.selectedOrder as any;
    if (!o) return 0;
    const expected = o.expectedRevenue || 0;
    if (!expected) return 0;
    return Math.min(100, Math.round(((o.paidAmount || 0) / expected) * 100));
  }

  savePaymentFromModal(): void {
    if (!this.selectedOrder) return;
    const id = (this.selectedOrder as any)._id || this.selectedOrder.id;
    if (!id) return;

    const o = this.selectedOrder as any;
    const oldStatus = this.getPaymentStatusLabel(o.paymentStatus);
    const newStatus = this.getPaymentStatusLabel(this.editPaymentStatus);
    const oldPaid   = o.paidAmount ?? 0;
    const newPaid   = this.editPaidAmount ?? 0;
    const oldExp    = o.expectedRevenue ?? null;
    const newExp    = this.editExpectedRevenue ?? null;

    const author = this.currentUser
      ? `${this.currentUser.firstName} ${this.currentUser.lastName}`.trim()
      : 'System';

    this.isSavingPayment = true;

    this.productDetailsService.updateProductDetails(id, {
      paymentStatus:   this.editPaymentStatus as any,
      paidAmount:      newPaid,
      expectedRevenue: newExp ?? undefined,
    } as any).pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        // Patch local order object
        o.paymentStatus   = this.editPaymentStatus;
        o.paidAmount      = newPaid;
        o.expectedRevenue = newExp ?? undefined;

        // Build activity note
        const lines: string[] = [];
        if (oldStatus !== newStatus)
          lines.push(`Payment status: <strong>${oldStatus}</strong> → <strong>${newStatus}</strong>`);
        if (oldPaid !== newPaid)
          lines.push(`Paid amount: <strong>${this.fmtAmt(oldPaid)}</strong> → <strong>${this.fmtAmt(newPaid)}</strong>`);
        if (oldExp !== newExp)
          lines.push(`Expected revenue: <strong>${this.fmtAmt(oldExp ?? 0)}</strong> → <strong>${this.fmtAmt(newExp ?? 0)}</strong>`);

        if (lines.length > 0) {
          const noteContent = `PAYMENT: ${lines.join(' | ')}`;
          this.productDetailsService.addManufacturingNotes(id, noteContent, author)
            .pipe(takeUntil(this.destroy$))
            .subscribe({ next: () => this.loadOrderActivityForCurrent() });
        }

        this.isSavingPayment = false;
        this.isEditingPayment = false;
        this.loadOrders();
        this.messageService.add({ severity: 'success', summary: 'Saved', detail: 'Payment updated.' });
      },
      error: () => {
        this.isSavingPayment = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save payment.' });
      },
    });
  }

  printOrder(): void {
    if (!this.selectedOrder || !this.printContainerRef) return;

    const content = this.printContainerRef.nativeElement.innerHTML;

    // Collect all stylesheet links and style tags from the host document
    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map(el => el.outerHTML)
      .join('\n');

    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) return;

    win.document.write(`<!DOCTYPE html>
<head>
  <meta charset="UTF-8">
  <title>Order ${this.selectedOrder.orderNumber}</title>
  ${styles}
  <style>
    @page { margin: 0; }
    /* Force print-template visible in new window */
    body { margin: 0; background: #fff; }
    .print-template { display: block !important; font-family: 'Segoe UI', Arial, sans-serif; padding: 8mm 12mm; font-size: 10pt; line-height: 1.45; color: #111; }
    .print-template * { display: revert !important; }
    body > div { display: block !important; }
  </style>
</head>
<body>${content}</body>
</html>`);
    win.document.close();

    win.onload = () => {
      win.focus();
      win.print();
      win.close();
    };

    // Log print action to activity feed
    const id = (this.selectedOrder as any)._id || this.selectedOrder.id;
    const author = this.currentUser
      ? `${this.currentUser.firstName} ${this.currentUser.lastName}`.trim()
      : 'System';
    if (id) {
      this.productDetailsService.addManufacturingNotes(id, `PRINT: Order printed`, author)
        .pipe(takeUntil(this.destroy$))
        .subscribe({ next: () => this.loadOrderActivityForCurrent() });
    }
  }

  loadOrderActivity(order: ProductDetails): void {
    const notes: any[] = (order as any).manufacturingNotes || [];
    this.orderActivity = [];

    // "Created" event
    this.orderActivity.push({
      type: 'created',
      date: (order as any).createdAt || new Date(),
      author: order.salesPerson || 'System',
      content: `Order <strong>${order.orderNumber}</strong> was created`,
      avatarColor: this.getAvatarColor(order.salesPerson || 'System'),
    });

    notes.forEach((note: any) => {
      const isStatus  = note.content?.startsWith('STATUS:');
      const isFile    = note.content?.startsWith('Attached files:');
      const isPayment = note.content?.startsWith('PAYMENT:');
      const isChanges = note.content?.startsWith('CHANGES:');
      const isPrint   = note.content?.startsWith('PRINT:');
      let content = note.content;
      if (isStatus)  content = content.replace('STATUS:', '').trim();
      if (isPayment) content = content.replace('PAYMENT:', '').trim();
      if (isChanges) content = this.formatChangesNote(content.replace('CHANGES:', '').trim());
      if (isPrint)   content = content.replace('PRINT:', '').trim();
      this.orderActivity.push({
        type: isStatus ? 'status_change' : isFile ? 'file_upload' : isPayment ? 'payment_change' : isChanges ? 'changes' : isPrint ? 'print' : 'comment',
        date: note.date,
        author: note.author,
        content,
        avatarColor: this.getAvatarColor(note.author),
      });
    });

    this.orderActivity.sort((a, b) =>
      new Date(a.date as string).getTime() - new Date(b.date as string).getTime()
    );

    // Auto-scroll to bottom after loading
    setTimeout(() => this.scrollActivityToBottom(), 100);
  }

  private formatChangesNote(raw: string): string {
    return raw.split('\n')
      .filter(l => l.trim())
      .map(line => {
        if (line.startsWith('ADDED:')) {
          const parts = line.slice('ADDED:'.length).split(':');
          const productName = parts[0] || '';
          const qty = parts[1] || '0';
          return `<div class="change-line change-added"><span>Added <span class="change-product">${productName}</span> — qty <strong>${qty}</strong></span></div>`;
        }
        if (line.startsWith('REMOVED:')) {
          const parts = line.slice('REMOVED:'.length).split(':');
          const productName = parts[0] || '';
          const qty = parts[1] || '0';
          const price = parts[2] || '0';
          const priceText = Number(price) > 0 ? ` — price <strong>${this.fmtAmt(Number(price))}</strong>` : '';
          return `<div class="change-line change-removed"><span>Removed <span class="change-product">${productName}</span> — qty <strong>${qty}</strong>${priceText}</span></div>`;
        }
        const formatted = line
          .replace(/changed from (.+?) to (.+?)( ֏)?$/, (_m, from, to, currency) =>
            `changed from <strong>${from}</strong> → <strong>${to}</strong>${currency || ''}`)
          .replace(/^(.+?):/, '<span class="change-product">$1</span>:');
        return `<div class="change-line change-edit"><span>${formatted}</span></div>`;
      })
      .join('');
  }

  loadOrderActivityForCurrent(): void {
    if (!this.selectedOrder) return;
    const id = (this.selectedOrder as any)._id || this.selectedOrder.id;
    if (!id) return;
    this.productDetailsService.getProductDetailsById(id).pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        if (res.data) {
          this.selectedOrder = res.data;
          this.loadOrderActivity(this.selectedOrder!);
          // Scroll will be triggered by loadOrderActivity
        }
      }
    });
  }

  // ─── Inline status change ──────────────────────────────────────────────────

  onDetailStatusChange(): void {
    if (!this.selectedOrder || this.detailStatus === this.selectedOrder.status) return;
    const id = (this.selectedOrder as any)._id || this.selectedOrder.id;
    if (!id) return;

    const oldLabel = this.getStatusLabel(this.selectedOrder.status || '');
    const newLabel = this.getStatusLabel(this.detailStatus);
    const author = this.currentUser ? `${this.currentUser.firstName} ${this.currentUser.lastName}`.trim() : 'System';

    this.productDetailsService.updateStatus(id, this.detailStatus).subscribe({
      next: () => {
        this.productDetailsService.addManufacturingNotes(id, `STATUS: ${oldLabel} → ${newLabel}`, author)
          .subscribe({ next: () => { this.loadOrders(); this.loadOrderActivityForCurrent(); } });
        if (this.selectedOrder) this.selectedOrder.status = this.detailStatus;
        this.messageService.add({ severity: 'success', summary: 'Status Updated', detail: `${oldLabel} → ${newLabel}` });
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to update status' }),
    });
  }

  // ─── Edit mode ─────────────────────────────────────────────────────────────

  enableEditMode(): void {
    if (!this.selectedOrder) return;
    const o = this.selectedOrder as any;

    // Clear and populate the main order form with existing order data
    this.addOrderForm.patchValue({
      orderNumber:          o.orderNumber || '',
      companyName:          o.companyName || '',
      clientName:           o.clientName || '',
      salesPerson:          o.salesPerson || '',
      startDate:            o.startDate ? new Date(o.startDate as string) : null,
      deadline:             o.deadline ? new Date(o.deadline as string) : null,
      priority:             o.priority || 'normal',
      status:               o.status || OrderStatus.PENDING,
      specialInstructions:  o.specialInstructions || '',
      packagingRequirements: o.packagingRequirements || '',
      shippingAddress:      o.shippingAddress || '',
      paymentStatus:        o.paymentStatus || 'not_paid',
      paidAmount:           o.paidAmount || null,
      expectedRevenue:      o.expectedRevenue || null,
    });

    // Clear existing products and custom size state
    while (this.products.length > 0) {
      this.products.removeAt(0);
    }
    this.customSizeKeys = [];
    this.showAddCustomSize = [];
    this.newCustomSizeLabel = [];
    this.fabricTypesForProduct = [];
    this.fabricColorsForProduct = [];
    this.sizeCategory = [];

    const knownSizeKeys = new Set([
      ...this.ADULT_SIZE_KEYS,
      ...this.CHILD_SIZE_KEYS,
    ]);

    // Populate products from the order
    if (o.products && o.products.length > 0) {
      o.products.forEach((product: any, productIdx: number) => {
        const productGroup = this.createProductGroup();

        // Ensure cloth/textile values exist in the dropdown option lists —
        // custom types saved on the order that aren't in defaults would leave
        // the p-select empty.
        if (product.clothType && !this.clothTypes.includes(product.clothType)) {
          this.clothTypes = [...this.clothTypes, product.clothType];
        }
        // Restore custom sizes on the sizes group BEFORE patching values
        const sizesGroup = productGroup.get('sizes') as FormGroup;
        const customKeys: { label: string; key: string }[] = [];
        if (product.sizes) {
          Object.keys(product.sizes).forEach(key => {
            if (!knownSizeKeys.has(key)) {
              const label = key.startsWith('custom_')
                ? key.replace('custom_', '').replace(/_/g, ' ').toUpperCase()
                : key.toUpperCase();
              customKeys.push({ label, key });
              sizesGroup.addControl(key, this.fb.group({
                men:   [product.sizes[key]?.men || 0],
                women: [product.sizes[key]?.women || 0],
                uni:   [product.sizes[key]?.uni || 0],
              }));
            }
          });
        }
        this.customSizeKeys.push(customKeys);

        // Push the group FIRST so it's attached to the FormArray, THEN patch
        // — PrimeNG p-select needs the ControlValueAccessor bound to a live
        //   FormControl before receiving its initial value.
        this.showAddCustomSize.push(false);
        this.newCustomSizeLabel.push('');
        this.fabricTypesForProduct.push(this.getFabricTypesForCloth(product.clothType || ''));
        this.fabricColorsForProduct.push([]);
        const editProductIdx = this.fabricColorsForProduct.length - 1;
        this.products.push(productGroup);

        // If the order only had the legacy sellingPricePerUnit (no split adult/children),
        // migrate it into adult so the edit UI shows the price the user actually set.
        const legacyPrice = product.sellingPricePerUnit ?? null;
        const adultPrice    = product.adultSellingPricePerUnit ?? (legacyPrice != null ? legacyPrice : null);
        const childrenPrice = product.childrenSellingPricePerUnit ?? null;

        // Normalize saved colors to array (legacy orders stored as string)
        const savedColors: string[] = Array.isArray(product.colors)
          ? product.colors
          : (product.colors ? (product.colors as string).split(',').map((c: string) => c.trim()).filter(Boolean) : []);

        productGroup.patchValue({
          clothType:                    product.clothType || '',
          textileType:                  product.textileType || '',
          designMethod:                 product.designMethod || '',
          colors:                       savedColors,
          customColorDetails:           product.customColorDetails || '',
          logoPosition:                 product.logoPosition || '',
          logoSize:                     product.logoSize || '',
          comments:                     product.comments || '',
          sellingPricePerUnit:          legacyPrice,
          costPricePerUnit:             product.costPricePerUnit ?? null,
          adultSellingPricePerUnit:     adultPrice,
          childrenSellingPricePerUnit:  childrenPrice,
        });

        // Set all known sizes (adult + child) after attach
        if (product.sizes) {
          [...this.ADULT_SIZE_KEYS, ...this.CHILD_SIZE_KEYS].forEach(size => {
            if (product.sizes[size]) {
              sizesGroup.get(size)?.patchValue({
                men:   product.sizes[size].men || 0,
                women: product.sizes[size].women || 0,
                uni:   product.sizes[size].uni || 0
              });
            }
          });
        }

        // Restore expenses
        if (product.expenses?.length) {
          const expensesArray = productGroup.get('expenses') as FormArray;
          product.expenses.forEach((exp: any) => {
            expensesArray.push(this.fb.group({
              name:         [exp.name || ''],
              quantity:     [exp.quantity ?? null],
              unit:         [exp.unit || ''],
              pricePerUnit: [exp.pricePerUnit ?? null],
            }));
          });
        }

        // Load fabric colors for the existing fabric selection
        const editFabric = this.fabricTypes.find(f => f.nameArm === product.textileType);
        if (editFabric) {
          this.fabricColorsService.getByFabric(editFabric._id).pipe(take(1)).subscribe({
            next: (colors) => {
              this.fabricColorsForProduct[editProductIdx] = colors;
              // Re-patch colors after options loaded so multiselect can match them
              const colorsCtrl = productGroup.get('colors');
              if (colorsCtrl && savedColors.length) {
                colorsCtrl.patchValue(savedColors);
              }
            },
            error: () => {}
          });
        }

        // Auto-select the tab that has data: children-only → 'children', otherwise 'adult'
        const hasSizeValue = (sizes: any, keys: string[]) =>
          !!sizes && keys.some(k => {
            const g = sizes[k];
            return g && (Number(g.men) > 0 || Number(g.women) > 0 || Number(g.uni) > 0);
          });
        const sizes = (product as any).sizes;
        const hasAdult    = hasSizeValue(sizes, this.ADULT_SIZE_KEYS);
        const hasChildren = hasSizeValue(sizes, this.CHILD_SIZE_KEYS);
        this.sizeCategory.push(!hasAdult && hasChildren ? 'children' : 'adult');
      });
    } else if (o.clothType) {
      // Legacy single product order - convert to products array format
      if (o.clothType && !this.clothTypes.includes(o.clothType)) {
        this.clothTypes = [...this.clothTypes, o.clothType];
      }
      const productGroup = this.createProductGroup();
      this.products.push(productGroup);
      productGroup.patchValue({
        clothType:           o.clothType || '',
        textileType:         o.textileType || '',
        designMethod:        o.designMethod || o.printingMethod || '',
        colors:              '',
        customColorDetails:  o.customColorDetails || '',
        logoPosition:        o.logoPosition || '',
        logoSize:            o.logoSize || '',
        comments:            '',
        sellingPricePerUnit: null,
        costPricePerUnit:    null
      });
      this.customSizeKeys.push([]);
      this.showAddCustomSize.push(false);
      this.newCustomSizeLabel.push('');
      this.fabricTypesForProduct.push(this.getFabricTypesForCloth(''));
      this.fabricColorsForProduct.push([]);
      this.sizeCategory.push('adult');
    } else {
      // No products at all — provide one empty product
      this.products.push(this.createProductGroup());
      this.customSizeKeys.push([]);
      this.showAddCustomSize.push(false);
      this.newCustomSizeLabel.push('');
      this.fabricTypesForProduct.push([...this.fabricTypes]);
      this.fabricColorsForProduct.push([]);
      this.sizeCategory.push('adult');
    }

    // Switch to edit mode and show the add dialog
    this.isEditMode = true;
    this.showAddOrderDialog = true;
    this.currentStep = 1;
  }

  cancelEdit(): void {
    this.isEditMode = false;
    this.showAddOrderDialog = false;
    this.currentStep = 1;
  }

  private buildChangeNotes(oldOrder: any, updates: any): string[] {
    const notes: string[] = [];
    const oldProducts: any[] = oldOrder.products || [];
    const newProducts: any[] = updates.products || [];

    const sizeLabel = (key: string) => this.CHILD_SIZE_LABELS[key] ?? key.toUpperCase();
    const genderLabel = (g: string) => g === 'men' ? 'Men' : g === 'women' ? 'Women' : 'Uni';
    const genders = ['men', 'women', 'uni'];

    newProducts.forEach((newP: any, idx: number) => {
      const oldP = oldProducts[idx];
      const productLabel = newP.clothType
        ? `${newP.clothType}${newProducts.length > 1 ? ` (product ${idx + 1})` : ''}`
        : `Product ${idx + 1}`;

      // New product added
      if (!oldP) {
        const qty = newP.sizes
          ? Object.values(newP.sizes as Record<string, any>).reduce((sum: number, g: any) =>
              sum + (g ? (Number(g.men || 0) + Number(g.women || 0) + Number(g.uni || 0)) : 0), 0)
          : (Number(newP.quantity) || 0);
        notes.push(`ADDED:${productLabel}:${qty}`);
        return;
      }

      // Size changes
      const allKeys = [...this.ADULT_SIZE_KEYS, ...this.CHILD_SIZE_KEYS,
        ...Object.keys(newP.sizes || {}).filter((k: string) =>
          !this.ADULT_SIZE_KEYS.includes(k) && !this.CHILD_SIZE_KEYS.includes(k))];

      allKeys.forEach(sizeKey => {
        const oldSizeGrp = oldP?.sizes?.[sizeKey] || {};
        const newSizeGrp = newP?.sizes?.[sizeKey] || {};
        genders.forEach(g => {
          const oldVal = Number(oldSizeGrp[g] || 0);
          const newVal = Number(newSizeGrp[g] || 0);
          if (oldVal !== newVal) {
            const gPart = updates.sizeBreakdownMode !== 'split' ? '' : ` (${genderLabel(g)})`;
            notes.push(`${productLabel}: ${sizeLabel(sizeKey)}${gPart} changed from ${oldVal} to ${newVal}`);
          }
        });
      });

      // Quantity-only products with no sizes breakdown
      if (!newP.sizes && oldP?.quantity !== newP?.quantity && newP?.quantity) {
        notes.push(`${productLabel}: quantity changed from ${oldP?.quantity || 0} to ${newP.quantity}`);
      }

      // Price changes
      const priceFields: { key: string; label: string }[] = [
        { key: 'adultSellingPricePerUnit',    label: 'Adult price/unit' },
        { key: 'childrenSellingPricePerUnit', label: 'Children price/unit' },
        { key: 'sellingPricePerUnit',         label: 'Selling price/unit' },
        { key: 'costPricePerUnit',            label: 'Cost price/unit' },
      ];
      priceFields.forEach(({ key, label }) => {
        const oldVal = Number(oldP?.[key] || 0);
        const newVal = Number(newP?.[key] || 0);
        if (oldVal !== newVal) {
          notes.push(`${productLabel}: ${label} changed from ${oldVal} to ${newVal} ֏`);
        }
      });
    });

    // Removed products (old had more products than new)
    for (let idx = newProducts.length; idx < oldProducts.length; idx++) {
      const oldP = oldProducts[idx];
      const productLabel = oldP.clothType
        ? `${oldP.clothType}${oldProducts.length > 1 ? ` (product ${idx + 1})` : ''}`
        : `Product ${idx + 1}`;
      const qty = oldP.sizes
        ? Object.values(oldP.sizes as Record<string, any>).reduce((sum: number, g: any) =>
            sum + (g ? (Number(g.men || 0) + Number(g.women || 0) + Number(g.uni || 0)) : 0), 0)
        : (Number(oldP.quantity) || 0);
      const price = oldP.adultSellingPricePerUnit || oldP.sellingPricePerUnit || 0;
      notes.push(`REMOVED:${productLabel}:${qty}:${price}`);
    }

    // Top-level field changes
    const fieldLabels: { key: string; label: string }[] = [
      { key: 'clientName',   label: 'Client name' },
      { key: 'companyName',  label: 'Company' },
      { key: 'salesPerson',  label: 'Sales person' },
      { key: 'priority',     label: 'Priority' },
      { key: 'deadline',     label: 'Deadline' },
    ];
    fieldLabels.forEach(({ key, label }) => {
      const oldVal = (oldOrder[key] || '').toString().trim();
      const newVal = (updates[key] || '').toString().trim();
      if (oldVal !== newVal && newVal) {
        notes.push(`${label} changed from "${oldVal}" to "${newVal}"`);
      }
    });

    return notes;
  }

  saveEdit(): void {
    // Validate current step before saving
    if (!this.isCurrentStepValid()) {
      this.markCurrentStepTouched();
      this.messageService.add({
        severity: 'warn',
        summary: 'Incomplete',
        detail: 'Please fill all required fields'
      });
      return;
    }

    if (!this.selectedOrder) return;
    const id = (this.selectedOrder as any)._id || this.selectedOrder.id;
    if (!id) return;

    // Build the update payload from the form
    const formValue = this.addOrderForm.value;
    const updates: any = {
      orderNumber:          formValue.orderNumber,
      companyName:          formValue.companyName,
      clientName:           formValue.clientName,
      salesPerson:          formValue.salesPerson,
      startDate:            formValue.startDate instanceof Date ? formValue.startDate.toISOString() : (formValue.startDate || undefined),
      deadline:             formValue.deadline instanceof Date ? formValue.deadline.toISOString() : formValue.deadline,
      priority:             formValue.priority,
      specialInstructions:  formValue.specialInstructions,
      packagingRequirements: formValue.packagingRequirements,
      shippingAddress:      formValue.shippingAddress,
      paymentStatus:        formValue.paymentStatus || 'not_paid',
      paidAmount:           formValue.paidAmount || undefined,
      expectedRevenue:      formValue.expectedRevenue || undefined,
      products:             (formValue.products || []).map((p: any) => ({
        ...p,
        colors: Array.isArray(p.colors) ? p.colors.join(', ') : (p.colors || ''),
      })),
      quantity:             this.calculateGrandTotal(),
    };

    const changeNotes = this.buildChangeNotes(this.selectedOrder, updates);

    this.isEditSaving = true;

    this.productDetailsService.updateProductDetails(id, updates).subscribe({
      next: () => {
        const author = this.currentUser ? `${this.currentUser.firstName} ${this.currentUser.lastName}`.trim() : 'System';
        const noteText = changeNotes.length > 0 ? `CHANGES:\n${changeNotes.join('\n')}` : 'Order details were updated';
        this.productDetailsService.addManufacturingNotes(id, noteText, author).subscribe();
        this.isEditSaving = false;
        this.isEditMode = false;
        this.showAddOrderDialog = false;
        this.currentStep = 1;
        this.messageService.add({ severity: 'success', summary: 'Saved', detail: 'Order updated successfully.' });
        this.loadOrders();
        this.closeOrderDetails();
      },
      error: (err) => {
        this.isEditSaving = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save changes.' });
        console.error('Error updating order:', err);
      },
    });
  }

  // ─── Comments ──────────────────────────────────────────────────────────────

  submitComment(): void {
    if (!this.commentText.trim() || !this.selectedOrder) return;
    const id = (this.selectedOrder as any)._id || this.selectedOrder.id;
    if (!id) return;

    const author = this.currentUser ? `${this.currentUser.firstName} ${this.currentUser.lastName}`.trim() : 'Anonymous';
    const commentText = this.commentText;
    this.isSubmittingComment = true;

    this.productDetailsService.addManufacturingNotes(id, commentText, author).subscribe({
      next: () => {
        this.isSubmittingComment = false;

        // Check for mentions and send notifications
        this.processMentions(commentText, id);

        this.commentText = '';
        this.loadOrderActivityForCurrent();
      },
      error: () => {
        this.isSubmittingComment = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to add comment.' });
      },
    });
  }

  // Process @mentions and send notifications
  private processMentions(commentText: string, orderId: string): void {
    if (!this.currentUser || !this.selectedOrder) {
      return;
    }

    // Find all @mentions in the comment
    const mentionRegex = /@([\w]+\s+[\w]+|[\w]+)/g;
    const mentions = commentText.match(mentionRegex);

    if (!mentions || mentions.length === 0) {
      return;
    }

    const fromUserName = `${this.currentUser.firstName} ${this.currentUser.lastName}`.trim();
    const fromUserId = this.currentUser.id || '';
    const orderNumber = this.selectedOrder.orderNumber;

    // Process each mention
    mentions.forEach(mention => {
      const userName = mention.substring(1).trim(); // Remove @ symbol

      // Find the mentioned user in the users list
      const mentionedUser = this.allUsers.find(u => {
        const fullName = `${u.firstName} ${u.lastName}`.trim();
        return fullName.toLowerCase() === userName.toLowerCase();
      });

      if (!mentionedUser || !mentionedUser._id) {
        return;
      }

      if (mentionedUser._id === fromUserId) {
        return;
      }

      // Send notification to the mentioned user
      this.notificationService.createMentionNotification(
        mentionedUser._id,
        fromUserName,
        fromUserId,
        orderNumber,
        orderId,
        commentText
      ).subscribe({
        next: () => {},
        error: (err) => {
          console.error(`❌ Failed to send mention notification to ${mentionedUser.firstName} ${mentionedUser.lastName}:`, err);
        }
      });
    });
  }

  // ─── @mention ──────────────────────────────────────────────────────────────

  onCommentInput(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    const value = textarea.value;
    const cursor = textarea.selectionStart;
    const before = value.substring(0, cursor);
    const atIdx = before.lastIndexOf('@');

    if (atIdx >= 0 && (atIdx === 0 || /\s/.test(value[atIdx - 1]))) {
      const query = before.substring(atIdx + 1);
      if (!query.includes(' ') || query.length < 20) {
        this.mentionQuery = query;
        this.mentionStartPos = atIdx;
        this.mentionSuggestions = this.allUsers
          .filter(u =>
            `${u.firstName} ${u.lastName}`.toLowerCase().includes(query.toLowerCase()) ||
            u.email.toLowerCase().includes(query.toLowerCase())
          )
          .slice(0, 6);
        this.showMentionDropdown = this.mentionSuggestions.length > 0;
        this.mentionDropdownIndex = 0;
        return;
      }
    }
    this.showMentionDropdown = false;
  }

  onCommentKeydown(event: KeyboardEvent): void {
    if (!this.showMentionDropdown) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.mentionDropdownIndex = Math.min(this.mentionDropdownIndex + 1, this.mentionSuggestions.length - 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.mentionDropdownIndex = Math.max(this.mentionDropdownIndex - 1, 0);
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      event.preventDefault();
      if (this.mentionSuggestions[this.mentionDropdownIndex]) {
        this.selectMention(this.mentionSuggestions[this.mentionDropdownIndex]);
      }
    } else if (event.key === 'Escape') {
      this.showMentionDropdown = false;
    }
  }

  selectMention(user: ListUser): void {
    const mention = `@${user.firstName} ${user.lastName}`;
    const before = this.commentText.substring(0, this.mentionStartPos);
    const after = this.commentText.substring(this.mentionStartPos + 1 + this.mentionQuery.length);
    this.commentText = `${before}${mention} ${after}`;
    this.showMentionDropdown = false;
    this.mentionSuggestions = [];
    setTimeout(() => this.commentTextareaRef?.nativeElement?.focus(), 0);
  }

  renderMentions(content: string): string {
    if (!content) return '';
    return content.replace(/@([\w]+ [\w]+|[\w]+)/g, m => `<span class="mention-tag">${m}</span>`);
  }

  // ─── File upload ───────────────────────────────────────────────────────────

  onFileSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.pendingFiles = [...this.pendingFiles, ...Array.from(input.files)];
      input.value = '';
    }
  }

  removePendingFile(index: number): void {
    this.pendingFiles.splice(index, 1);
  }

  uploadPendingFiles(): void {
    if (!this.pendingFiles.length || !this.selectedOrder) return;
    const id = (this.selectedOrder as any)._id || this.selectedOrder.id;
    this.isUploadingFiles = true;

    this.productDetailsService.uploadFiles(this.pendingFiles).subscribe({
      next: (response) => {
        if (response?.success && response.data?.uploadedFiles) {
          // Extract Cloudinary URLs from upload response
          const uploadedFileUrls = response.data.uploadedFiles.map((file: any) => file.url || file.path);

          // Get existing reference images or initialize empty array
          const existingReferenceImages = this.selectedOrder?.referenceImages || [];
          const updatedReferenceImages = [...existingReferenceImages, ...uploadedFileUrls];

          // Update the order record with the new Cloudinary URLs
          this.productDetailsService.updateProductDetails(id, {
            referenceImages: updatedReferenceImages
          }).subscribe({
            next: () => {
              const author = this.currentUser ? `${this.currentUser.firstName} ${this.currentUser.lastName}`.trim() : 'System';
              const names = this.pendingFiles.map(f => f.name).join(', ');

              // Add manufacturing note
              this.productDetailsService.addManufacturingNotes(id, `Attached files: ${names}`, author)
                .subscribe({
                  next: () => {
                    this.isUploadingFiles = false;
                    this.pendingFiles = [];
                    this.messageService.add({ severity: 'success', summary: 'Files Uploaded', detail: 'Files uploaded to cloud successfully.' });
                    // Reload the order to show the updated files
                    this.loadOrderActivityForCurrent();
                    this.loadOrders(); // Refresh the orders list
                  }
                });
            },
            error: () => {
              this.isUploadingFiles = false;
              this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to save file references to order.' });
            }
          });
        } else {
          this.isUploadingFiles = false;
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Upload succeeded but no file data returned.' });
        }
      },
      error: () => {
        this.isUploadingFiles = false;
        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to upload files.' });
      },
    });
  }

  // ─── Status change (separate dialog) ──────────────────────────────────────

  openStatusDialog(order: ProductDetails): void {
    this.orderToUpdate = order;
    this.newStatus = (order.status as OrderStatus) || OrderStatus.PENDING;
    this.showStatusDialog = true;
  }

  confirmStatusUpdate(): void {
    if (!this.orderToUpdate) return;
    const id = (this.orderToUpdate as any)._id || this.orderToUpdate.id;
    if (!id) { this.messageService.add({ severity: 'warn', summary: 'Warning', detail: 'Order ID not found' }); return; }

    this.productDetailsService.updateStatus(id, this.newStatus).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Status Updated', detail: `Order ${this.orderToUpdate!.orderNumber} → "${this.getStatusLabel(this.newStatus)}"` });
        this.showStatusDialog = false;
        this.orderToUpdate = null;
        this.loadOrders();
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to update status' }),
    });
  }

  quickStatusChange(order: ProductDetails, status: OrderStatus): void {
    const id = (order as any)._id || order.id;
    if (!id) return;
    this.productDetailsService.updateStatus(id, status).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Status Updated', detail: `${order.orderNumber} → ${this.getStatusLabel(status)}` });
        this.loadOrders();
      },
      error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to update status' }),
    });
  }

  deleteOrder(order: ProductDetails): void {
    this.confirmationService.confirm({
      message: `Delete order ${order.orderNumber}?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      acceptButtonStyleClass: 'p-button-danger p-button-text',
      rejectButtonStyleClass: 'p-button-text',
      defaultFocus: 'reject',
      accept: () => {
        const id = (order as any)._id || order.id;
        this.productDetailsService.deleteProductDetails(id).subscribe({
          next: () => { this.messageService.add({ severity: 'success', summary: 'Deleted', detail: `Order ${order.orderNumber} deleted` }); this.loadOrders(); },
          error: () => this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to delete order' }),
        });
      },
    });
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  isAdminOrManager(): boolean {
    return this.currentUser?.role === UserRole.ADMIN || this.currentUser?.role === UserRole.MANAGER;
  }

  isAdmin(): boolean {
    return this.currentUser?.role === UserRole.ADMIN;
  }

  getStatusLabel(status: OrderStatus | string): string {
    return this.availableStatuses.find(s => s.value === status)?.label || status;
  }

  getStatusSeverity(status: OrderStatus | string): 'success' | 'info' | 'warning' | 'danger' | 'secondary' | 'contrast' | null | undefined {
    switch (status) {
      case OrderStatus.DELIVERED: return 'success';
      case OrderStatus.IN_PROGRESS: case OrderStatus.CONFIRMED: return 'info';
      case OrderStatus.PENDING: case OrderStatus.READY_FOR_DELIVERY: return 'warning';
      case OrderStatus.CANCELLED: case OrderStatus.RETURNED: return 'danger';
      default: return 'secondary';
    }
  }

  private fmtAmt(n: number): string {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ֏';
  }

  formatDateForInput(date: Date | string): string {
    if (!date) return '';
    try { return new Date(date as string).toISOString().split('T')[0]; } catch { return ''; }
  }

  formatActivityDate(date: Date | string): string {
    if (!date) return '';
    const d = new Date(date as string);
    const diff = Date.now() - d.getTime();
    const mins = Math.floor(diff / 60000);
    const hrs = Math.floor(mins / 60);
    const days = Math.floor(hrs / 24);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    if (hrs < 24) return `${hrs}h ago`;
    if (days < 7) return `${days}d ago`;
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  isDeadlineUrgent(deadline: string): boolean {
    if (!deadline) return false;
    return new Date(deadline) <= new Date(Date.now() + 3 * 86400000);
  }

  getObjectKeys(obj: any): string[] { return Object.keys(obj || {}); }

  getInitials(name: string): string {
    if (!name || !name.trim()) return '?';
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : parts[0].substring(0, 2).toUpperCase();
  }

  getAvatarColor(name: string): string {
    if (!name) return this.avatarColors[0];
    let h = 0;
    for (let i = 0; i < name.length; i++) h += name.charCodeAt(i);
    return this.avatarColors[h % this.avatarColors.length];
  }

  getFileName(path: string): string {
    if (!path) return '';
    return path.split(/[/\\]/).pop() || path;
  }

  getFileUrl(filename: string): string {
    if (!filename) return '';

    // If it's already a full URL (Cloudinary), return as is
    if (filename.startsWith('http://') || filename.startsWith('https://')) {
      return filename;
    }

    // For backward compatibility: old local filenames
    // Use preview endpoint for inline display
    const apiUrl = environment.socketUrl;
    return `${apiUrl}/product-details/preview/${filename}`;
  }

  isImageFile(filename: string): boolean {
    if (!filename) return false;
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp'];
    const lowerFilename = filename.toLowerCase();
    return imageExtensions.some(ext => lowerFilename.endsWith(ext));
  }

  openImagePreview(filename: string): void {
    this.previewImageUrl = this.getFileUrl(filename);
    this.previewImageName = this.getFileName(filename);
    this.previewImagePath = filename; // Store full path for download
    this.showImagePreview = true;
  }

  closeImagePreview(): void {
    this.showImagePreview = false;
    this.previewImageUrl = '';
    this.previewImageName = '';
    this.previewImagePath = '';
  }

  downloadFile(filename: string): void {
    if (!filename) return;

    // If it's a Cloudinary URL, open it directly
    if (filename.startsWith('http://') || filename.startsWith('https://')) {
      window.open(filename, '_blank');
      return;
    }

    // For backward compatibility: old local filenames
    const apiUrl = environment.socketUrl;
    const downloadUrl = `${apiUrl}/product-details/files/${filename}`;
    window.open(downloadUrl, '_blank');
  }

  onImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    target.style.display = 'none';
    const parent = target.parentElement;
    if (parent) {
      parent.style.display = 'flex';
      parent.style.alignItems = 'center';
      parent.style.justifyContent = 'center';
      parent.innerHTML = '<i class="pi pi-image" style="font-size: 2.5rem; color: var(--red-400);"></i>';
    }
  }

  hasFiles(): boolean {
    if (!this.selectedOrder) return false;

    // Check all possible file arrays
    const hasLogo = !!(this.selectedOrder.logoFiles && Array.isArray(this.selectedOrder.logoFiles) && this.selectedOrder.logoFiles.length > 0);
    const hasDesign = !!(this.selectedOrder.designFiles && Array.isArray(this.selectedOrder.designFiles) && this.selectedOrder.designFiles.length > 0);
    const hasReference = !!(this.selectedOrder.referenceImages && Array.isArray(this.selectedOrder.referenceImages) && this.selectedOrder.referenceImages.length > 0);

    return hasLogo || hasDesign || hasReference;
  }

  hasGarmentSpecs(): boolean {
    if (!this.selectedOrder) return false;
    const specs = ['neckStyle','sleeveType','fit','hoodieStyle','pocketType','zipperType'] as (keyof ProductDetails)[];
    return specs.some(s => this.selectedOrder?.[s]);
  }

  getNextStatus(current: OrderStatus): OrderStatus | null {
    const flow = [OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.IN_PROGRESS, OrderStatus.READY_FOR_DELIVERY, OrderStatus.DELIVERED];
    const idx = flow.indexOf(current);
    return idx >= 0 && idx < flow.length - 1 ? flow[idx + 1] : null;
  }

  // ─── Drag and Drop Handler ─────────────────────────────────────────────────
  private _cardDragged = false;

  onCardDragStarted(): void {
    this._cardDragged = false;
  }

  onCardDragMoved(): void {
    this._cardDragged = true;
  }

  onCardDragEnded(): void {
    if (!this._cardDragged) return;
    // Intercept and cancel the click that the browser fires after drag-release.
    // Using capture phase so it runs before any Angular click handler.
    const cancelNextClick = (e: MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      document.removeEventListener('click', cancelNextClick, true);
    };
    document.addEventListener('click', cancelNextClick, true);
    // Safety cleanup in case no click fires (e.g. keyboard drop)
    setTimeout(() => {
      document.removeEventListener('click', cancelNextClick, true);
      this._cardDragged = false;
    }, 500);
  }

  cardViewDetails(order: ProductDetails): void {
    this.viewOrderDetails(order);
  }

  cardOpenStatusDialog(order: ProductDetails): void {
    this.openStatusDialog(order);
  }

  cardQuickStatusChange(order: ProductDetails, status: OrderStatus): void {
    this.quickStatusChange(order, status);
  }

  cardDeleteOrder(order: ProductDetails): void {
    this.deleteOrder(order);
  }

  getConnectedLists(currentIndex: number): string[] {
    // Return IDs of all other drop lists to enable cross-column dragging
    return this.kanbanColumns
      .map((_, index) => `kanban-list-${index}`)
      .filter((_, index) => index !== currentIndex);
  }

  onCardDrop(event: CdkDragDrop<ProductDetails[]>, targetStatus: OrderStatus): void {
    if (event.previousContainer === event.container) {
      // Reordering within the same column — keep position as-is
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      // Moving to a different column
      const order = event.previousContainer.data[event.previousIndex];
      const oldStatus = order.status;

      // Move in the kanban arrays immediately so the UI stays in place
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex
      );

      // Update status locally so filters/stats stay consistent without a reload
      order.status = targetStatus;

      // Persist to backend
      if (order && order._id) {
        const oldLabel = this.getStatusLabel(oldStatus || '');
        const newLabel = this.getStatusLabel(targetStatus);
        const author = this.currentUser
          ? `${this.currentUser.firstName} ${this.currentUser.lastName}`.trim()
          : 'System';

        this.productDetailsService.updateStatus(order._id, targetStatus).subscribe({
          next: () => {
            this.productDetailsService.addManufacturingNotes(
              order._id!,
              `STATUS: ${oldLabel} → ${newLabel}`,
              author
            ).pipe(takeUntil(this.destroy$)).subscribe();

            this.messageService.add({
              severity: 'success',
              summary: 'Status Updated',
              detail: `Order ${order.orderNumber} moved to ${newLabel}`,
              life: 3000
            });
            // No reload — position is already correct in the UI
          },
          error: (error: any) => {
            console.error('Error updating status:', error);
            this.messageService.add({
              severity: 'error',
              summary: 'Update Failed',
              detail: 'Failed to update order status',
              life: 3000
            });
            // Revert local status and move on error
            order.status = event.previousContainer.id as any;
            transferArrayItem(
              event.container.data,
              event.previousContainer.data,
              event.currentIndex,
              event.previousIndex
            );
          }
        });
      }
    }
  }

  f(name: string): AbstractControl { return this.addOrderForm.get(name)!; }

  // Exposed for template comparisons (e.g. checking if current revenue matches calc)
  Number = Number;

  // Refresh Expected Revenue from the live products × prices total
  syncExpectedRevenue(): void {
    if (this.calculatedExpectedRevenue > 0) {
      this.addOrderForm.patchValue({ expectedRevenue: this.calculatedExpectedRevenue });
    }
  }

  onNumberWheel(event: WheelEvent): void {
    (event.target as HTMLElement).blur();
    (document.activeElement as HTMLElement)?.blur();
  }
}
