import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CreateUserRequest, RoleDto, UserDto } from '../models/user.models';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users`;

  getUsers(): Observable<UserDto[]> {
    return this.http.get<UserDto[]>(this.baseUrl);
  }

  getRoles(): Observable<RoleDto[]> {
    return this.http.get<RoleDto[]>(`${this.baseUrl}/roles`);
  }

  createUser(payload: CreateUserRequest): Observable<UserDto> {
    return this.http.post<UserDto>(this.baseUrl, payload);
  }

  toggleStatus(userId: number): Observable<UserDto> {
    return this.http.patch<UserDto>(`${this.baseUrl}/${userId}/status`, {});
  }
}
