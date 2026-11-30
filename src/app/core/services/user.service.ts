import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResult, PagedResult } from '../models/api-result.model';
import {
  ApproverOptionDto,
  CreateUserRequest,
  OrgHierarchyResponse,
  ReassignReportsRequest,
  RoleDto,
  StatusType,
  UpdateUserRequest,
  UserDto,
} from '../models/user.models';

export interface UserFilterParams {
  search?: string;
  roleId?: number | null;
  departmentId?: number | null;
  managerId?: number | null;
  statusType?: StatusType | null;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users`;

  getUsers(
    pageNumber: number = 1,
    pageSize: number = 10,
    filters?: UserFilterParams
  ): Observable<ApiResult<PagedResult<UserDto>>> {
    let params = new HttpParams()
      .set('pageNumber', pageNumber.toString())
      .set('pageSize', pageSize.toString());

    if (filters?.search?.trim()) {
      params = params.set('search', filters.search.trim());
    }
    if (filters?.roleId) {
      params = params.set('roleId', filters.roleId.toString());
    }
    if (filters?.departmentId) {
      params = params.set('departmentId', filters.departmentId.toString());
    }
    if (filters?.managerId) {
      params = params.set('managerId', filters.managerId.toString());
    }
    if (filters?.statusType) {
      params = params.set('statusType', filters.statusType.toString());
    }

    return this.http.get<ApiResult<PagedResult<UserDto>>>(this.baseUrl, { params });
  }

  getRoles(): Observable<ApiResult<RoleDto[]>> {
    return this.http.get<ApiResult<RoleDto[]>>(`${this.baseUrl}/roles`);
  }

  getApprovers(): Observable<ApiResult<ApproverOptionDto[]>> {
    return this.http.get<ApiResult<ApproverOptionDto[]>>(`${this.baseUrl}/approvers`);
  }

  getHierarchy(): Observable<ApiResult<OrgHierarchyResponse>> {
    return this.http.get<ApiResult<OrgHierarchyResponse>>(`${this.baseUrl}/hierarchy`);
  }

  createUser(payload: CreateUserRequest): Observable<ApiResult<UserDto>> {
    return this.http.post<ApiResult<UserDto>>(this.baseUrl, payload);
  }

  updateUser(userId: number, payload: UpdateUserRequest): Observable<ApiResult<UserDto>> {
    return this.http.put<ApiResult<UserDto>>(`${this.baseUrl}/${userId}`, payload);
  }

  toggleStatus(userId: number): Observable<ApiResult<UserDto>> {
    return this.http.patch<ApiResult<UserDto>>(`${this.baseUrl}/${userId}/status`, {});
  }

  reassignReports(userId: number, payload: ReassignReportsRequest): Observable<ApiResult<number>> {
    return this.http.post<ApiResult<number>>(`${this.baseUrl}/${userId}/reassign`, payload);
  }
}
