import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult } from '../models/api-result.model';
import { CreateUserRequest, RoleDto, UserDto } from '../models/user.models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users`;

  getUsers(): Observable<ApiResult<UserDto[]>> {
    return this.http.get<ApiResult<UserDto[]>>(this.baseUrl);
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
