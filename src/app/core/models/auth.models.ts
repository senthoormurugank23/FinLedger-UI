export interface RegisterTenantRequest {
  companyName: string;
  countryCode: string;
  defaultCurrency: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface PageAccessDto {
  code: string;
  name: string;
  route: string;
  icon: string;
  displayOrder: number;
  controls: string[];
}

export interface AuthResponse {
  token: string;
  userId: number;
  tenantId: number;
  tenantName: string;
  countryCode?: string;
  currency: string;
  fullName: string;
  email: string;
  role: string;
  userCreatedAt?: string;
  tenantCreatedAt?: string;
  pages: PageAccessDto[];
}
