import { ExpenseStatus } from './expense.models';

export interface ApprovalQueueItemDto {
  id: number;
  submittedByName: string;
  submittedByEmail: string;
  categoryName: string;
  categoryMaxAmount: number | null;
  title: string;
  merchant: string;
  amount: number;
  currency: string;
  expenseDate: string;
  description: string | null;
  overLimitReason: string | null;
  status: ExpenseStatus;
  hasReceipt: boolean;
  receiptFileName: string | null;
  creationTs: string;
}

export interface ApprovalDecisionRequest {
  comment: string | null;
}

export interface AuditLogDto {
  id: number;
  action: string;
  actorName: string;
  fromStatus: ExpenseStatus;
  toStatus: ExpenseStatus;
  comment: string | null;
  timestampUtc: string;
}
