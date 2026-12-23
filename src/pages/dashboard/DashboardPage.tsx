import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  PiggyBank,
  Plus,
  Receipt,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CategoryPieChart,
  DailySpendingChart,
  IncomeVsExpenseChart,
} from '@/components/charts/FinanceCharts';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { useMonth } from '@/context/MonthContext';
import { getApiErrorMessage } from '@/services/api';
import { analyticsService } from '@/services/endpoints';
import { DashboardData } from '@/types';
import { formatMoney } from '@/utils/currency';
import { formatDate, getMonthLabel } from '@/utils/dates';

export function DashboardPage() {
  const { currency } = useAuth();
  const { month, year } = useMonth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await analyticsService.dashboard(month, year);
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard'));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error || 'Unable to load dashboard'} onRetry={loadDashboard} />;
  }

  const { summary } = data;
  const kpiCards = [
    {
      label: 'Monthly Income',
      value: formatMoney(summary.monthlyIncome, currency),
      sub: 'Total earned this month',
      icon: ArrowDownRight,
      tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
    },
    {
      label: 'Monthly Budget',
      value: summary.hasBudget ? formatMoney(summary.monthlyBudget, currency) : 'Not set',
      sub: summary.hasBudget ? 'Active monthly spending cap' : 'Configure in Monthly Budgets',
      icon: Wallet,
      tone: 'text-blue-600 dark:text-blue-400 bg-blue-500/10',
    },
    {
      label: 'Total Expenses',
      value: formatMoney(summary.totalExpenses, currency),
      sub: `Net cash flow: ${formatMoney(summary.netCashFlow, currency)}`,
      icon: ArrowUpRight,
      tone: 'text-orange-600 dark:text-orange-400 bg-orange-500/10',
    },
    {
      label: 'Remaining Balance',
      value: formatMoney(summary.remainingBalance, currency),
      sub: summary.hasBudget ? 'Remaining monthly budget' : 'Monthly income minus expenses',
      icon: TrendingUp,
      tone:
        summary.remainingBalance >= 0
          ? 'text-teal-600 dark:text-teal-400 bg-teal-500/10'
          : 'text-destructive bg-destructive/10',
    },
    {
      label: 'Total Savings',
      value: formatMoney(summary.totalSavings, currency),
      sub: 'Cumulative across savings goals',
      icon: PiggyBank,
      tone: 'text-violet-600 dark:text-violet-400 bg-violet-500/10',
    },
    {
      label: 'Budget Used',
      value: `${summary.budgetUsedPercent.toFixed(1)}%`,
      sub: summary.hasBudget ? 'Of monthly budget limit' : 'Set a budget to track %',
      icon: BarChart3,
      tone:
        summary.budgetUsedPercent >= 90
          ? 'text-destructive bg-destructive/10'
          : summary.budgetUsedPercent >= 75
            ? 'text-amber-600 bg-amber-500/10'
            : 'text-emerald-600 bg-emerald-500/10',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Overview"
        description={`Real-time summary for ${getMonthLabel(year, month)}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/income">
                <Plus className="h-4 w-4" />
                Add Income
              </Link>
            </Button>
            <Button asChild>
              <Link to="/expenses/new">
                <Plus className="h-4 w-4" />
                Add Expense
              </Link>
            </Button>
          </>
        }
      />

      {/* 6 Financial Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {kpi.label}
                    </p>
                    <p className="mt-2 text-2xl font-bold tracking-tight font-mono">{kpi.value}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
                  </div>
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${kpi.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Budget Progress Bar */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div>
            <CardTitle>Monthly Budget Progress</CardTitle>
            <CardDescription>
              {data.budgetProgress
                ? `${formatMoney(data.budgetProgress.spent, currency)} spent of ${formatMoney(data.budgetProgress.totalLimit, currency)}`
                : 'No monthly budget configured for this period yet'}
            </CardDescription>
          </div>
          <Button asChild size="sm" variant="outline">
            <Link to="/budgets">{data.budgetProgress ? 'Manage Budget' : 'Set Budget'}</Link>
          </Button>
        </CardHeader>
        {data.budgetProgress ? (
          <CardContent className="space-y-4">
            <Progress
              value={Math.min(100, data.budgetProgress.utilizationPercent)}
              indicatorClassName={
                data.budgetProgress.utilizationPercent >= 100
                  ? 'bg-destructive'
                  : data.budgetProgress.utilizationPercent >= 75
                    ? 'bg-amber-500'
                    : 'bg-primary'
              }
            />
            {data.budgetProgress.categoryLimits.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-1">
                {data.budgetProgress.categoryLimits.map((cl) => (
                  <div key={cl.category} className="rounded-lg border p-3 text-xs space-y-1.5">
                    <div className="flex justify-between font-medium">
                      <span>{cl.category}</span>
                      <span>{cl.utilizationPercent.toFixed(0)}%</span>
                    </div>
                    <Progress value={Math.min(100, cl.utilizationPercent)} className="h-1.5" />
                    <p className="text-muted-foreground">
                      {formatMoney(cl.spent, currency)} / {formatMoney(cl.limit, currency)}
                    </p>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        ) : null}
      </Card>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Income vs Expenses (Last 6 Months)</CardTitle>
            <CardDescription>Monthly cash flow comparison</CardDescription>
          </CardHeader>
          <CardContent>
            <IncomeVsExpenseChart data={data.incomeVsExpense} currency={currency} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Category Breakdown</CardTitle>
            <CardDescription>Expense distribution for {getMonthLabel(year, month)}</CardDescription>
          </CardHeader>
          <CardContent>
            {data.categoryBreakdown.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No expenses recorded"
                description="Add an expense to see your category breakdown."
              />
            ) : (
              <CategoryPieChart data={data.categoryBreakdown} currency={currency} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Daily Spending Trend</CardTitle>
            <CardDescription>Day-by-day expense activity for {getMonthLabel(year, month)}</CardDescription>
          </CardHeader>
          <CardContent>
            <DailySpendingChart data={data.dailySpending} currency={currency} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Latest activity this month</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/transactions">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {data.recentTransactions.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="No transactions yet"
                description="Your recent income and expenses will appear here."
              />
            ) : (
              <div className="space-y-3">
                {data.recentTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{tx.description}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <Badge variant="secondary" className="text-[10px]">
                          {tx.category}
                        </Badge>
                        <span>{formatDate(tx.date)}</span>
                      </div>
                    </div>
                    <span
                      className={`font-mono font-semibold whitespace-nowrap ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-foreground'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatMoney(tx.amount, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
