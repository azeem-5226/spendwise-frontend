import { SupportedCurrency } from '../utils/currency';

export interface User {
  id: string;
  fullName: string;
  email: string;
  isEmailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface UserSettings {
  currency: SupportedCurrency;
  theme: 'light' | 'dark' | 'system';
  timezone: string;
  emailNotifications: boolean;
  budgetAlerts: boolean;
  recurringReminders: boolean;
  monthlySummaryEmail: boolean;
}

export interface ActiveSession {
  id: string;
  userAgent: string;
  ipAddress: string;
  rememberMe: boolean;
  createdAt: string;
  expiresAt: string;
}

export type TransactionType = 'expense' | 'income';

export type PaymentMethod =
  | 'UPI'
  | 'Cash'
  | 'Debit Card'
  | 'Credit Card'
  | 'Net Banking'
  | 'Bank Transfer'
  | 'Wallet'
  | 'Auto Debit'
  | 'Other';

export interface Transaction {
  id: string;
  type: TransactionType;
  amountPaise: number;
  amount: number;
  category: string;
  description: string;
  date: string;
  paymentMethod: PaymentMethod;
  notes: string;
  isRefund: boolean;
  status: 'active' | 'void';
  hasReceipt: boolean;
  receipt: {
    originalName: string;
    mimeType: string;
    size: number;
  } | null;
  recurringId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
  isDefault: boolean;
  isArchived: boolean;
}

export interface CategoryBudgetProgress {
  category: string;
  limitPaise: number;
  limit: number;
  spentPaise: number;
  spent: number;
  remainingPaise: number;
  remaining: number;
  utilizationPercent: number;
}

export interface Budget {
  id: string;
  month: number;
  year: number;
  totalLimitPaise: number;
  totalLimit: number;
  spentPaise: number;
  spent: number;
  remainingPaise: number;
  remaining: number;
  utilizationPercent: number;
  triggeredAlerts: number[];
  categoryBreakdown: CategoryBudgetProgress[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardData {
  period: { year: number; month: number };
  summary: {
    monthlyIncomePaise: number;
    monthlyIncome: number;
    monthlyBudgetPaise: number;
    monthlyBudget: number;
    totalExpensesPaise: number;
    totalExpenses: number;
    remainingBudgetPaise: number;
    remainingBudget: number;
    netCashFlowPaise: number;
    netCashFlow: number;
    remainingBalancePaise: number;
    remainingBalance: number;
    totalSavingsPaise: number;
    totalSavings: number;
    budgetUsedPercent: number;
    hasBudget: boolean;
  };
  recentTransactions: Transaction[];
  categoryBreakdown: Array<{
    category: string;
    amountPaise: number;
    amount: number;
    count: number;
    percent: number;
  }>;
  dailySpending: Array<{
    day: number;
    label: string;
    amountPaise: number;
    amount: number;
  }>;
  incomeVsExpense: Array<{
    label: string;
    year: number;
    month: number;
    incomePaise: number;
    income: number;
    expensePaise: number;
    expense: number;
  }>;
  budgetProgress: {
    id: string;
    totalLimit: number;
    spent: number;
    remaining: number;
    utilizationPercent: number;
    categoryLimits: Array<{
      category: string;
      limit: number;
      spent: number;
      utilizationPercent: number;
    }>;
  } | null;
}

export interface MonthlyAnalyticsData extends DashboardData {
  weeklyExpenses: Array<{ week: string; amount: number }>;
  savingsGrowth: Array<{ label: string; monthlyNet: number; cumulative: number }>;
  insights: {
    highestSpendingCategory: { category: string; amount: number; percent: number } | null;
    averageDailySpending: number;
    totalMonthlySavings: number;
    previousMonthExpense: number;
    previousMonthIncome: number;
    expenseDifference: number;
    expenseChangePercent: number;
    expectedMonthEndBalance: number;
    mostExpensiveDay: { day: number; amount: number } | null;
    budgetUtilizationPercent: number;
  };
}

export interface YearlyAnalyticsData {
  year: number;
  totals: {
    totalIncome: number;
    totalExpense: number;
    netSavings: number;
  };
  months: Array<{
    month: number;
    label: string;
    income: number;
    expense: number;
    budget: number;
    netSavings: number;
  }>;
  categories: Array<{
    category: string;
    amount: number;
    percent: number;
  }>;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  progressPercent: number;
  remainingAmount: number;
  targetDate: string | null;
  description: string;
  status: 'active' | 'completed';
  completedAt: string | null;
  contributions: Array<{
    id: string;
    amount: number;
    note: string;
    date: string;
  }>;
  createdAt: string;
}

export interface RecurringPayment {
  id: string;
  title: string;
  type: TransactionType;
  amount: number;
  category: string;
  paymentMethod: PaymentMethod;
  frequency: 'daily' | 'weekly' | 'monthly';
  startDate: string;
  endDate: string | null;
  nextPaymentDate: string;
  lastGeneratedDate: string | null;
  status: 'active' | 'paused' | 'completed';
  notes: string;
}

export interface AppNotification {
  id: string;
  type: 'budget_alert' | 'recurring_reminder' | 'monthly_summary' | 'savings_goal' | 'system';
  title: string;
  message: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface ReportResponse {
  meta: {
    title: string;
    subtitle: string;
    type: string;
    currency: SupportedCurrency;
    periodStart: string;
    periodEnd: string;
  };
  summary: {
    totalIncome: number;
    totalExpense: number;
    netBalance: number;
    transactionCount: number;
  };
  categoryTotals: Array<{
    category: string;
    type: string;
    total: number;
  }>;
  transactions: Transaction[];
}
