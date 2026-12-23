import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { AuthProvider } from '@/context/AuthContext';
import { MonthProvider } from '@/context/MonthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { AnalyticsPage } from '@/pages/analytics/AnalyticsPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { VerifyEmailPage } from '@/pages/auth/VerifyEmailPage';
import { BudgetsPage } from '@/pages/budgets/BudgetsPage';
import { CategoriesPage } from '@/pages/budgets/CategoriesPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { IncomePage } from '@/pages/income/IncomePage';
import { NotificationsPage } from '@/pages/notifications/NotificationsPage';
import { RecurringPaymentsPage } from '@/pages/recurring/RecurringPaymentsPage';
import { ReportsPage } from '@/pages/reports/ReportsPage';
import { SavingsGoalsPage } from '@/pages/savings/SavingsGoalsPage';
import { SettingsPage } from '@/pages/settings/SettingsPage';
import { AddExpensePage } from '@/pages/transactions/AddExpensePage';
import { TransactionsPage } from '@/pages/transactions/TransactionsPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MonthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Auth Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* Protected Application Routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/transactions" element={<TransactionsPage />} />
                  <Route path="/expenses/new" element={<AddExpensePage />} />
                  <Route path="/income" element={<IncomePage />} />
                  <Route path="/budgets" element={<BudgetsPage />} />
                  <Route path="/categories" element={<CategoriesPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/savings" element={<SavingsGoalsPage />} />
                  <Route path="/recurring" element={<RecurringPaymentsPage />} />
                  <Route path="/reports" element={<ReportsPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster richColors position="top-right" />
        </MonthProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
