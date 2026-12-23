import { useCallback, useEffect, useState } from 'react';
import { BarChart3, TrendingDown, TrendingUp } from 'lucide-react';
import {
  CategoryPieChart,
  DailySpendingChart,
  IncomeVsExpenseChart,
  SavingsGrowthChart,
  WeeklyExpenseChart,
  YearlyOverviewChart,
} from '@/components/charts/FinanceCharts';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/context/AuthContext';
import { useMonth } from '@/context/MonthContext';
import { getApiErrorMessage } from '@/services/api';
import { analyticsService } from '@/services/endpoints';
import { MonthlyAnalyticsData, YearlyAnalyticsData } from '@/types';
import { formatMoney } from '@/utils/currency';
import { getMonthLabel } from '@/utils/dates';

export function AnalyticsPage() {
  const { currency } = useAuth();
  const { month, year } = useMonth();
  const [monthly, setMonthly] = useState<MonthlyAnalyticsData | null>(null);
  const [yearly, setYearly] = useState<YearlyAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, y] = await Promise.all([
        analyticsService.monthly(month, year),
        analyticsService.yearly(year),
      ]);
      setMonthly(m);
      setYearly(y);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  if (error || !monthly || !yearly) {
    return <ErrorState message={error || 'Unable to load analytics'} onRetry={load} />;
  }

  const { insights } = monthly;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Advanced Financial Analytics"
        description={`Deep spending insights and multi-period visualizations for ${getMonthLabel(year, month)}.`}
      />

      {/* 8 Automated Insights */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Highest Spending Category</p>
            <p className="mt-1 text-lg font-bold">
              {insights.highestSpendingCategory ? insights.highestSpendingCategory.category : 'None'}
            </p>
            <p className="text-xs text-muted-foreground font-mono">
              {insights.highestSpendingCategory
                ? `${formatMoney(insights.highestSpendingCategory.amount, currency)} (${insights.highestSpendingCategory.percent.toFixed(1)}%)`
                : 'No expenses yet'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Average Daily Spending</p>
            <p className="mt-1 text-lg font-bold font-mono">
              {formatMoney(insights.averageDailySpending, currency)}
            </p>
            <p className="text-xs text-muted-foreground">Per active day in month</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Monthly Savings (Net)</p>
            <p className="mt-1 text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {formatMoney(insights.totalMonthlySavings, currency)}
            </p>
            <p className="text-xs text-muted-foreground">Income minus expenses</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Previous Month Comparison</p>
            <div className="mt-1 flex items-center gap-1.5">
              {insights.expenseChangePercent > 0 ? (
                <TrendingUp className="h-4 w-4 text-destructive" />
              ) : (
                <TrendingDown className="h-4 w-4 text-emerald-500" />
              )}
              <span className="text-lg font-bold font-mono">
                {insights.expenseChangePercent > 0 ? '+' : ''}
                {insights.expenseChangePercent.toFixed(1)}%
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-mono">
              Prev: {formatMoney(insights.previousMonthExpense, currency)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Expected Month-End Balance</p>
            <p className="mt-1 text-lg font-bold font-mono">
              {formatMoney(insights.expectedMonthEndBalance, currency)}
            </p>
            <p className="text-xs text-muted-foreground">Projected at current run rate</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Most Expensive Day</p>
            <p className="mt-1 text-lg font-bold font-mono">
              {insights.mostExpensiveDay
                ? formatMoney(insights.mostExpensiveDay.amount, currency)
                : '—'}
            </p>
            <p className="text-xs text-muted-foreground">
              {insights.mostExpensiveDay ? `Day ${insights.mostExpensiveDay.day}` : 'No data'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Spending Change</p>
            <p className="mt-1 text-lg font-bold font-mono">
              {insights.expenseDifference >= 0 ? '+' : ''}
              {formatMoney(insights.expenseDifference, currency)}
            </p>
            <p className="text-xs text-muted-foreground">Delta vs previous month</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Budget Utilization</span>
              <span className="font-mono font-semibold">
                {insights.budgetUtilizationPercent.toFixed(1)}%
              </span>
            </div>
            <Progress value={Math.min(100, insights.budgetUtilizationPercent)} />
            <p className="text-xs text-muted-foreground">
              {monthly.summary.hasBudget ? 'Monthly cap progress' : 'No budget set'}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="monthly">
        <TabsList>
          <TabsTrigger value="monthly">Monthly & Weekly</TabsTrigger>
          <TabsTrigger value="yearly">Yearly Overview ({year})</TabsTrigger>
        </TabsList>

        <TabsContent value="monthly" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Daily Expense Chart</CardTitle>
                <CardDescription>Daily spending pattern across {getMonthLabel(year, month)}</CardDescription>
              </CardHeader>
              <CardContent>
                <DailySpendingChart data={monthly.dailySpending} currency={currency} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Weekly Expense Chart</CardTitle>
                <CardDescription>Week-by-week spending totals</CardDescription>
              </CardHeader>
              <CardContent>
                <WeeklyExpenseChart data={monthly.weeklyExpenses} currency={currency} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Income vs Expense Trend</CardTitle>
                <CardDescription>6-month monthly comparison</CardDescription>
              </CardHeader>
              <CardContent>
                <IncomeVsExpenseChart data={monthly.incomeVsExpense} currency={currency} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Category-wise Pie Chart</CardTitle>
                <CardDescription>Share of spending by category</CardDescription>
              </CardHeader>
              <CardContent>
                {monthly.categoryBreakdown.length === 0 ? (
                  <EmptyState
                    icon={BarChart3}
                    title="No category data"
                    description="Record expenses for this month to view category shares."
                  />
                ) : (
                  <CategoryPieChart data={monthly.categoryBreakdown} currency={currency} />
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Savings Growth & Monthly Net Trend</CardTitle>
              <CardDescription>6-month cumulative net cash flow trajectory</CardDescription>
            </CardHeader>
            <CardContent>
              <SavingsGrowthChart data={monthly.savingsGrowth} currency={currency} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="yearly" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">{year} Total Income</p>
                <p className="mt-1 text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {formatMoney(yearly.totals.totalIncome, currency)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">{year} Total Expenses</p>
                <p className="mt-1 text-2xl font-bold font-mono text-orange-600 dark:text-orange-400">
                  {formatMoney(yearly.totals.totalExpense, currency)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">{year} Net Savings</p>
                <p className="mt-1 text-2xl font-bold font-mono">
                  {formatMoney(yearly.totals.netSavings, currency)}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Yearly Income, Expenses & Budget ({year})</CardTitle>
              <CardDescription>12-month financial comparison</CardDescription>
            </CardHeader>
            <CardContent>
              <YearlyOverviewChart data={yearly.months} currency={currency} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
