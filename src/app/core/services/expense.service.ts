import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult } from '../models/api-result.model';
import { ExpenseDto } from '../models/expense.models';

@Injectable({ providedIn: 'root' })
export class ExpenseService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/expenses`;

  getMyExpenses(): Observable<ApiResult<ExpenseDto[]>> {
    return this.http.get<ApiResult<ExpenseDto[]>>(`${this.baseUrl}/my`);
  }

  create(formData: FormData): Observable<ApiResult<ExpenseDto>> {
    return this.http.post<ApiResult<ExpenseDto>>(this.baseUrl, formData);
  }

  update(id: number, formData: FormData): Observable<ApiResult<ExpenseDto>> {
    return this.http.put<ApiResult<ExpenseDto>>(`${this.baseUrl}/${id}`, formData);
  }

  submit(id: number): Observable<ApiResult<ExpenseDto>> {
    return this.http.post<ApiResult<ExpenseDto>>(`${this.baseUrl}/${id}/submit`, {});
  }

  deleteDraft(id: number): Observable<ApiResult<boolean>> {
    return this.http.delete<ApiResult<boolean>>(`${this.baseUrl}/${id}`);
  }

  getReceiptBlob(id: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/receipt`, { responseType: 'blob' });
  }
}
