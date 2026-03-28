import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  IndianRupee,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import {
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

import StatCard from '../components/StatCard';
import { parseJsonResponse } from '../utils/http';

interface SummaryTotals {
  totalBudget: number;
  totalSpent: number;
  remainingBudget: number;
  predictedFinalCost: number;
  pendingPayments: number;
  projectCount: number;
}

interface BudgetVsActualRow {
  name: string;
  budget: number;
  actual: number;
}

interface MonthlyExpenseRow {
  month: string;
  amount: number;
}

interface ExpenseDistributionRow {
  category: string;
  amount: number;
}

interface SummaryResponse {
  totals?: SummaryTotals;
  budgetVsActual?: BudgetVsActualRow[];
  monthlyExpenses?: MonthlyExpenseRow[];
  expenseDistribution?: ExpenseDistributionRow[];
  error?: string;
}

const defaultTotals: SummaryTotals = {
  totalBudget: 0,
  totalSpent: 0,
  remainingBudget: 0,
  predictedFinalCost: 0,
  pendingPayments: 0,
  projectCount: 0,
};

const pieColors = ['#2563EB', '#0F766E', '#F59E0B', '#DC2626', '#7C3AED', '#0891B2'];

const formatCurrency = (value: number): string => {
  if (value === 0) {
    return '₹0';
  }
  // Indian numbering: 1 Lakh = 100,000; 1 Crore = 10,000,000
  if (value < 100_000) {
    return `₹${value.toFixed(0)}`;
  }
  if (value < 10_000_000) {
    return `₹${(value / 100_000).toFixed(2)}L`;
  }
  return `₹${(value / 10_000_000).toFixed(2)}Cr`;
};

const formatInMillions = (value: number) => formatCurrency(value);
const formatInThousands = (value: number) => formatCurrency(value);

export default function Dashboard() {
  const [totals, setTotals] = useState<SummaryTotals>(defaultTotals);
  const [budgetVsActual, setBudgetVsActual] = useState<BudgetVsActualRow[]>([]);
  const [monthlyExpenses, setMonthlyExpenses] = useState<MonthlyExpenseRow[]>([]);
  const [expenseDistribution, setExpenseDistribution] = useState<ExpenseDistributionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const inrFormatter = useMemo(
    () =>
      new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }),
    []
  );

  const loadSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/finance/summary/', {
        method: 'GET',
        credentials: 'include',
      });
      const data = (await parseJsonResponse<SummaryResponse>(response)) as SummaryResponse;
      if (!response.ok) {
        throw new Error(data.error || `Failed to load dashboard (HTTP ${response.status}).`);
      }
      setTotals(data.totals || defaultTotals);
      setBudgetVsActual(data.budgetVsActual || []);
      setMonthlyExpenses(data.monthlyExpenses || []);
      setExpenseDistribution(data.expenseDistribution || []);
    } catch (loadError) {
      setTotals(defaultTotals);
      setBudgetVsActual([]);
      setMonthlyExpenses([]);
      setExpenseDistribution([]);
      setError(loadError instanceof Error ? loadError.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const budgetVsActualData = useMemo(
    () =>
      budgetVsActual.map((row) => ({
        name: row.name.length > 26 ? `${row.name.slice(0, 26)}...` : row.name,
        budget: row.budget,
        actual: row.actual,
      })),
    [budgetVsActual]
  );

  const monthlyData = useMemo(
    () =>
      monthlyExpenses.map((row) => ({
        month: row.month,
        expenses: row.amount,
      })),
    [monthlyExpenses]
  );

  const expenseDistributionData = useMemo(
    () =>
      expenseDistribution.map((row, index) => ({
        name: row.category,
        value: row.amount,
        color: pieColors[index % pieColors.length],
      })),
    [expenseDistribution]
  );

  const budgetUtilization =
    totals.totalBudget > 0 ? (totals.totalSpent / totals.totalBudget) * 100 : 0;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-40 animate-pulse rounded-[2rem] bg-white/70 shadow-sm" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-36 animate-pulse rounded-3xl bg-white/70 shadow-sm" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-96 animate-pulse rounded-3xl bg-white/70 shadow-sm" />
          <div className="h-96 animate-pulse rounded-3xl bg-white/70 shadow-sm" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] bg-slate-900 px-6 py-7 text-white shadow-[0_24px_48px_rgba(15,23,42,0.14)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(96,165,250,0.22),_transparent_30%),radial-gradient(circle_at_bottom_right,_rgba(45,212,191,0.14),_transparent_25%)]" />
        <div className="relative grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">
              Financial Control Center
            </p>
            <h1 className="mt-3 text-3xl font-semibold leading-tight">
              Keep project budgets, expenses, and payment risk in one clear view.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
              This dashboard highlights budget utilization, payment pressure, and expense shape so you
              can spot problems before they become overruns.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            <div className="rounded-3xl border border-white/10 bg-white/8 px-4 py-4">
              <div className="text-xs uppercase tracking-[0.16em] text-slate-300">Tracked Projects</div>
              <div className="mt-2 text-3xl font-semibold">{totals.projectCount}</div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/8 px-4 py-4">
              <div className="text-xs uppercase tracking-[0.16em] text-slate-300">Pending Payments</div>
              <div className="mt-2 text-3xl font-semibold">{totals.pendingPayments}</div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/8 px-4 py-4">
              <div className="text-xs uppercase tracking-[0.16em] text-slate-300">Budget Used</div>
              <div className="mt-2 text-3xl font-semibold">{budgetUtilization.toFixed(1)}%</div>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Budget"
          value={formatInMillions(totals.totalBudget)}
          accentColor="green"
          icon={IndianRupee}
        />
        <StatCard
          title="Total Spent"
          value={formatInMillions(totals.totalSpent)}
          accentColor="red"
          icon={TrendingDown}
        />
        <StatCard
          title="Remaining Budget"
          value={formatInMillions(totals.remainingBudget)}
          accentColor="blue"
          icon={Wallet}
        />
        <StatCard
          title="Predicted Final Cost"
          value={formatInMillions(totals.predictedFinalCost)}
          accentColor="orange"
          icon={AlertTriangle}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-slate-900">Budget vs Actual Spending</h2>
            <p className="mt-1 text-sm text-slate-500">
              Compare allocated budget against current spend by project.
            </p>
          </div>
          {budgetVsActualData.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">No project spending data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={budgetVsActualData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tickFormatter={formatInMillions} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip formatter={(value: number) => inrFormatter.format(value)} />
                <Legend />
                <Bar dataKey="budget" name="Budget" fill="#2563EB" radius={[8, 8, 0, 0]} />
                <Bar dataKey="actual" name="Actual" fill="#0F766E" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-slate-900">Monthly Expense Trend</h2>
            <p className="mt-1 text-sm text-slate-500">
              Watch how spending changes month over month across your active projects.
            </p>
          </div>
          {monthlyData.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">No expense history yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={monthlyData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tickFormatter={formatInThousands} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip formatter={(value: number) => inrFormatter.format(value)} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#2563EB"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#2563EB' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-slate-900">Expense Distribution by Category</h2>
            <p className="mt-1 text-sm text-slate-500">
              Understand where the budget is concentrating across spend categories.
            </p>
          </div>
          {expenseDistributionData.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No expense distribution available yet.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <PieChart>
                <Pie
                  data={expenseDistributionData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={108}
                  dataKey="value"
                >
                  {expenseDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => inrFormatter.format(value)} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-[1.75rem] border border-orange-200 bg-gradient-to-br from-orange-50 to-white p-6 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-orange-100 p-3 text-orange-600">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-slate-900">Alerts & Focus Areas</h3>
              <p className="mt-1 text-sm text-slate-500">
                Quick signals pulled from the current financial snapshot.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {totals.projectCount === 0 ? (
              <div className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
                No projects yet. Add your first project to begin tracking budget utilization and payment
                risk.
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  Pending contractor payments: <span className="font-semibold">{totals.pendingPayments}</span>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Budget utilization is currently <span className="font-semibold">{budgetUtilization.toFixed(1)}%</span>.
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
                  Predicted final cost is pacing at{' '}
                  <span className="font-semibold">{inrFormatter.format(totals.predictedFinalCost)}</span>.
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
