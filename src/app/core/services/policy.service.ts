import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult } from '../models/api-result.model';
import { ApprovalPolicyDto, SaveApprovalPolicyRequest } from '../models/expense.models';

@Injectable({ providedIn: 'root' })
export class PolicyService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/policies`;

  getAll(): Observable<ApiResult<ApprovalPolicyDto[]>> {
    return this.http.get<ApiResult<ApprovalPolicyDto[]>>(this.baseUrl);
  }

  create(payload: SaveApprovalPolicyRequest): Observable<ApiResult<ApprovalPolicyDto>> {
    return this.http.post<ApiResult<ApprovalPolicyDto>>(this.baseUrl, payload);
  }

  update(id: number, payload: SaveApprovalPolicyRequest): Observable<ApiResult<ApprovalPolicyDto>> {
    return this.http.put<ApiResult<ApprovalPolicyDto>>(`${this.baseUrl}/${id}`, payload);
  }

  toggleStatus(id: number): Observable<ApiResult<ApprovalPolicyDto>> {
    return this.http.patch<ApiResult<ApprovalPolicyDto>>(`${this.baseUrl}/${id}/status`, {});
  }
}
