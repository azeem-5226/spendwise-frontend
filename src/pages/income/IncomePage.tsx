import { useCallback, useEffect, useState } from 'react';
import { ArrowDownCircle, Edit, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { TransactionForm } from '@/components/forms/TransactionForm';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { useMonth } from '@/context/MonthContext';
import { getApiErrorMessage } from '@/services/api';
import { transactionService } from '@/services/endpoints';
import { Transaction } from '@/types';
import { formatMoney } from '@/utils/currency';
import { formatDate, getMonthLabel } from '@/utils/dates';

export function IncomePage() {
  const { currency } = useAuth();
  const { month, year } = useMonth();
  const [items, setItems] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [busy, setBusy] = useState(false);

  const loadIncome = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await transactionService.list({ type: 'income', month, year, limit: 50 });
      setItems(res.items);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    void loadIncome();
  }, [loadIncome]);

  const totalIncome = items.reduce(
    (sum, item) => sum + (item.isRefund ? -item.amount : item.amount),
    0
  );

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await transactionService.remove(deleting.id);
      toast.success('Income record deleted');
      setDeleting(null);
      await loadIncome();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Income Management"
        description={`Track salary, freelance, business, and investment income for ${getMonthLabel(year, month)}.`}
        actions={
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4" />
            Add Income
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardDescription>Total Monthly Income ({getMonthLabel(year, month)})</CardDescription>
          <CardTitle className="text-3xl font-mono text-emerald-600 dark:text-emerald-400">
            {formatMoney(totalIncome, currency)}
          </CardTitle>
        </CardHeader>
      </Card>

      {loading ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadIncome} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ArrowDownCircle}
          title="No income recorded for this month"
          description="Add your monthly salary, freelance payouts, or other income sources."
          action={
            <Button onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4" />
              Add Income
            </Button>
          }
        />
      ) : (
        <Card>
          <CardContent className="p-0 divide-y">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-medium">{item.description}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                    <Badge variant="success">{item.category}</Badge>
                    <span>{formatDate(item.date)}</span>
                    <span>• {item.paymentMethod}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    +{formatMoney(item.amount, currency)}
                  </span>
                  <Button variant="ghost" size="icon" onClick={() => setEditing(item)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    onClick={() => setDeleting(item)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Income</DialogTitle>
          </DialogHeader>
          <TransactionForm
            type="income"
            onSuccess={() => {
              setShowAdd(false);
              void loadIncome();
            }}
            onCancel={() => setShowAdd(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Income</DialogTitle>
          </DialogHeader>
          {editing ? (
            <TransactionForm
              type="income"
              initialData={editing}
              onSuccess={() => {
                setEditing(null);
                void loadIncome();
              }}
              onCancel={() => setEditing(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete income record?"
        description={`Delete "${deleting?.description}"?`}
        confirmLabel="Delete"
        destructive
        loading={busy}
        onConfirm={handleDelete}
      />
    </div>
  );
}
