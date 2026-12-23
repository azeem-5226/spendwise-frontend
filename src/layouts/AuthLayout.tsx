import React from 'react';
import { Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-950 p-10 text-white">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-400/30">
            <Wallet className="h-5 w-5 text-emerald-300" />
          </div>
          <span className="text-xl font-bold tracking-tight">SpendWise</span>
        </Link>

        <div className="max-w-md space-y-5">
          <div className="inline-flex items-center rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200">
            Private Multi-User Financial Workspace
          </div>
          <h2 className="text-3xl font-bold leading-tight">
            Clarity over every rupee, budget, and savings milestone.
          </h2>
          <p className="text-sm leading-relaxed text-emerald-100/80">
            Track monthly budgets, categorize daily expenses, automate recurring bills, and export
            accountant-ready PDF & CSV reports—isolated strictly to your private account.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-xs text-emerald-100/75">
          <div>
            <p className="font-semibold text-white">Zero-Float Math</p>
            <p className="mt-0.5">Exact paise precision</p>
          </div>
          <div>
            <p className="font-semibold text-white">Strict Isolation</p>
            <p className="mt-0.5">Per-user scoped APIs</p>
          </div>
          <div>
            <p className="font-semibold text-white">Smart Alerts</p>
            <p className="mt-0.5">75 / 90 / 100% triggers</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Wallet className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold">SpendWise</span>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">{subtitle}</p>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
