import { StatusType } from './user.models';

export enum ExpenseStatus {
  Draft = 1,
  PendingManager = 2,
  PendingFinance = 3,
  Approved = 4,
  Rejected = 5,
  Reimbursed = 6,
}

export interface CategoryDto {
  id: number;
  name: string;
  description: string | null;
  maxAmount: number | null;
  statusType: StatusType;
}

export interface SaveCategoryRequest {
  name: string;
  description: string | null;
  maxAmount: number | null;
}

export interface ApprovalPolicyDto {
  id: number;
  name: string;
  managerApprovalLimit: number;
  requireFinanceAboveLimit: boolean;
  maxExpenseAmount: number;
  statusType: StatusType;
}

export interface SaveApprovalPolicyRequest {
  name: string;
  managerApprovalLimit: number;
  requireFinanceAboveLimit: boolean;
  maxExpenseAmount: number;
}

export interface ExpenseDto {
  id: number;
  categoryId: number;
  categoryName: string;
  title: string;
  merchant: string;
  amount: number;
  currency: string;
  expenseDate: string;
  description: string | null;
  status: ExpenseStatus;
  receiptFileName: string | null;
  hasReceipt: boolean;
  rejectionReason: string | null;
  overLimitReason: string | null;
  creationTs: string;
}
