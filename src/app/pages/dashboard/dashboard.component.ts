import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AmdPipe } from '../../shared/pipes/amd.pipe';
import { AppDatePipe } from '../../shared/pipes/app-date.pipe';
import { Subject, takeUntil, forkJoin } from 'rxjs';
import { AuthService, User } from '../../services/auth.service';
import { DashboardService } from '../../services/dashboard.service';
import { B2BOrdersService } from '../../services/b2b-orders.service';
import { B2BOrder, B2BOrderStatus } from '../../models/b2b-order.model';
import { CustomersService } from '../../services/customers.service';
import { InteractionsService } from '../../services/interactions.service';
import { UserRole } from '../../models/dashboard.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, AmdPipe, AppDatePipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  currentUser: User | null = null;
  isLoading = true;
  error = '';

  // Admin sales summary
  salesSummary: any = null;

  // Client Dashboard Data
  clientOrders: B2BOrder[] = [];
  clientStats = {
    totalOrders: 0,
    pendingOrders: 0,
    inProgressOrders: 0,
    deliveredOrders: 0
  };

  // Manager Dashboard Data
  managerStats = {
    pendingApprovals: 0,
    totalCustomers: 0,
    followUpsToday: 0,
    recentInteractions: 0
  };

  UserRole = UserRole;
  B2BOrderStatus = B2BOrderStatus;

  constructor(
    private authService: AuthService,
    private dashboardService: DashboardService,
    private b2bOrdersService: B2BOrdersService,
    private customersService: CustomersService,
    private interactionsService: InteractionsService,
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (user) => {
          this.currentUser = user;
          if (user) {
            if (this.isUserAdmin()) {
              this.loadAdminDashboard();
            } else if (this.isUserManager()) {
              this.loadManagerDashboard();
            } else {
              this.loadClientDashboard();
            }
          } else {
            this.isLoading = false;
          }
        },
        error: () => { this.isLoading = false; }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  isUserAdmin(): boolean {
    return this.currentUser?.role === UserRole.ADMIN;
  }

  isUserManager(): boolean {
    return this.currentUser?.role === UserRole.MANAGER;
  }

  isUserClient(): boolean {
    return this.currentUser?.role === UserRole.BUSINESS_USER ||
           this.currentUser?.role === UserRole.CUSTOMER ||
           this.currentUser?.role === UserRole.USER;
  }

  private loadAdminDashboard(): void {
    this.dashboardService.getSalesSummary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (summary) => {
          this.salesSummary = summary;
          this.isLoading = false;
        },
        error: () => {
          this.error = 'Failed to load dashboard data';
          this.isLoading = false;
        }
      });
  }

  private loadManagerDashboard(): void {
    forkJoin({
      customers: this.customersService.getAll(),
      interactions: this.interactionsService.getAll(),
      pendingInteractionFollowUps: this.interactionsService.getPendingFollowUps(),
      orders: this.b2bOrdersService.getOrders()
    }).pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (data) => {
        this.managerStats.totalCustomers = data.customers.length;
        this.managerStats.recentInteractions = this.calcRecentInteractions(data.interactions);
        this.managerStats.followUpsToday = this.calcFollowUpsToday(
          data.customers,
          data.pendingInteractionFollowUps
        );
        this.managerStats.pendingApprovals = data.orders.filter(
          o => o.status === B2BOrderStatus.PENDING
        ).length;
        this.isLoading = false;
      },
      error: () => { this.isLoading = false; }
    });
  }

  private calcRecentInteractions(interactions: any[]): number {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return interactions.filter(i => {
      if (!i.interactionDate) return false;
      return new Date(i.interactionDate) >= sevenDaysAgo;
    }).length;
  }

  private calcFollowUpsToday(customers: any[], pending: any[]): number {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const matchToday = (d: string | Date) => {
      const dt = new Date(d);
      dt.setHours(0, 0, 0, 0);
      return dt.getTime() === today.getTime();
    };
    return customers.filter(c => c.nextFollowUpAt && matchToday(c.nextFollowUpAt)).length
         + pending.filter(i => i.nextFollowUpDate && matchToday(i.nextFollowUpDate)).length;
  }

  private loadClientDashboard(): void {
    this.b2bOrdersService.getMyOrders()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (orders) => {
          this.clientOrders = orders || [];
          this.calcClientStats();
          this.isLoading = false;
        },
        error: () => {
          this.clientOrders = [];
          this.calcClientStats();
          this.isLoading = false;
        }
      });
  }

  private calcClientStats(): void {
    this.clientStats.totalOrders       = this.clientOrders.length;
    this.clientStats.pendingOrders     = this.clientOrders.filter(o => o.status === B2BOrderStatus.PENDING).length;
    this.clientStats.inProgressOrders  = this.clientOrders.filter(
      o => o.status === B2BOrderStatus.IN_PRODUCTION ||
           o.status === B2BOrderStatus.QUALITY_CHECK ||
           o.status === B2BOrderStatus.SHIPPED
    ).length;
    this.clientStats.deliveredOrders   = this.clientOrders.filter(o => o.status === B2BOrderStatus.DELIVERED).length;
  }

  // ── Summary helpers ─────────────────────────────────────────────────────────

  get pipeline()           { return this.salesSummary?.pipeline           ?? { openValue: 0, openWeightedValue: 0, openCount: 0 }; }
  get dealsWonThisMonth()  { return this.salesSummary?.dealsWonThisMonth  ?? { count: 0, value: 0 }; }
  get winRate90d(): number { return this.salesSummary?.winRate90d          ?? 0; }
  get overdueDeals()       { return this.salesSummary?.overdueDeals        ?? { count: 0 }; }
  get ordersUnpaid()       { return this.salesSummary?.ordersUnpaid        ?? { count: 0, remainingSum: 0 }; }
  get quotesSent()         { return this.salesSummary?.quotesSentWaiting   ?? { count: 0 }; }
  get orderStatusCounts()  { return this.salesSummary?.orderStatusCounts   ?? {}; }

  get totalActiveOrders(): number {
    const sc = this.orderStatusCounts;
    return (sc.pending ?? 0) + (sc.waiting_for_info ?? 0) + (sc.in_progress ?? 0) +
           (sc.printing ?? 0) + (sc.quality_check ?? 0) + (sc.packaging ?? 0);
  }

  get ordersInProduction(): number {
    const sc = this.orderStatusCounts;
    return (sc.in_progress ?? 0) + (sc.printing ?? 0) + (sc.quality_check ?? 0) + (sc.packaging ?? 0);
  }

  // ── Client helpers ───────────────────────────────────────────────────────────

  getRecentOrders(): B2BOrder[] {
    return this.clientOrders.slice(0, 5);
  }

  getOrderId(order: B2BOrder): string {
    return order.id ?? (order as any)._id ?? '';
  }

  getTotalItems(order: B2BOrder): number {
    return order.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  getCompanyName(): string {
    if (!this.currentUser?.company) return '';
    const c = this.currentUser.company as any;
    return c.name || c || '';
  }

  getB2BStatusClass(status: B2BOrderStatus): string {
    const map: Record<string, string> = {
      [B2BOrderStatus.PENDING]:       'status-pending',
      [B2BOrderStatus.IN_PRODUCTION]: 'status-in-progress',
      [B2BOrderStatus.QUALITY_CHECK]: 'status-quality-check',
      [B2BOrderStatus.SHIPPED]:       'status-shipped',
      [B2BOrderStatus.DELIVERED]:     'status-delivered',
    };
    return map[status] || 'status-default';
  }

  logout(): void {
    this.authService.logout();
  }
}
