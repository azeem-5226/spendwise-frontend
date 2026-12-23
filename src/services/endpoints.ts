import {
  ActiveSession,
  AppNotification,
  Budget,
  Category,
  DashboardData,
  MonthlyAnalyticsData,
  Pagination,
  PaymentMethod,
  RecurringPayment,
  ReportResponse,
  SavingsGoal,
  Transaction,
  TransactionType,
  User,
  UserSettings,
  YearlyAnalyticsData,
} from '../types';
import { api } from './api';

export const authService = {
  async register(payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) {
    const res = await api.post('/auth/register', payload);
    return res.data.data as {
      accessToken: string;
      csrfToken: string;
      user: User;
      verificationTokenPreview?: string;
    };
  },
  async login(payload: { email: string; password: string; rememberMe?: boolean }) {
    const res = await api.post('/auth/login', payload);
    return res.data.data as { accessToken: string; csrfToken: string; user: User };
  },
  async refresh() {
    const res = await api.post('/auth/refresh');
    return res.data.data as { accessToken: string; csrfToken: string; user: User };
  },
  async logout() {
    await api.post('/auth/logout');
  },
  async logoutAll() {
    await api.post('/auth/logout-all');
  },
  async verifyEmail(token: string) {
    const res = await api.post('/auth/verify-email', { token });
    return res.data.data.user as User;
  },
  async resendVerification() {
    const res = await api.post('/auth/resend-verification');
    return res.data.data as { verificationTokenPreview?: string };
  },
  async forgotPassword(email: string) {
    const res = await api.post('/auth/forgot-password', { email });
    return res.data as { message: string; data?: { resetTokenPreview?: string } };
  },
  async resetPassword(payload: { token: string; password: string; confirmPassword: string }) {
    const res = await api.post('/auth/reset-password', payload);
    return res.data as { message: string };
  },
};

export const userService = {
  async getMe() {
    const res = await api.get('/users/me');
    return res.data.data as { user: User; settings: UserSettings };
  },
  async updateProfile(fullName: string) {
    const res = await api.patch('/users/me', { fullName });
    return res.data.data.user as User;
  },
  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
  }) {
    const res = await api.patch('/users/change-password', payload);
    return res.data as { message: string };
  },
  async updateSettings(patch: Partial<UserSettings>) {
    const res = await api.patch('/users/settings', patch);
    return res.data.data.settings as UserSettings;
  },
  async getSessions() {
    const res = await api.get('/users/sessions');
    return res.data.data.sessions as ActiveSession[];
  },
  async revokeSession(sessionId: string) {
    await api.delete(`/users/sessions/${sessionId}`);
  },
  async deleteAccount(password: string) {
    await api.delete('/users/me', { data: { password } });
  },
};

export const categoryService = {
  async list(type?: TransactionType) {
    const res = await api.get('/categories', { params: type ? { type } : undefined });
    return res.data.data.categories as Category[];
  },
  async create(payload: { name: string; type: TransactionType; color?: string; icon?: string }) {
    const res = await api.post('/categories', payload);
    return res.data.data.category as Category;
  },
  async update(id: string, payload: Partial<Pick<Category, 'name' | 'color' | 'icon' | 'isArchived'>>) {
    const res = await api.patch(`/categories/${id}`, payload);
    return res.data.data.category as Category;
  },
  async remove(id: string) {
    await api.delete(`/categories/${id}`);
  },
};

export interface TransactionFilters {
  type?: TransactionType;
  category?: string;
  paymentMethod?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  month?: number;
  year?: number;
  sortBy?: 'date' | 'amountPaise' | 'category' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const transactionService = {
  async list(filters: TransactionFilters = {}) {
    const res = await api.get('/transactions', { params: filters });
    return res.data.data as { items: Transaction[]; pagination: Pagination };
  },
  async getById(id: string) {
    const res = await api.get(`/transactions/${id}`);
    return res.data.data.transaction as Transaction;
  },
  async create(payload: {
    type: TransactionType;
    amount: string | number;
    category: string;
    description: string;
    date: string;
    paymentMethod: PaymentMethod;
    notes?: string;
    isRefund?: boolean;
    receiptFile?: File | null;
  }) {
    if (payload.receiptFile) {
      const formData = new FormData();
      formData.append('type', payload.type);
      formData.append('amount', String(payload.amount));
      formData.append('category', payload.category);
      formData.append('description', payload.description);
      formData.append('date', payload.date);
      formData.append('paymentMethod', payload.paymentMethod);
      if (payload.notes) formData.append('notes', payload.notes);
      if (payload.isRefund) formData.append('isRefund', 'true');
      formData.append('receipt', payload.receiptFile);
      const res = await api.post('/transactions', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data.transaction as Transaction;
    }

    const res = await api.post('/transactions', payload);
    return res.data.data.transaction as Transaction;
  },
  async update(
    id: string,
    payload: Partial<{
      type: TransactionType;
      amount: string | number;
      category: string;
      description: string;
      date: string;
      paymentMethod: PaymentMethod;
      notes: string;
      isRefund: boolean;
      status: 'active' | 'void';
    }>
  ) {
    const res = await api.patch(`/transactions/${id}`, payload);
    return res.data.data.transaction as Transaction;
  },
  async remove(id: string) {
    await api.delete(`/transactions/${id}`);
  },
  async fetchReceiptBlobUrl(id: string): Promise<string> {
    const res = await api.get(`/transactions/${id}/receipt`, { responseType: 'blob' });
    return URL.createObjectURL(res.data);
  },
};

export const budgetService = {
  async list(params?: { year?: number; month?: number }) {
    const res = await api.get('/budgets', { params });
    return res.data.data.budgets as Budget[];
  },
  async create(payload: {
    month: number;
    year: number;
    totalLimit: number | string;
    categoryLimits?: Array<{ category: string; limit: number | string }>;
    notes?: string;
  }) {
    const res = await api.post('/budgets', payload);
    return res.data.data.budget as Budget;
  },
  async update(
    id: string,
    payload: {
      totalLimit?: number | string;
      categoryLimits?: Array<{ category: string; limit: number | string }>;
      notes?: string;
    }
  ) {
    const res = await api.patch(`/budgets/${id}`, payload);
    return res.data.data.budget as Budget;
  },
  async remove(id: string) {
    await api.delete(`/budgets/${id}`);
  },
};

export const analyticsService = {
  async dashboard(month: number, year: number) {
    const res = await api.get('/analytics/dashboard', { params: { month, year } });
    return res.data.data as DashboardData;
  },
  async monthly(month: number, year: number) {
    const res = await api.get('/analytics/monthly', { params: { month, year } });
    return res.data.data as MonthlyAnalyticsData;
  },
  async yearly(year: number) {
    const res = await api.get('/analytics/yearly', { params: { year } });
    return res.data.data as YearlyAnalyticsData;
  },
};

export const savingsService = {
  async list() {
    const res = await api.get('/savings-goals');
    return res.data.data.goals as SavingsGoal[];
  },
  async create(payload: {
    name: string;
    targetAmount: number | string;
    currentAmount?: number | string;
    targetDate?: string | null;
    description?: string;
  }) {
    const res = await api.post('/savings-goals', payload);
    return res.data.data.goal as SavingsGoal;
  },
  async contribute(id: string, payload: { amount: number | string; note?: string }) {
    const res = await api.post(`/savings-goals/${id}/contribute`, payload);
    return res.data.data.goal as SavingsGoal;
  },
  async update(
    id: string,
    payload: Partial<{
      name: string;
      targetAmount: number | string;
      targetDate: string | null;
      description: string;
    }>
  ) {
    const res = await api.patch(`/savings-goals/${id}`, payload);
    return res.data.data.goal as SavingsGoal;
  },
  async remove(id: string) {
    await api.delete(`/savings-goals/${id}`);
  },
};

export const recurringService = {
  async list() {
    const res = await api.get('/recurring');
    return res.data.data.items as RecurringPayment[];
  },
  async create(payload: {
    title: string;
    type: TransactionType;
    amount: number | string;
    category: string;
    paymentMethod: PaymentMethod;
    frequency: 'daily' | 'weekly' | 'monthly';
    startDate: string;
    endDate?: string | null;
    notes?: string;
  }) {
    const res = await api.post('/recurring', payload);
    return res.data.data.item as RecurringPayment;
  },
  async togglePause(id: string) {
    const res = await api.patch(`/recurring/${id}/toggle-pause`);
    return res.data.data.item as RecurringPayment;
  },
  async processDue() {
    const res = await api.post('/recurring/process-due', {});
    return res.data.data as { generatedCount: number };
  },
  async remove(id: string) {
    await api.delete(`/recurring/${id}`);
  },
};

export const notificationService = {
  async list(unreadOnly = false) {
    const res = await api.get('/notifications', { params: { unreadOnly } });
    return res.data.data as { items: AppNotification[]; unreadCount: number };
  },
  async markRead(id: string) {
    const res = await api.patch(`/notifications/${id}/read`);
    return res.data.data.notification as AppNotification;
  },
  async markAllRead() {
    await api.patch('/notifications/read-all');
  },
  async remove(id: string) {
    await api.delete(`/notifications/${id}`);
  },
};

export const reportService = {
  async getSummary(params: {
    type: string;
    year?: number;
    month?: number;
    date?: string;
    category?: string;
  }) {
    const res = await api.get('/reports/summary', { params });
    return res.data.data as ReportResponse;
  },
  async downloadExport(params: {
    type: string;
    format: 'csv' | 'pdf';
    year?: number;
    month?: number;
    date?: string;
    category?: string;
  }) {
    const res = await api.get('/reports/export', { params, responseType: 'blob' });
    const disposition = res.headers['content-disposition'] as string | undefined;
    const match = disposition?.match(/filename="([^"]+)"/);
    const filename = match?.[1] || `spendwise-${params.type}-report.${params.format}`;
    const url = URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
