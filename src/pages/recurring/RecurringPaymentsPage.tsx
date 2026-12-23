import { useCallback, useEffect, useState } from 'react';
import { Pause, Play, Plus, RefreshCw, Repeat, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { getApiErrorMessage } from '@/services/api';
import { categoryService, recurringService } from '@/services/endpoints';
import { Category, PaymentMethod, RecurringPayment, TransactionType } from '@/types';
import { formatMoney } from '@/utils/currency';
import { formatDate, toInputDate } from '@/utils/dates';

export function RecurringPaymentsPage() {
  const { currency } = useAuth();
  const [items, setItems] = useState<RecurringPayment[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Rent');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [startDate, setStartDate] = useState(toInputDate());
  const [endDate, setEndDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Auto Debit');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<RecurringPayment | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [recs, cats] = await Promise.all([
        recurringService.list(),
        categoryService.list(),
      ]);
      setItems(recs);
      setCategories(cats);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await recurringService.create({
        title,
        type,
        amount,
        category,
        paymentMethod,
        frequency,
        startDate,
        endDate: endDate || null,
      });
      toast.success('Recurring payment scheduled');
      setOpen(false);
      setTitle('');
      setAmount('');
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePause = async (item: RecurringPayment) => {
    try {
      await recurringService.togglePause(item.id);
      toast.success(item.status === 'paused' ? 'Recurring payment resumed' : 'Recurring payment paused');
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleProcessDue = async () => {
    setBusy(true);
    try {
      const res = await recurringService.processDue();
      toast.success(
        res.generatedCount > 0
          ? `Generated ${res.generatedCount} due transaction(s)`
          : 'All due recurring payments are already up to date'
      );
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await recurringService.remove(deleting.id);
      toast.success('Recurring schedule deleted');
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const filteredCats = categories.filter((c) => c.type === type);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recurring Payments"
        description="Automate Rent, Internet, Electricity, and Subscriptions with idempotent execution."
        actions={
          <>
            <Button variant="outline" onClick={handleProcessDue} disabled={busy}>
              <RefreshCw className="h-4 w-4" />
              Run Due Payments
            </Button>
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Recurring
            </Button>
          </>
        }
      />

      {loading ? (
        <Skeleton className="h-64 rounded-xl" />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No recurring payments configured"
          description="Set up automated schedules for rent, broadband, utilities, or recurring income."
          action={
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4" />
              Schedule Recurring Payment
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-5 flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{item.title}</h3>
                    <Badge
                      variant={
                        item.status === 'active'
                          ? 'success'
                          : item.status === 'paused'
                            ? 'warning'
                            : 'secondary'
                      }
                    >
                      {item.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {item.category} • <span className="capitalize">{item.frequency}</span> • Next:{' '}
                    {formatDate(item.nextPaymentDate)}
                  </p>
                  <p className="font-mono text-lg font-bold">
                    {formatMoney(item.amount, currency)}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  {item.status !== 'completed' ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => void handleTogglePause(item)}
                      title={item.status === 'paused' ? 'Resume' : 'Pause'}
                    >
                      {item.status === 'paused' ? (
                        <Play className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Pause className="h-4 w-4 text-amber-500" />
                      )}
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive"
                    onClick={() => setDeleting(item)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Recurring Payment</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Apartment Rent"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <select
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  value={type}
                  onChange={(e) => {
                    const nextType = e.target.value as TransactionType;
                    setType(nextType);
                    const first = categories.find((c) => c.type === nextType);
                    if (first) setCategory(first.name);
                  }}
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Amount</Label>
                <Input
                  type="number"
                  min="1"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <select
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {filteredCats.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Frequency</Label>
                <select
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as 'daily' | 'weekly' | 'monthly')}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>End Date (Optional)</Label>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Payment Method</Label>
              <select
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                {['Auto Debit', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Bank Transfer'].map(
                  (m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? 'Saving...' : 'Schedule'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete recurring schedule?"
        description={`Stop and remove "${deleting?.title}"? Previously generated transactions are preserved.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
