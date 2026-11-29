export enum StatusType {
  Active = 1,
  Inactive = 2,
  Deleted = 3,
}

export enum RoleType {
  TenantAdmin = 1,
  Finance = 2,
  Manager = 3,
  Employee = 4,
}

export interface CreateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  roleId: number;
}

export interface UserDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  roleId: number;
  roleName: string;
  statusType: StatusType;
  creationTs: string;
}

export interface RoleDto {
  id: number;
  name: string;
  roleType: RoleType;
  priority: number;
}
