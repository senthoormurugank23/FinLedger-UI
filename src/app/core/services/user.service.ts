import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult, PagedResult } from '../models/api-result.model';
import { CreateUserRequest, RoleDto, UserDto } from '../models/user.models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users`;

  // Fetch paginated users belonging to the tenant
  getUsers(pageNumber: number = 1, pageSize: number = 10): Observable<ApiResult<PagedResult<UserDto>>> {
    const params = new HttpParams()
      .set('pageNumber', pageNumber.toString())
      .set('pageSize', pageSize.toString());
    return this.http.get<ApiResult<PagedResult<UserDto>>>(this.baseUrl, { params });
  }

  getRoles(): Observable<ApiResult<RoleDto[]>> {
    return this.http.get<ApiResult<RoleDto[]>>(`${this.baseUrl}/roles`);
  }

  createUser(payload: CreateUserRequest): Observable<ApiResult<UserDto>> {
    return this.http.post<ApiResult<UserDto>>(this.baseUrl, payload);
  }

  toggleStatus(userId: number): Observable<ApiResult<UserDto>> {
    return this.http.patch<ApiResult<UserDto>>(`${this.baseUrl}/${userId}/status`, {});
  }
}
