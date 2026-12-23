import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/common/PageHeader';
import { TransactionForm } from '@/components/forms/TransactionForm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function AddExpensePage() {
  const navigate = useNavigate();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader
        title="Add Expense"
        description="Record a new purchase or bill payment with optional receipt attachment."
      />
      <Card>
        <CardHeader>
          <CardTitle>Expense Details</CardTitle>
          <CardDescription>
            This expense will immediately update your monthly budget utilization.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TransactionForm
            type="expense"
            onSuccess={() => navigate('/transactions')}
            onCancel={() => navigate('/transactions')}
          />
        </CardContent>
      </Card>
    </div>
  );
}
