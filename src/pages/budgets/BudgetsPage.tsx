import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Edit, Plus, Trash2, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/context/AuthContext';
import { useMonth } from '@/context/MonthContext';
import { getApiErrorMessage } from '@/services/api';
import { budgetService, categoryService } from '@/services/endpoints';
import { Budget, Category } from '@/types';
import { formatMoney } from '@/utils/currency';
import { getMonthLabel } from '@/utils/dates';

export function BudgetsPage() {
  const { currency } = useAuth();
  const { month, year } = useMonth();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [totalLimit, setTotalLimit] = useState('');
  const [notes, setNotes] = useState('');
  const [catLimits, setCatLimits] = useState<Array<{ category: string; limit: string }>>([]);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Budget | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bList, cats] = await Promise.all([
        budgetService.list(),
        categoryService.list('expense'),
      ]);
      setBudgets(bList);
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

  const currentBudget = budgets.find((b) => b.month === month && b.year === year) || null;

  const openCreate = () => {
    setEditingBudget(null);
    setTotalLimit('30000');
    setNotes('');
    setCatLimits([
      { category: 'Food', limit: '5000' },
      { category: 'Travel', limit: '3000' },
    ]);
    setDialogOpen(true);
  };

  const openEdit = (b: Budget) => {
    setEditingBudget(b);
    setTotalLimit(String(b.totalLimit));
    setNotes(b.notes);
    setCatLimits(
      b.categoryBreakdown.map((c) => ({ category: c.category, limit: String(c.limit) }))
    );
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanCatLimits = catLimits
        .filter((c) => c.category && Number(c.limit) >= 0 && c.limit !== '')
        .map((c) => ({ category: c.category, limit: c.limit }));

      if (editingBudget) {
        await budgetService.update(editingBudget.id, {
          totalLimit,
          categoryLimits: cleanCatLimits,
          notes,
        });
        toast.success('Monthly budget updated');
      } else {
        await budgetService.create({
          month,
          year,
          totalLimit,
          categoryLimits: cleanCatLimits,
          notes,
        });
        toast.success(`Budget created for ${getMonthLabel(year, month)}`);
      }
      setDialogOpen(false);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await budgetService.remove(deleting.id);
      toast.success('Budget deleted');
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monthly Budgets"
        description={`Plan monthly spending limits and category caps for ${getMonthLabel(year, month)}.`}
        actions={
          currentBudget ? (
            <Button onClick={() => openEdit(currentBudget)}>
              <Edit className="h-4 w-4" />
              Edit {getMonthLabel(year, month)} Budget
            </Button>
          ) : (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Set {getMonthLabel(year, month)} Budget
            </Button>
          )
        }
      />

      {loading ? (
        <Skeleton className="h-72 rounded-xl" />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <>
          {currentBudget ? (
            <Card>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle>{getMonthLabel(year, month)} Budget</CardTitle>
                  <CardDescription>
                    Automated alerts trigger at 75%, 90%, and 100% utilization.
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(currentBudget)}>
                    <Edit className="h-4 w-4" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive"
                    onClick={() => setDeleting(currentBudget)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                {currentBudget.utilizationPercent >= 75 ? (
                  <div className="flex items-center gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>
                      Budget utilization is at{' '}
                      <strong>{currentBudget.utilizationPercent.toFixed(1)}%</strong>.
                    </span>
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-lg bg-muted/50 p-4">
                    <p className="text-xs text-muted-foreground">Monthly Budget</p>
                    <p className="mt-1 text-xl font-bold font-mono">
                      {formatMoney(currentBudget.totalLimit, currency)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-4">
                    <p className="text-xs text-muted-foreground">Spent</p>
                    <p className="mt-1 text-xl font-bold font-mono text-orange-600 dark:text-orange-400">
                      {formatMoney(currentBudget.spent, currency)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-4">
                    <p className="text-xs text-muted-foreground">Remaining</p>
                    <p
                      className={`mt-1 text-xl font-bold font-mono ${
                        currentBudget.remaining >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-destructive'
                      }`}
                    >
                      {formatMoney(currentBudget.remaining, currency)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span>Overall Utilization</span>
                    <span>{currentBudget.utilizationPercent.toFixed(1)}%</span>
                  </div>
                  <Progress
                    value={Math.min(100, currentBudget.utilizationPercent)}
                    indicatorClassName={
                      currentBudget.utilizationPercent >= 100
                        ? 'bg-destructive'
                        : currentBudget.utilizationPercent >= 75
                          ? 'bg-amber-500'
                          : 'bg-primary'
                    }
                  />
                </div>

                {currentBudget.categoryBreakdown.length > 0 ? (
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold">Category Budgets</h4>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {currentBudget.categoryBreakdown.map((cb) => (
                        <div key={cb.category} className="rounded-lg border p-3.5 space-y-2">
                          <div className="flex items-center justify-between text-sm font-medium">
                            <span>{cb.category}</span>
                            <Badge
                              variant={
                                cb.utilizationPercent >= 100
                                  ? 'destructive'
                                  : cb.utilizationPercent >= 75
                                    ? 'warning'
                                    : 'success'
                              }
                            >
                              {cb.utilizationPercent.toFixed(0)}%
                            </Badge>
                          </div>
                          <Progress value={Math.min(100, cb.utilizationPercent)} className="h-2" />
                          <div className="flex justify-between text-xs text-muted-foreground font-mono">
                            <span>Spent: {formatMoney(cb.spent, currency)}</span>
                            <span>Limit: {formatMoney(cb.limit, currency)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : (
            <EmptyState
              icon={Wallet}
              title={`No budget set for ${getMonthLabel(year, month)}`}
              description="Create a monthly budget with optional category caps to receive 75%, 90%, and 100% alerts."
              action={
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4" />
                  Create Monthly Budget
                </Button>
              }
            />
          )}

          {/* Budget History */}
          {budgets.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>Monthly Budget History</CardTitle>
                <CardDescription>All configured budgets across months and years</CardDescription>
              </CardHeader>
              <CardContent className="divide-y">
                {budgets.map((b) => (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold">{getMonthLabel(b.year, b.month)}</p>
                      <p className="text-xs text-muted-foreground">
                        Spent {formatMoney(b.spent, currency)} of {formatMoney(b.totalLimit, currency)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge
                        variant={
                          b.utilizationPercent >= 100
                            ? 'destructive'
                            : b.utilizationPercent >= 75
                              ? 'warning'
                              : 'success'
                        }
                      >
                        {b.utilizationPercent.toFixed(1)}% used
                      </Badge>
                      <Button variant="ghost" size="sm" onClick={() => openEdit(b)}>
                        Edit
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </>
      )}

      {/* Create / Edit Budget Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingBudget
                ? `Edit Budget (${getMonthLabel(editingBudget.year, editingBudget.month)})`
                : `Set Budget (${getMonthLabel(year, month)})`}
            </DialogTitle>
            <DialogDescription>
              Configure your total monthly cap and optional per-category limits.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Total Monthly Budget Limit</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={totalLimit}
                onChange={(e) => setTotalLimit(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Category Limits (Optional)</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setCatLimits((prev) => [
                      ...prev,
                      { category: categories[0]?.name || 'Other', limit: '0' },
                    ])
                  }
                >
                  + Add Category
                </Button>
              </div>
              {catLimits.map((cl, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <select
                    className="h-10 flex-1 rounded-lg border border-input bg-background px-3 text-sm"
                    value={cl.category}
                    onChange={(e) => {
                      const next = [...catLimits];
                      next[idx].category = e.target.value;
                      setCatLimits(next);
                    }}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-32"
                    value={cl.limit}
                    onChange={(e) => {
                      const next = [...catLimits];
                      next[idx].limit = e.target.value;
                      setCatLimits(next);
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setCatLimits((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <Label>Notes (Optional)</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Budget'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete budget?"
        description="Deleting this budget removes the monthly limit without deleting your transactions."
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
