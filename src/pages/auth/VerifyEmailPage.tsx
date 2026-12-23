import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AuthLayout } from '@/layouts/AuthLayout';
import { getApiErrorMessage } from '@/services/api';
import { authService } from '@/services/endpoints';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
    token ? 'loading' : 'error'
  );
  const [message, setMessage] = useState(
    token ? 'Verifying your email address...' : 'Missing verification token.'
  );

  useEffect(() => {
    if (!token) return;
    authService
      .verifyEmail(token)
      .then(() => {
        setStatus('success');
        setMessage('Your email address has been verified.');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(getApiErrorMessage(err, 'Verification link is invalid or expired.'));
      });
  }, [token]);

  return (
    <AuthLayout title="Email Verification" subtitle="Confirming your SpendWise email address.">
      <div className="rounded-xl border bg-card p-6 text-center space-y-4">
        {status === 'loading' ? (
          <p className="text-sm text-muted-foreground">{message}</p>
        ) : status === 'success' ? (
          <>
            <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
            <p className="text-sm font-medium">{message}</p>
            <Button asChild className="w-full">
              <Link to="/dashboard">Go to Dashboard</Link>
            </Button>
          </>
        ) : (
          <>
            <XCircle className="h-10 w-10 text-destructive mx-auto" />
            <p className="text-sm font-medium text-destructive">{message}</p>
            <Button asChild variant="outline" className="w-full">
              <Link to="/login">Back to Sign In</Link>
            </Button>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
