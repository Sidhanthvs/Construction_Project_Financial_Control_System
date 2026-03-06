import React, { useEffect, useState } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { DollarSign, TrendingDown, Wallet, AlertTriangle } from 'lucide-react';
import StatCard from '../components/StatCard';
import { apiService, DashboardData } from '../../lib/apiService';

const PIE_COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

const MONTHLY_DATA = [
  { month: 'Sep', expenses: 420 },
  { month: 'Oct', expenses: 580 },
  { month: 'Nov', expenses: 720 },
  { month: 'Dec', expenses: 650 },
  { month: 'Jan', expenses: 890 },
  { month: 'Feb', expenses: 587 },
];

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiService.getDashboard()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500 text-lg">Loading dashboard...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-500">Failed to load dashboard: {error}</div>
      </div>
    );
  }

  const expDist = data.expenseDistribution.length > 0
    ? data.expenseDistribution.map((d, i) => ({ ...d, color: PIE_COLORS[i % PIE_COLORS.length] }))
    : [{ name: 'No data', value: 1, color: '#e5e7eb' }];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-800">Dashboard</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Budget"
          value={`₹${(data.totalBudget / 1_000_000).toFixed(1)}M`}
          accentColor="green"
          icon={DollarSign}
        />
        <StatCard
          title="Total Spent"
          value={`₹${(data.totalSpent / 1_000_000).toFixed(1)}M`}
          trend="up"
          trendValue={`${data.totalBudget > 0 ? ((data.totalSpent / data.totalBudget) * 100).toFixed(0) : 0}%`}
          accentColor="red"
          icon={TrendingDown}
        />
        <StatCard
          title="Remaining Budget"
          value={`₹${(data.remainingBudget / 1_000_000).toFixed(1)}M`}
          accentColor="blue"
          icon={Wallet}
        />
        <StatCard
          title="Pending Payments"
          value={String(data.pendingPayments)}
          accentColor="orange"
          icon={AlertTriangle}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Budget vs Actual */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Budget vs Actual Spending</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.budgetVsActual}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis label={{ value: 'Million ₹', angle: -90, position: 'insideLeft' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Budget" fill="#3B82F6" />
              <Bar dataKey="Actual" fill="#10B981" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Expense Trend (static chart, real data would need date-based expense grouping) */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Monthly Expense Trend</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={MONTHLY_DATA}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis label={{ value: 'Thousand ₹', angle: -90, position: 'insideLeft' }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="expenses" stroke="#3B82F6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Expense Distribution Pie */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Expense Distribution by Category</h2>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={expDist}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              outerRadius={100}
              dataKey="value"
            >
              {expDist.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Alerts */}
      {data.alerts.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border-l-4 border-orange-400 p-6">
          <div className="flex items-start gap-4">
            <AlertTriangle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Alerts & Notifications</h3>
              <div className="space-y-2">
                {data.alerts.map((alert, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <span className={`w-2 h-2 rounded-full ${alert.type === 'danger' ? 'bg-red-500' : 'bg-orange-500'}`} />
                    <span className="text-gray-700">{alert.message}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
