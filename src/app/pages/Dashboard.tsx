import React, { useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { DollarSign, TrendingDown, Wallet, AlertTriangle } from 'lucide-react';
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

const pieColors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#06B6D4', '#8B5CF6'];

export default function Dashboard() {
  const [totals, setTotals] = useState<SummaryTotals>(defaultTotals);
  const [budgetVsActual, setBudgetVsActual] = useState<BudgetVsActualRow[]>([]);
  const [monthlyExpenses, setMonthlyExpenses] = useState<MonthlyExpenseRow[]>([]);
  const [expenseDistribution, setExpenseDistribution] = useState<ExpenseDistributionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        name: row.name.length > 24 ? `${row.name.slice(0, 24)}...` : row.name,
        Budget: row.budget / 1000000,
        Actual: row.actual / 1000000,
      })),
    [budgetVsActual]
  );

  const monthlyData = useMemo(
    () =>
      monthlyExpenses.map((row) => ({
        month: row.month,
        expenses: row.amount / 1000,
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

  if (loading) {
    return <div className="text-sm text-gray-600">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-800">Dashboard</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Budget"
          value={`$${(totals.totalBudget / 1000000).toFixed(1)}M`}
          accentColor="green"
          icon={DollarSign}
        />
        <StatCard
          title="Total Spent"
          value={`$${(totals.totalSpent / 1000000).toFixed(1)}M`}
          accentColor="red"
          icon={TrendingDown}
        />
        <StatCard
          title="Remaining Budget"
          value={`$${(totals.remainingBudget / 1000000).toFixed(1)}M`}
          accentColor="blue"
          icon={Wallet}
        />
        <StatCard
          title="Predicted Final Cost"
          value={`$${(totals.predictedFinalCost / 1000000).toFixed(1)}M`}
          accentColor="orange"
          icon={AlertTriangle}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Budget vs Actual Spending</h2>
          {budgetVsActualData.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">No project spending data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={budgetVsActualData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis label={{ value: 'Million $', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Budget" fill="#3B82F6" />
                <Bar dataKey="Actual" fill="#10B981" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Monthly Expense Trend</h2>
          {monthlyData.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">No expense history yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis label={{ value: 'Thousand $', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="expenses" stroke="#3B82F6" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Expense Distribution by Category</h2>
        {expenseDistributionData.length === 0 ? (
          <p className="text-sm text-gray-500 py-8 text-center">No expense distribution available yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={expenseDistributionData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {expenseDistributionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-sm border-l-4 border-orange-400 p-6">
        <div className="flex items-start gap-4">
          <AlertTriangle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Alerts & Notifications</h3>
            <div className="space-y-2">
              {totals.projectCount === 0 ? (
                <div className="flex items-center gap-2 text-sm">
                  <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                  <span className="text-gray-700">No projects yet. Create your first project to begin tracking finances.</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                    <span className="text-gray-700">Pending Contractor Payments: {totals.pendingPayments}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                    <span className="text-gray-700">
                      Budget Utilization: {totals.totalBudget > 0 ? ((totals.totalSpent / totals.totalBudget) * 100).toFixed(1) : '0.0'}%
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
