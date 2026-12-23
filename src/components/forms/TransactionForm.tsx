import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { getApiErrorMessage } from '@/services/api';
import { categoryService, transactionService } from '@/services/endpoints';
import { Category, PaymentMethod, Transaction, TransactionType } from '@/types';
import { toInputDate } from '@/utils/dates';

const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Cash',
  'Debit Card',
  'Credit Card',
  'Net Banking',
  'Bank Transfer',
  'Wallet',
  'Auto Debit',
  'Other',
];

const formSchema = z.object({
  amount: z
    .string()
    .trim()
    .refine((v) => /^\d+(\.\d{1,2})?$/.test(v) && Number(v) > 0, {
      message: 'Enter a positive amount with up to 2 decimals',
    }),
  category: z.string().min(1, 'Select a category'),
  description: z.string().trim().min(1, 'Description is required').max(200),
  date: z.string().min(1, 'Date is required'),
  paymentMethod: z.enum([
    'UPI',
    'Cash',
    'Debit Card',
    'Credit Card',
    'Net Banking',
    'Bank Transfer',
    'Wallet',
    'Auto Debit',
    'Other',
  ]),
  notes: z.string().max(1000).optional(),
  isRefund: z.boolean().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface TransactionFormProps {
  type: TransactionType;
  initialData?: Transaction;
  onSuccess: (tx: Transaction) => void;
  onCancel?: () => void;
}

export function TransactionForm({
  type,
  initialData,
  onSuccess,
  onCancel,
}: TransactionFormProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: initialData ? String(initialData.amount) : '',
      category: initialData?.category ?? '',
      description: initialData?.description ?? '',
      date: initialData ? toInputDate(initialData.date) : toInputDate(),
      paymentMethod: initialData?.paymentMethod ?? (type === 'income' ? 'Bank Transfer' : 'UPI'),
      notes: initialData?.notes ?? '',
      isRefund: initialData?.isRefund ?? false,
    },
  });

  useEffect(() => {
    categoryService
      .list(type)
      .then((cats) => {
        setCategories(cats);
        if (!initialData && cats.length > 0) {
          setValue('category', cats[0].name);
        }
      })
      .catch(() => {});
  }, [type, initialData, setValue]);

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      let saved: Transaction;
      if (initialData) {
        saved = await transactionService.update(initialData.id, {
          type,
          amount: values.amount,
          category: values.category,
          description: values.description,
          date: values.date,
          paymentMethod: values.paymentMethod,
          notes: values.notes ?? '',
          isRefund: Boolean(values.isRefund),
        });
        toast.success(`${type === 'income' ? 'Income' : 'Expense'} updated`);
      } else {
        saved = await transactionService.create({
          type,
          amount: values.amount,
          category: values.category,
          description: values.description,
          date: values.date,
          paymentMethod: values.paymentMethod,
          notes: values.notes ?? '',
          isRefund: Boolean(values.isRefund),
          receiptFile,
        });
        toast.success(`${type === 'income' ? 'Income' : 'Expense'} recorded`);
      }
      onSuccess(saved);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="amount">Amount</Label>
          <Input id="amount" placeholder="e.g. 500.00" inputMode="decimal" {...register('amount')} />
          {errors.amount ? <p className="text-xs text-destructive">{errors.amount.message}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label>{type === 'income' ? 'Income Source' : 'Category'}</Label>
          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.name}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.category ? (
            <p className="text-xs text-destructive">{errors.category.message}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Description</Label>
        <Input
          id="description"
          placeholder={type === 'income' ? 'e.g. Monthly Salary' : 'e.g. Team Lunch'}
          {...register('description')}
        />
        {errors.description ? (
          <p className="text-xs text-destructive">{errors.description.message}</p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="date">Transaction Date</Label>
          <Input id="date" type="date" {...register('date')} />
          {errors.date ? <p className="text-xs text-destructive">{errors.date.message}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label>Payment Method</Label>
          <Controller
            control={control}
            name="paymentMethod"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((pm) => (
                    <SelectItem key={pm} value={pm}>
                      {pm}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Notes (Optional)</Label>
        <Textarea id="notes" placeholder="Additional context or reference..." {...register('notes')} />
      </div>

      {!initialData ? (
        <div className="space-y-1.5">
          <Label htmlFor="receipt">Receipt Attachment (Optional — PNG, JPG, WebP, PDF up to 5MB)</Label>
          <Input
            id="receipt"
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf"
            onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
          />
        </div>
      ) : null}

      <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
        <input type="checkbox" className="h-4 w-4 rounded border-input" {...register('isRefund')} />
        <span>Mark as refund / transaction reversal</span>
      </label>

      <div className="flex justify-end gap-2 pt-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={submitting}>
          {submitting
            ? 'Saving...'
            : initialData
              ? 'Save Changes'
              : type === 'income'
                ? 'Add Income'
                : 'Add Expense'}
        </Button>
      </div>
    </form>
  );
}
