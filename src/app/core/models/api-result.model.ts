import { HttpErrorResponse } from '@angular/common/http';

export interface ApiResult<T> {
  isSuccess: boolean;
  value: T | null;
  failures: string[];
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

// Extract the first API failure message from a typed HttpErrorResponse
export function extractApiError(err: HttpErrorResponse, fallback: string): string {
  const body = err.error as Partial<ApiResult<unknown>> | null;
  return body?.failures?.[0] ?? fallback;
}
