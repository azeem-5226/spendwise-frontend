import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { useMonth } from '@/context/MonthContext';
import { getApiErrorMessage } from '@/services/api';
import { categoryService, reportService } from '@/services/endpoints';
import { Category, ReportResponse } from '@/types';
import { formatMoney } from '@/utils/currency';
import { formatDate, toInputDate } from '@/utils/dates';

const REPORT_TYPES = [
  { value: 'daily', label: 'Daily Report' },
  { value: 'weekly', label: 'Weekly Report' },
  { value: 'monthly', label: 'Monthly Report' },
  { value: 'yearly', label: 'Yearly Report' },
  { value: 'category', label: 'Category Report' },
  { value: 'income', label: 'Income Report' },
  { value: 'expense', label: 'Expense Report' },
];

export function ReportsPage() {
  const { currency } = useAuth();
  const { month, year } = useMonth();
  const [reportType, setReportType] = useState('monthly');
  const [date, setDate] = useState(toInputDate());
  const [selectedCategory, setSelectedCategory] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<'csv' | 'pdf' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    categoryService.list().then(setCategories).catch(() => {});
  }, []);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reportService.getSummary({
        type: reportType,
        year,
        month,
        date: reportType === 'daily' || reportType === 'weekly' ? date : undefined,
        category: reportType === 'category' && selectedCategory ? selectedCategory : undefined,
      });
      setReport(res);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [reportType, year, month, date, selectedCategory]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const handleExport = async (format: 'csv' | 'pdf') => {
    setExporting(format);
    try {
      await reportService.downloadExport({
        type: reportType,
        format,
        year,
        month,
        date: reportType === 'daily' || reportType === 'weekly' ? date : undefined,
        category: reportType === 'category' && selectedCategory ? selectedCategory : undefined,
      });
      toast.success(`Exported ${format.toUpperCase()} report`);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Reports"
        description="Generate and export your private financial statements in PDF or CSV format."
        actions={
          <>
            <Button
              variant="outline"
              disabled={exporting !== null}
              onClick={() => void handleExport('csv')}
            >
              <FileSpreadsheet className="h-4 w-4" />
              {exporting === 'csv' ? 'Exporting CSV...' : 'Export CSV'}
            </Button>
            <Button disabled={exporting !== null} onClick={() => void handleExport('pdf')}>
              <Download className="h-4 w-4" />
              {exporting === 'pdf' ? 'Generating PDF...' : 'Export PDF'}
            </Button>
          </>
        }
      />

      <Card>
        <CardContent className="p-4 grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Report Type</Label>
            <select
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
            >
              {REPORT_TYPES.map((rt) => (
                <option key={rt.value} value={rt.value}>
                  {rt.label}
                </option>
              ))}
            </select>
          </div>

          {reportType === 'daily' || reportType === 'weekly' ? (
            <div className="space-y-1.5">
              <Label>Reference Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          ) : null}

          {reportType === 'category' ? (
            <div className="space-y-1.5">
              <Label>Category</Label>
              <select
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                {Array.from(new Set(categories.map((c) => c.name))).map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {loading ? (
        <Skeleton className="h-80 rounded-xl" />
      ) : error || !report ? (
        <ErrorState message={error || 'Unable to generate report'} onRetry={loadReport} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Total Income</p>
                <p className="mt-1 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {formatMoney(report.summary.totalIncome, currency)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Total Expenses</p>
                <p className="mt-1 text-xl font-bold font-mono text-orange-600 dark:text-orange-400">
                  {formatMoney(report.summary.totalExpense, currency)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Net Balance</p>
                <p className="mt-1 text-xl font-bold font-mono">
                  {formatMoney(report.summary.netBalance, currency)}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Transactions</p>
                <p className="mt-1 text-xl font-bold font-mono">{report.summary.transactionCount}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{report.meta.title}</CardTitle>
              <CardDescription>{report.meta.subtitle}</CardDescription>
            </CardHeader>
            <CardContent>
              {report.transactions.length === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="No records in this report period"
                  description="Select another period or add transactions to populate this report."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="py-2.5 text-left">Date</th>
                        <th className="py-2.5 text-left">Description</th>
                        <th className="py-2.5 text-left">Category</th>
                        <th className="py-2.5 text-left">Type</th>
                        <th className="py-2.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {report.transactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-2.5 text-muted-foreground">{formatDate(tx.date)}</td>
                          <td className="py-2.5 font-medium">{tx.description}</td>
                          <td className="py-2.5">
                            <Badge variant="secondary">{tx.category}</Badge>
                          </td>
                          <td className="py-2.5 capitalize">{tx.type}</td>
                          <td className="py-2.5 text-right font-mono font-semibold">
                            {formatMoney(tx.amount, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
