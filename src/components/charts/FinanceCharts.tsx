import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatMoney, SupportedCurrency } from '@/utils/currency';

const PALETTE = [
  '#0d9488',
  '#f97316',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#eab308',
  '#22c55e',
  '#ef4444',
  '#06b6d4',
  '#64748b',
];

export function IncomeVsExpenseChart({
  data,
  currency,
}: {
  data: Array<{ label: string; income: number; expense: number }>;
  currency: SupportedCurrency;
}) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} className="fill-muted-foreground" />
        <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" width={60} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(var(--card))',
            borderColor: 'hsl(var(--border))',
            borderRadius: '0.75rem',
            color: 'hsl(var(--foreground))',
          }}
          formatter={(value: number) => formatMoney(value, currency)}
        />
        <Legend />
        <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
        <Bar dataKey="expense" name="Expenses" fill="#f97316" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DailySpendingChart({
  data,
  currency,
}: {
  data: Array<{ label: string; amount: number }>;
  currency: SupportedCurrency;
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="dailySpendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#0d9488" stopOpacity={0.35} />
            <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={2} />
        <YAxis tick={{ fontSize: 11 }} width={55} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(var(--card))',
            borderColor: 'hsl(var(--border))',
            borderRadius: '0.75rem',
          }}
          formatter={(value: number) => [formatMoney(value, currency), 'Spent']}
          labelFormatter={(label) => `Day ${label}`}
        />
        <Area
          type="monotone"
          dataKey="amount"
          stroke="#0d9488"
          strokeWidth={2}
          fillOpacity={1}
          fill="url(#dailySpendFill)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function CategoryPieChart({
  data,
  currency,
}: {
  data: Array<{ category: string; amount: number; percent: number }>;
  currency: SupportedCurrency;
}) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={data}
          dataKey="amount"
          nameKey="category"
          cx="50%"
          cy="50%"
          innerRadius={58}
          outerRadius={95}
          paddingAngle={3}
        >
          {data.map((_, idx) => (
            <Cell key={idx} fill={PALETTE[idx % PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(var(--card))',
            borderColor: 'hsl(var(--border))',
            borderRadius: '0.75rem',
          }}
          formatter={(value: number) => formatMoney(value, currency)}
        />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function WeeklyExpenseChart({
  data,
  currency,
}: {
  data: Array<{ week: string; amount: number }>;
  currency: SupportedCurrency;
}) {
  return (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
        <XAxis dataKey="week" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 11 }} width={55} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(var(--card))',
            borderColor: 'hsl(var(--border))',
            borderRadius: '0.75rem',
          }}
          formatter={(value: number) => [formatMoney(value, currency), 'Weekly Spend']}
        />
        <Bar dataKey="amount" fill="#3b82f6" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SavingsGrowthChart({
  data,
  currency,
}: {
  data: Array<{ label: string; cumulative: number; monthlyNet: number }>;
  currency: SupportedCurrency;
}) {
  return (
    <ResponsiveContainer width="100%" height={250}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 11 }} width={60} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(var(--card))',
            borderColor: 'hsl(var(--border))',
            borderRadius: '0.75rem',
          }}
          formatter={(value: number) => formatMoney(value, currency)}
        />
        <Legend />
        <Line
          type="monotone"
          dataKey="cumulative"
          name="Cumulative Net"
          stroke="#10b981"
          strokeWidth={2.5}
          dot={{ r: 4 }}
        />
        <Line
          type="monotone"
          dataKey="monthlyNet"
          name="Monthly Net"
          stroke="#8b5cf6"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function YearlyOverviewChart({
  data,
  currency,
}: {
  data: Array<{ label: string; income: number; expense: number; budget: number }>;
  currency: SupportedCurrency;
}) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 11 }} width={60} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'hsl(var(--card))',
            borderColor: 'hsl(var(--border))',
            borderRadius: '0.75rem',
          }}
          formatter={(value: number) => formatMoney(value, currency)}
        />
        <Legend />
        <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
        <Bar dataKey="expense" name="Expenses" fill="#f97316" radius={[4, 4, 0, 0]} />
        <Bar dataKey="budget" name="Budget" fill="#6366f1" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
