import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult } from '../models/api-result.model';
import { DepartmentDto, SaveDepartmentRequest } from '../models/user.models';

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/departments`;

  getDepartments(): Observable<ApiResult<DepartmentDto[]>> {
    return this.http.get<ApiResult<DepartmentDto[]>>(this.baseUrl);
  }

  createDepartment(payload: SaveDepartmentRequest): Observable<ApiResult<DepartmentDto>> {
    return this.http.post<ApiResult<DepartmentDto>>(this.baseUrl, payload);
  }

  updateDepartment(id: number, payload: SaveDepartmentRequest): Observable<ApiResult<DepartmentDto>> {
    return this.http.put<ApiResult<DepartmentDto>>(`${this.baseUrl}/${id}`, payload);
  }

  toggleStatus(id: number): Observable<ApiResult<DepartmentDto>> {
    return this.http.patch<ApiResult<DepartmentDto>>(`${this.baseUrl}/${id}/status`, {});
  }
}
