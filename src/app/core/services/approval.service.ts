import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult } from '../models/api-result.model';
import { ApprovalDecisionRequest, ApprovalQueueItemDto, AuditLogDto } from '../models/approval.models';
import { ExpenseStatus } from '../models/expense.models';

@Injectable({ providedIn: 'root' })
export class ApprovalService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/approvals`;

  getQueue(): Observable<ApiResult<ApprovalQueueItemDto[]>> {
    return this.http.get<ApiResult<ApprovalQueueItemDto[]>>(`${this.baseUrl}/queue`);
  }

  approve(id: number, payload: ApprovalDecisionRequest): Observable<ApiResult<ExpenseStatus>> {
    return this.http.post<ApiResult<ExpenseStatus>>(`${this.baseUrl}/${id}/approve`, payload);
  }

  escalate(id: number, payload: ApprovalDecisionRequest): Observable<ApiResult<ExpenseStatus>> {
    return this.http.post<ApiResult<ExpenseStatus>>(`${this.baseUrl}/${id}/escalate`, payload);
  }

  reject(id: number, payload: ApprovalDecisionRequest): Observable<ApiResult<ExpenseStatus>> {
    return this.http.post<ApiResult<ExpenseStatus>>(`${this.baseUrl}/${id}/reject`, payload);
  }

  reimburse(id: number, payload: ApprovalDecisionRequest): Observable<ApiResult<ExpenseStatus>> {
    return this.http.post<ApiResult<ExpenseStatus>>(`${this.baseUrl}/${id}/reimburse`, payload);
  }

  getAuditLogs(id: number): Observable<ApiResult<AuditLogDto[]>> {
    return this.http.get<ApiResult<AuditLogDto[]>>(`${this.baseUrl}/${id}/audit-logs`);
  }
}
