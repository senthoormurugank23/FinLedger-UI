import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult } from '../models/api-result.model';
import { CategoryDto, SaveCategoryRequest } from '../models/expense.models';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/categories`;

  getAll(activeOnly = false): Observable<ApiResult<CategoryDto[]>> {
    return this.http.get<ApiResult<CategoryDto[]>>(`${this.baseUrl}?activeOnly=${activeOnly}`);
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
