export type HrDepartment = 'Production' | 'Office' | 'Sales';
export type HrEmployeeStatus = 'Active' | 'Former';
export type HrPayType = 'daily_wage' | 'monthly_salary';
export type HrSplitMode = 'percent' | 'fixed_bank';
export type AttendanceStatus = 'present' | 'half_day' | 'absent';
export type AdjustmentType = 'advance' | 'bonus' | 'fine';
export type HrDocumentType = 'contract' | 'passport' | 'social_card' | 'tin' | 'other';

export interface HrEmployee {
  _id: string;
  firstName: string;
  lastName: string;
  phone?: string;
  department: HrDepartment;
  position?: string;
  startDate: string;
  endDate?: string;
  status: HrEmployeeStatus;
  payType: HrPayType;
  rate: number;
  deductAbsences: boolean;
  splitMode: HrSplitMode;
  cashPercent: number;
  bankPercent: number;
  fixedBankAmount?: number;
  bankAccount?: string;
  passportNumber?: string;
  psn?: string; // ՀԾՀ — public services number (10 digits)
  tin?: string; // optional, mainly for foreign employees
  fundedPensionApplies: boolean;
  notes?: string;
  // Computed by API for lists
  docStatus?: string;
  absencesThisMonth?: number;
  lastPayment?: number | null;
  createdAt: string;
}

export interface HrDocument {
  _id: string;
  employee: string;
  type: HrDocumentType;
  filename: string;
  mimeType: string;
  validUntil?: string;
  createdAt: string;
}

export interface WorkCalendarOverride {
  _id: string;
  date: string;
  type: 'working_day' | 'day_off';
  employeeIds: string[];
  note?: string;
}

export interface AttendanceRecord {
  _id: string;
  employee: string | HrEmployee;
  date: string;
  status: AttendanceStatus;
  inTime?: string;
  outTime?: string;
  note?: string;
}

export interface AttendanceEntryRequest {
  employeeId: string;
  date: string;
  status: AttendanceStatus;
  inTime?: string;
  outTime?: string;
  note?: string;
}

export interface HrAdjustment {
  _id: string;
  employee: string | HrEmployee;
  type: AdjustmentType;
  amount: number;
  date: string;
  installments: number;
  remainingAmount: number;
  note?: string;
  createdAt: string;
}

export interface PayrollLine {
  employee: HrEmployee;
  basis: string;
  workingDaysInPeriod: number;
  daysWorked: number;
  earned: number;
  bonuses: number;
  fines: number;
  advances: number;
  absenceDeduction: number;
  toPay: number;
  cash: number;
  bank: number;
  carryOver: number;
  warnings: string[];
}

export interface PayrollRun {
  _id: string;
  year: number;
  month: number;
  half: 1 | 2;
  paidAt: string;
  totalCash: number;
  totalBank: number;
  totalGross: number;
  locked: boolean;
}

export interface PayrollDraft {
  locked: boolean;
  year: number;
  month: number;
  half: 1 | 2;
  lines: PayrollLine[];
  totalCash: number;
  totalBank: number;
  totalGross: number;
  run?: PayrollRun;
}

export interface TaxBreakdownRow {
  employee: { _id: string; firstName: string; lastName: string; psn?: string; tin?: string };
  bankNet: number;
  gross: number;
  incomeTax: number;
  pension: number;
  stampDuty: number;
  healthInsurance: number;
  totalTax: number;
  isEstimate: boolean;
}

export interface TaxRateData {
  _id: string;
  effectiveFrom: string;
  incomeTaxRate: number;
  pensionRate1: number;
  pensionThreshold1: number;
  pensionRate2: number;
  pensionFixedDeduction2: number;
  pensionMax: number;
  stampDutyBands: { upTo: number; amount: number }[];
  healthInsuranceBands: { upTo: number; amount: number }[];
}

export interface HrDashboardData {
  totalEmployees: number;
  absentToday: number;
  absencesByEmployee: { name: string; count: number }[];
  nextPayday: PayrollDraft;
  documentsToCheck: { employeeId: string; employee: string; docType: string; message: string }[];
  recentRuns: PayrollRun[];
}
