import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  HrEmployee, HrDocument, HrDocumentType, WorkCalendarOverride, AttendanceRecord,
  AttendanceEntryRequest, HrAdjustment, PayrollDraft, PayrollRun, TaxBreakdownRow, TaxRateData, HrDashboardData,
} from '../models/hr.models';

@Injectable({ providedIn: 'root' })
export class HrService {
  private base = `${environment.apiUrl}/hr`;

  constructor(private http: HttpClient) {}

  // Dashboard
  getDashboard(): Observable<HrDashboardData> {
    return this.http.get<HrDashboardData>(`${this.base}/dashboard`);
  }

  // Employees
  getEmployees(includeFormer = false): Observable<HrEmployee[]> {
    return this.http.get<HrEmployee[]>(`${this.base}/employees`, {
      params: includeFormer ? { includeFormer: 'true' } : {},
    });
  }

  getEmployee(id: string): Observable<HrEmployee> {
    return this.http.get<HrEmployee>(`${this.base}/employees/${id}`);
  }

  createEmployee(dto: Partial<HrEmployee>): Observable<HrEmployee> {
    return this.http.post<HrEmployee>(`${this.base}/employees`, dto);
  }

  updateEmployee(id: string, dto: Partial<HrEmployee>): Observable<HrEmployee> {
    return this.http.patch<HrEmployee>(`${this.base}/employees/${id}`, dto);
  }

  setFormer(id: string, endDate: string): Observable<HrEmployee> {
    return this.http.patch<HrEmployee>(`${this.base}/employees/${id}/status`, { endDate });
  }

  // Documents
  getDocuments(employeeId: string): Observable<HrDocument[]> {
    return this.http.get<HrDocument[]>(`${this.base}/employees/${employeeId}/documents`);
  }

  uploadDocument(employeeId: string, file: File, type: HrDocumentType, validUntil?: string): Observable<HrDocument> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);
    if (validUntil) formData.append('validUntil', validUntil);
    return this.http.post<HrDocument>(`${this.base}/employees/${employeeId}/documents`, formData);
  }

  getDocumentUrl(docId: string): string {
    return `${this.base}/documents/${docId}/file`;
  }

  /** Fetches the file through HttpClient so the auth token is sent
   *  (a plain link or window.open would be rejected with 401). */
  getDocumentBlob(docId: string): Observable<Blob> {
    return this.http.get(this.getDocumentUrl(docId), { responseType: 'blob' });
  }

  deleteDocument(docId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/documents/${docId}`);
  }

  // Calendar
  getCalendar(year: number, month: number): Observable<{ days: string[]; overrides: WorkCalendarOverride[] }> {
    return this.http.get<any>(`${this.base}/calendar/${year}/${month}`);
  }

  createCalendarOverride(dto: Partial<WorkCalendarOverride>): Observable<WorkCalendarOverride> {
    return this.http.post<WorkCalendarOverride>(`${this.base}/calendar/overrides`, dto);
  }

  deleteCalendarOverride(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/calendar/overrides/${id}`);
  }

  // Attendance
  getAttendanceMonth(year: number, month: number): Observable<{ employees: HrEmployee[]; records: AttendanceRecord[]; lockedDates: string[] }> {
    return this.http.get<any>(`${this.base}/attendance/${year}/${month}`);
  }

  bulkAttendance(records: AttendanceEntryRequest[]): Observable<void> {
    return this.http.post<void>(`${this.base}/attendance/bulk`, { records });
  }

  updateAttendance(employeeId: string, date: string, update: Partial<AttendanceRecord>): Observable<AttendanceRecord> {
    return this.http.patch<AttendanceRecord>(`${this.base}/attendance/${employeeId}/${date}`, update);
  }

  // Adjustments
  getAdjustments(employeeId?: string): Observable<HrAdjustment[]> {
    return this.http.get<HrAdjustment[]>(`${this.base}/adjustments`, {
      params: employeeId ? { employeeId } : {},
    });
  }

  createAdjustment(dto: any): Observable<HrAdjustment> {
    return this.http.post<HrAdjustment>(`${this.base}/adjustments`, dto);
  }

  deleteAdjustment(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/adjustments/${id}`);
  }

  // Payroll
  getPayrollDraft(year: number, month: number, half: 1 | 2): Observable<PayrollDraft> {
    return this.http.get<PayrollDraft>(`${this.base}/payroll/draft/${year}/${month}/${half}`);
  }

  markPaid(year: number, month: number, half: 1 | 2): Observable<PayrollRun> {
    return this.http.post<PayrollRun>(`${this.base}/payroll/mark-paid`, { year, month, half });
  }

  getPayrollRuns(): Observable<PayrollRun[]> {
    return this.http.get<PayrollRun[]>(`${this.base}/payroll/runs`);
  }

  getPayrollRun(runId: string): Observable<{ run: PayrollRun; lines: any[] }> {
    return this.http.get<any>(`${this.base}/payroll/runs/${runId}`);
  }

  // Taxes
  getTaxBreakdown(year: number, month: number): Observable<TaxBreakdownRow[]> {
    return this.http.get<TaxBreakdownRow[]>(`${this.base}/taxes/${year}/${month}`);
  }

  getTaxRates(): Observable<TaxRateData> {
    return this.http.get<TaxRateData>(`${this.base}/taxes/rates`);
  }

  updateTaxRates(data: Partial<TaxRateData>): Observable<TaxRateData> {
    return this.http.patch<TaxRateData>(`${this.base}/taxes/rates`, data);
  }

  // Reports
  getPayrollSummary(year: number, month: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/reports/payroll-summary`, { params: { year, month } });
  }

  previewReport(reportKey: string, year: number, month: number): Observable<{ header: string[]; rows: any[][] }> {
    return this.http.get<{ header: string[]; rows: any[][] }>(`${this.base}/reports/preview`, {
      params: { key: reportKey, year: String(year), month: String(month) },
    });
  }

  downloadReport(reportKey: string, format: 'excel' | 'csv', year: number, month: number): Observable<Blob> {
    return this.http.get(`${this.base}/reports/download`, {
      params: { key: reportKey, format, year: String(year), month: String(month) },
      responseType: 'blob',
    });
  }

  // Settings
  getSettings(): Observable<any> {
    return this.http.get<any>(`${this.base}/settings`);
  }

  updateSettings(data: any): Observable<any> {
    return this.http.patch<any>(`${this.base}/settings`, data);
  }

  getHrSettings(): Observable<any> {
    return this.getSettings();
  }

  updateHrSettings(data: any): Observable<any> {
    return this.updateSettings(data);
  }
}
