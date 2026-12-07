import type { Budget, BudgetPayload } from '../types';

export interface BudgetFormInput {
  name: string;
  categoryId: number;
  amount: string;
  month: number;
  year: number;
  validCategoryIds?: number[];
}

export interface BudgetFieldErrors {
  name?: string;
  categoryId?: string;
  amount?: string;
  month?: string;
  year?: string;
}

export function validateBudgetForm(input: BudgetFormInput): {
  errors: BudgetFieldErrors;
  payload: BudgetPayload | null;
} {
  const errors: BudgetFieldErrors = {};

  const trimmedName = (input.name ?? '').trim();
  if (!trimmedName) {
    errors.name = 'Budget Name cannot be empty';
  } else if (trimmedName.length > 100) {
    errors.name = 'Budget Name must be 100 characters or fewer';
  }

  if (
    !Number.isInteger(input.categoryId) ||
    input.categoryId <= 0 ||
    (input.validCategoryIds && !input.validCategoryIds.includes(input.categoryId))
  ) {
    errors.categoryId = 'Please select a valid category';
  }

  const trimmedAmount = (input.amount ?? '').trim();
  const parsedAmount = Number(trimmedAmount);
  if (!trimmedAmount || !Number.isFinite(parsedAmount)) {
    errors.amount = 'Please enter a valid monthly limit amount';
  } else if (parsedAmount <= 0) {
    errors.amount = 'Monthly limit must be greater than zero';
  }

  if (!Number.isInteger(input.month) || input.month < 1 || input.month > 12) {
    errors.month = 'Month must be between 1 and 12';
  }

  if (!Number.isInteger(input.year) || input.year < 2000 || input.year > 2100) {
    errors.year = 'Year must be between 2000 and 2100';
  }

  if (Object.keys(errors).length > 0) {
    return { errors, payload: null };
  }

  return {
    errors: {},
    payload: {
      name: trimmedName,
      categoryId: input.categoryId,
      amount: parsedAmount,
      month: input.month,
      year: input.year,
    },
  };
}

export function normalizeBudgetResponse(raw: unknown): Budget {
  const response: Record<string, unknown> =
    raw !== null && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const amount = Number(response.budgetAmount ?? response.amount ?? 0);
  const spentAmount = Number(response.spentAmount ?? 0);
  const remainingAmount =
    response.remainingAmount !== undefined && response.remainingAmount !== null
      ? Number(response.remainingAmount)
      : Math.max(0, amount - spentAmount);
  const utilizationPercentage =
    response.percentageUsed !== undefined && response.percentageUsed !== null
      ? Number(response.percentageUsed)
      : response.utilizationPercentage !== undefined && response.utilizationPercentage !== null
        ? Number(response.utilizationPercentage)
        : amount > 0
          ? (spentAmount / amount) * 100
          : 0;
  const status = response.status;
  const budgetStatus =
    status === 'OK' || status === 'NORMAL' || status === 'WARNING' || status === 'EXCEEDED'
      ? status
      : 'OK';

  return {
    id: Number(response.budgetId ?? response.id ?? 0),
    userId: Number(response.userId ?? 0),
    categoryId: Number(response.categoryId ?? 0),
    categoryName: typeof response.categoryName === 'string' ? response.categoryName : undefined,
    categoryIcon: typeof response.categoryIcon === 'string' ? response.categoryIcon : undefined,
    categoryColor: typeof response.categoryColor === 'string' ? response.categoryColor : undefined,
    name: String(response.name ?? response.categoryName ?? '').trim(),
    amount,
    budgetMonth: Number(response.month ?? response.budgetMonth ?? new Date().getMonth() + 1),
    budgetYear: Number(response.year ?? response.budgetYear ?? new Date().getFullYear()),
    spentAmount,
    remainingAmount,
    utilizationPercentage,
    status: budgetStatus,
    alertMessage: typeof response.alertMessage === 'string' ? response.alertMessage : undefined,
  };
}
