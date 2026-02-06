import React from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { DollarSign, TrendingDown, Wallet, AlertTriangle } from 'lucide-react';
import StatCard from '../components/StatCard';
import { projects, expenses, payments } from '../data/mockData';

export default function Dashboard() {
  // Calculate statistics
  const totalBudget = projects.reduce((sum, p) => sum + p.totalBudget, 0);
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const remainingBudget = totalBudget - totalSpent;
  const predictedFinalCost = totalSpent * 1.35; // Mock prediction with 35% overhead

  // Budget vs Actual data
  const budgetVsActualData = projects.slice(0, 4).map(project => {
    const projectExpenses = expenses
      .filter(e => e.projectId === project.id)
      .reduce((sum, e) => sum + e.amount, 0);
    
    return {
      name: project.name.split(' ').slice(0, 2).join(' '),
      Budget: project.totalBudget / 1000000,
      Actual: projectExpenses / 1000000,
    };
  });

  // Monthly expense trend
  const monthlyData = [
    { month: 'Sep', expenses: 420 },
    { month: 'Oct', expenses: 580 },
    { month: 'Nov', expenses: 720 },
    { month: 'Dec', expenses: 650 },
    { month: 'Jan', expenses: 890 },
    { month: 'Feb', expenses: 587 },
  ];

  // Expense distribution
  const expenseDistribution = [
    { name: 'Materials', value: 1465, color: '#3B82F6' },
    { name: 'Labour', value: 85, color: '#10B981' },
    { name: 'Equipment', value: 45, color: '#F59E0B' },
    { name: 'Miscellaneous', value: 12, color: '#EF4444' },
  ];

  const pendingPayments = payments.filter(p => p.status === 'Pending').length;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-800">Dashboard</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Budget"
          value={`$${(totalBudget / 1000000).toFixed(1)}M`}
          trend="up"
          trendValue="+12%"
          accentColor="green"
          icon={DollarSign}
        />
        <StatCard
          title="Total Spent"
          value={`$${(totalSpent / 1000000).toFixed(1)}M`}
          trend="up"
          trendValue="+8%"
          accentColor="red"
          icon={TrendingDown}
        />
        <StatCard
          title="Remaining Budget"
          value={`$${(remainingBudget / 1000000).toFixed(1)}M`}
          accentColor="blue"
          icon={Wallet}
        />
        <StatCard
          title="Predicted Final Cost"
          value={`$${(predictedFinalCost / 1000000).toFixed(1)}M`}
          trend="up"
          trendValue="+15%"
          accentColor="orange"
          icon={AlertTriangle}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Budget vs Actual */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Budget vs Actual Spending</h2>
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
        </div>

        {/* Monthly Expense Trend */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Monthly Expense Trend</h2>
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
        </div>
      </div>

      {/* Pie Chart */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Expense Distribution by Category</h2>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={expenseDistribution}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              outerRadius={100}
              fill="#8884d8"
              dataKey="value"
            >
              {expenseDistribution.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Alerts Section */}
      <div className="bg-white rounded-lg shadow-sm border-l-4 border-orange-400 p-6">
        <div className="flex items-start gap-4">
          <AlertTriangle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Alerts & Notifications</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                <span className="text-gray-700">Budget Overrun Predicted for Downtown Office Complex - Expected overspend: $450K</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                <span className="text-gray-700">Pending Contractor Payments: {pendingPayments} payments awaiting approval</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                <span className="text-gray-700">Highway Bridge Construction behind schedule - Review timeline</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
