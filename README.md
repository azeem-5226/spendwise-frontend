# SpendWise Frontend

Modern multi-user Personal Finance and Expense Management SaaS web application built with React, Vite, TypeScript, Tailwind CSS, shadcn/ui primitives, Recharts, React Hook Form, and Zod.

## Features

- **Authentication & Security:** Login (with Remember Me), Registration, Email Verification, Forgot/Reset Password, automatic access-token refresh rotation with CSRF headers.
- **Dashboard & Month Switcher:** 6 live financial summary cards (Monthly Income, Monthly Budget, Total Expenses, Remaining Balance, Total Savings, Budget Used %), budget progress bars, recent transactions, and interactive Recharts visualizations.
- **Expenses, Income & Categories:** Full CRUD with receipt attachments, authenticated receipt preview, search, category/date/payment filters, sorting, pagination, and custom categories.
- **Monthly Budgets & Alerts:** Monthly & category-level budgets with duplicate prevention and 75% / 90% / 100% alert thresholds.
- **Advanced Analytics:** Daily, weekly, monthly, and yearly charts plus 8 financial insights.
- **Savings Goals, Recurring Payments, Reports & Settings:** Goal contribution tracking (separate from expenses), idempotent recurring schedules (pause/resume/run due), PDF & CSV report downloads, notification center, theme switcher (light/dark), currency preference, session management, and account deletion.

## Environment Setup

Copy `.env.example` to `.env`:

```env
VITE_API_URL=http://localhost:5000/api/v1
VITE_APP_NAME=SpendWise
```

## Scripts

```bash
npm install
npm run dev        # Start Vite dev server on port 5173
npm run typecheck  # TypeScript check
npm run build      # Production build to dist/
npm run preview    # Preview production build
```

## Vercel Deployment

- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`
- `vercel.json` is configured with SPA rewrites so client-side routes resolve cleanly.
- Set `VITE_API_URL` to your deployed Render backend URL (`https://<service>.onrender.com/api/v1`).
