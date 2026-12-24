import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Edit,
  Eye,
  Paperclip,
  Plus,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { TransactionForm } from '@/components/forms/TransactionForm';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/services/api';
import { categoryService, transactionService } from '@/services/endpoints';
import { Category, Pagination, Transaction } from '@/types';
import { formatMoney } from '@/utils/currency';
import { formatDate } from '@/utils/dates';

export function TransactionsPage() {
  const { currency } = useAuth();
  const [searchParams] = useSearchParams();

  const [items, setItems] = useState<Transaction[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'amountPaise' | 'category'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [viewingTx, setViewingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);

  useEffect(() => {
    categoryService.list().then(setCategories).catch(() => {});
  }, []);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await transactionService.list({
        search: search.trim() || undefined,
        type: typeFilter === 'all' ? undefined : (typeFilter as 'expense' | 'income'),
        category: categoryFilter === 'all' ? undefined : categoryFilter,
        paymentMethod: paymentFilter === 'all' ? undefined : paymentFilter,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        sortBy,
        sortOrder,
        page,
        limit: 15,
      });
      setItems(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, categoryFilter, paymentFilter, startDate, endDate, sortBy, sortOrder, page]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const handleViewDetails = async (tx: Transaction) => {
    setViewingTx(tx);
    if (receiptUrl) {
      URL.revokeObjectURL(receiptUrl);
      setReceiptUrl(null);
    }
    if (tx.hasReceipt) {
      try {
        const url = await transactionService.fetchReceiptBlobUrl(tx.id);
        setReceiptUrl(url);
      } catch {
        // Ignore preview error
      }
    }
  };

  const handleDelete = async () => {
    if (!deletingTx) return;
    setDeleting(true);
    try {
      await transactionService.remove(deletingTx.id);
      toast.success('Transaction deleted');
      setDeletingTx(null);
      await loadTransactions();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const toggleSort = (col: 'date' | 'amountPaise' | 'category') => {
    if (sortBy === col) {
      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortOrder('desc');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transaction History"
        description="Search, filter, sort, and manage all your personal expenses and income."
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

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative sm:col-span-2 lg:col-span-3">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search description, category, notes..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-8"
            />
          </div>

          <div className="lg:col-span-2">
            <Select
              value={typeFilter}
              onValueChange={(v) => {
                setTypeFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="expense">Expenses</SelectItem>
                <SelectItem value="income">Income</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="lg:col-span-2">
            <Select
              value={categoryFilter}
              onValueChange={(v) => {
                setCategoryFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {Array.from(new Set(categories.map((c) => c.name))).map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="lg:col-span-2">
            <Select
              value={paymentFilter}
              onValueChange={(v) => {
                setPaymentFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Payment Method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Methods</SelectItem>
                {['UPI', 'Cash', 'Debit Card', 'Credit Card', 'Net Banking', 'Bank Transfer', 'Wallet', 'Auto Debit', 'Other'].map(
                  (pm) => (
                    <SelectItem key={pm} value={pm}>
                      {pm}
                    </SelectItem>
                  )
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2 sm:col-span-2 lg:col-span-3 min-w-0">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="min-w-0 flex-1"
              title="From date"
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="min-w-0 flex-1"
              title="To date"
            />
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadTransactions} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No matching transactions"
          description="Try adjusting your filters or record your first expense or income."
          action={
            <Button asChild>
              <Link to="/expenses/new">Record Expense</Link>
            </Button>
          }
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 hover:text-foreground"
                      onClick={() => toggleSort('date')}
                    >
                      Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">Description</th>
                  <th className="px-4 py-3 text-left">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 hover:text-foreground"
                      onClick={() => toggleSort('category')}
                    >
                      Category <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-left">Payment Method</th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 hover:text-foreground ml-auto"
                      onClick={() => toggleSort('amountPaise')}
                    >
                      Amount <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((tx) => (
                  <tr key={tx.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                      {formatDate(tx.date)}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      <div className="flex items-center gap-2">
                        <span className="truncate max-w-[240px]">{tx.description}</span>
                        {tx.hasReceipt ? (
                          <Paperclip className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        ) : null}
                        {tx.isRefund ? (
                          <Badge variant="warning" className="text-[10px]">
                            Refund
                          </Badge>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{tx.category}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={tx.type === 'income' ? 'success' : 'outline'}>
                        {tx.type}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{tx.paymentMethod}</td>
                    <td
                      className={`px-4 py-3 text-right font-mono font-semibold whitespace-nowrap ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-foreground'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatMoney(tx.amount, currency)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => void handleViewDetails(tx)}
                          title="View details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditingTx(tx)}
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeletingTx(tx)}
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t px-4 py-3 text-xs text-muted-foreground">
            <span>
              Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} records)
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Edit Transaction Dialog */}
      <Dialog open={Boolean(editingTx)} onOpenChange={(open) => !open && setEditingTx(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Transaction</DialogTitle>
            <DialogDescription>
              Updates automatically recalculate your monthly totals and budget progress.
            </DialogDescription>
          </DialogHeader>
          {editingTx ? (
            <TransactionForm
              type={editingTx.type}
              initialData={editingTx}
              onSuccess={() => {
                setEditingTx(null);
                void loadTransactions();
              }}
              onCancel={() => setEditingTx(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Details Dialog */}
      <Dialog open={Boolean(viewingTx)} onOpenChange={(open) => !open && setViewingTx(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{viewingTx?.description}</DialogTitle>
            <DialogDescription>
              {viewingTx ? `${viewingTx.category} • ${formatDate(viewingTx.date)}` : ''}
            </DialogDescription>
          </DialogHeader>
          {viewingTx ? (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/50 p-3">
                <div>
                  <p className="text-xs text-muted-foreground">Amount</p>
                  <p className="font-mono font-bold text-base">
                    {formatMoney(viewingTx.amount, currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Payment Method</p>
                  <p className="font-medium">{viewingTx.paymentMethod}</p>
                </div>
              </div>
              {viewingTx.notes ? (
                <div>
                  <p className="text-xs text-muted-foreground">Notes</p>
                  <p className="mt-0.5">{viewingTx.notes}</p>
                </div>
              ) : null}
              {viewingTx.hasReceipt ? (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Receipt: {viewingTx.receipt?.originalName}
                  </p>
                  {receiptUrl ? (
                    viewingTx.receipt?.mimeType === 'application/pdf' ? (
                      <a
                        href={receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary underline text-xs"
                      >
                        Open PDF Receipt
                      </a>
                    ) : (
                      <img
                        src={receiptUrl}
                        alt="Transaction receipt"
                        className="max-h-64 rounded-lg border object-contain"
                      />
                    )
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingTx)}
        onOpenChange={(open) => !open && setDeletingTx(null)}
        title="Delete transaction?"
        description={`Are you sure you want to delete "${deletingTx?.description}"? Monthly totals and budget progress will be recalculated.`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
