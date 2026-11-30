import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult, PagedResult } from '../models/api-result.model';
import { ApprovalPolicyDto, SaveApprovalPolicyRequest } from '../models/expense.models';

@Injectable({ providedIn: 'root' })
export class PolicyService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/policies`;

  // Fetch paginated approval policies
  getAll(pageNumber: number = 1, pageSize: number = 10): Observable<ApiResult<PagedResult<ApprovalPolicyDto>>> {
    const params = new HttpParams()
      .set('pageNumber', pageNumber.toString())
      .set('pageSize', pageSize.toString());
    return this.http.get<ApiResult<PagedResult<ApprovalPolicyDto>>>(this.baseUrl, { params });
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
