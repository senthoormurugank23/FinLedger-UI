import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult, PagedResult } from '../models/api-result.model';
import { CategoryDto, SaveCategoryRequest } from '../models/expense.models';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/categories`;

  // Fetch paginated categories with optional active status filter
  getAll(activeOnly = false, pageNumber: number = 1, pageSize: number = 10): Observable<ApiResult<PagedResult<CategoryDto>>> {
    const params = new HttpParams()
      .set('activeOnly', activeOnly.toString())
      .set('pageNumber', pageNumber.toString())
      .set('pageSize', pageSize.toString());
    return this.http.get<ApiResult<PagedResult<CategoryDto>>>(this.baseUrl, { params });
  }

  create(payload: SaveCategoryRequest): Observable<ApiResult<CategoryDto>> {
    return this.http.post<ApiResult<CategoryDto>>(this.baseUrl, payload);
  }

  update(id: number, payload: SaveCategoryRequest): Observable<ApiResult<CategoryDto>> {
    return this.http.put<ApiResult<CategoryDto>>(`${this.baseUrl}/${id}`, payload);
  }

  toggleStatus(id: number): Observable<ApiResult<CategoryDto>> {
    return this.http.patch<ApiResult<CategoryDto>>(`${this.baseUrl}/${id}/status`, {});
  }
}
