export interface CategorySpendDto {
  categoryName: string;
  totalAmount: number;
  count: number;
}

export interface MonthlySpendDto {
  monthLabel: string;
  totalAmount: number;
  count: number;
}

export interface DashboardSummaryDto {
  currency: string;
  totalExpensesCount: number;
  pendingApprovalsCount: number;
  approvedSpend: number;
  reimbursedSpend: number;
  spendByCategory: CategorySpendDto[];
  monthlySpend: MonthlySpendDto[];
}
