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
  managerId?: number | null;
  financeReviewerId?: number | null;
  departmentId?: number | null;
  jobTitle?: string | null;
  employeeCode?: string | null;
}

export interface UpdateUserRequest {
  firstName: string;
  lastName: string;
  roleId: number;
  managerId?: number | null;
  financeReviewerId?: number | null;
  departmentId?: number | null;
  jobTitle?: string | null;
  employeeCode?: string | null;
}

export interface ReassignReportsRequest {
  targetUserId: number;
  assignmentType: 'Manager' | 'Finance';
}

export interface UserDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  roleId: number;
  roleName: string;
  roleType: RoleType;
  statusType: StatusType;
  creationTs: string;
  managerId?: number | null;
  managerName?: string | null;
  financeReviewerId?: number | null;
  financeReviewerName?: string | null;
  departmentId?: number | null;
  departmentName?: string | null;
  jobTitle?: string | null;
  employeeCode?: string | null;
  directReportsCount: number;
  financeManagedCount: number;
}

export interface RoleDto {
  id: number;
  name: string;
  roleType: RoleType;
  priority: number;
}

export interface ApproverOptionDto {
  id: number;
  fullName: string;
  email: string;
  roleType: RoleType;
  roleName: string;
  departmentName?: string | null;
  jobTitle?: string | null;
}

export interface OrgHierarchyNodeDto {
  id: number;
  fullName: string;
  email: string;
  roleName: string;
  roleType: RoleType;
  jobTitle?: string | null;
  departmentName?: string | null;
  statusType: StatusType;
  managerId?: number | null;
  financeReviewerId?: number | null;
  children: OrgHierarchyNodeDto[];
}

export interface OrgHierarchyResponse {
  roots: OrgHierarchyNodeDto[];
  unassignedEmployees: UserDto[];
  unassignedManagers: UserDto[];
}

export interface DepartmentDto {
  id: number;
  name: string;
  code?: string | null;
  description?: string | null;
  defaultFinanceUserId?: number | null;
  defaultFinanceUserName?: string | null;
  memberCount: number;
  statusType: StatusType;
  creationTs: string;
}

export interface SaveDepartmentRequest {
  name: string;
  code?: string | null;
  description?: string | null;
  defaultFinanceUserId?: number | null;
}
