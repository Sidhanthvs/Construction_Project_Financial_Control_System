import React, { useEffect, useState } from 'react';
import { Plus, FileText, Edit, Trash2 } from 'lucide-react';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { parseJsonResponse } from '../utils/http';

const formatCurrency = (value: number): string => {
  if (value === 0) {
    return '₹0';
  }
  if (value < 100_000) {
    return `₹${value.toFixed(0)}`;
  }
  if (value < 10_000_000) {
    return `₹${(value / 100_000).toFixed(2)}L`;
  }
  return `₹${(value / 10_000_000).toFixed(2)}Cr`;
};

interface ProjectItem {
  id: number;
  name: string;
}

interface Expense {
  id: number;
  projectId: number;
  projectName: string;
  category: string;
  amount: number;
  date: string;
  description: string;
  hasReceipt: boolean;
}

interface ProjectsResponse {
  projects?: ProjectItem[];
  error?: string;
}

interface ExpensesResponse {
  expenses?: Expense[];
  expense?: Expense;
  error?: string;
}

const categories = ['Material', 'Labour', 'Equipment', 'Transport', 'Misc'];

export default function Expenses() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [formData, setFormData] = useState({
    projectId: 0,
    category: categories[0],
    amount: 0,
    date: '',
    description: '',
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [projectsResponse, expensesResponse] = await Promise.all([
        fetch('/api/projects/', { method: 'GET', credentials: 'include' }),
        fetch('/api/finance/expenses/', { method: 'GET', credentials: 'include' }),
      ]);

      const projectsData = (await parseJsonResponse<ProjectsResponse>(projectsResponse)) as ProjectsResponse;
      const expensesData = (await parseJsonResponse<ExpensesResponse>(expensesResponse)) as ExpensesResponse;

      if (!projectsResponse.ok) {
        throw new Error(projectsData.error || `Failed to load projects (HTTP ${projectsResponse.status}).`);
      }
      if (!expensesResponse.ok) {
        throw new Error(expensesData.error || `Failed to load expenses (HTTP ${expensesResponse.status}).`);
      }

      setProjects(projectsData.projects || []);
      setExpenses(expensesData.expenses || []);
    } catch (loadError) {
      setProjects([]);
      setExpenses([]);
      setError(loadError instanceof Error ? loadError.message : 'Unable to load expenses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdd = () => {
    if (projects.length === 0) {
      setError('Create a project first before adding expenses.');
      return;
    }
    setEditingExpense(null);
    setFormData({
      projectId: projects[0].id,
      category: categories[0],
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      description: '',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setFormData({
      projectId: expense.projectId,
      category: expense.category,
      amount: expense.amount,
      date: expense.date,
      description: expense.description,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this expense?')) {
      return;
    }

    try {
      const response = await fetch(`/api/finance/expenses/${id}/`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = (await parseJsonResponse<ExpensesResponse>(response)) as ExpensesResponse;
      if (!response.ok) {
        throw new Error(data.error || `Delete failed (HTTP ${response.status}).`);
      }
      setExpenses((prev) => prev.filter((expense) => expense.id !== id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete expense.');
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const targetUrl = editingExpense ? `/api/finance/expenses/${editingExpense.id}/` : '/api/finance/expenses/';
    const method = editingExpense ? 'PUT' : 'POST';

    try {
      const response = await fetch(targetUrl, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(formData),
      });
      const data = (await parseJsonResponse<ExpensesResponse>(response)) as ExpensesResponse;
      if (!response.ok || !data.expense) {
        throw new Error(data.error || `Save failed (HTTP ${response.status}).`);
      }

      if (editingExpense) {
        setExpenses((prev) => prev.map((expense) => (expense.id === data.expense!.id ? data.expense! : expense)));
      } else {
        setExpenses((prev) => [data.expense!, ...prev]);
      }

      setIsModalOpen(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save expense.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-800">Expenses</h1>
        <Button onClick={handleAdd} disabled={!loading && projects.length === 0}>
          <Plus className="w-4 h-4 inline mr-2" />
          Add Expense
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {!loading && projects.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg px-4 py-3 text-sm">
          No projects found. Add a project first to track expenses.
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Project
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Receipt
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-sm text-gray-500">Loading expenses...</td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-sm text-gray-500">No expenses found.</td>
                </tr>
              ) : (
                expenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{expense.projectName}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-700">{expense.category}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {formatCurrency(expense.amount)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-700">{expense.date}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-700 max-w-xs truncate">
                        {expense.description}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {expense.hasReceipt ? (
                        <FileText className="w-4 h-4 text-green-600" />
                      ) : (
                        <span className="text-xs text-gray-400">No receipt</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(expense)}
                          className="text-green-600 hover:text-green-800"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(expense.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingExpense ? 'Edit Expense' : 'Add New Expense'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Project
            </label>
            <select
              required
              value={formData.projectId}
              onChange={(event) => setFormData({ ...formData, projectId: Number(event.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category
            </label>
            <select
              required
              value={formData.category}
              onChange={(event) => setFormData({ ...formData, category: event.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Amount (₹)
            </label>
            <input
              type="number"
              min={0}
              required
              value={formData.amount}
              onChange={(event) => setFormData({ ...formData, amount: Number(event.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date
            </label>
            <input
              type="date"
              required
              value={formData.date}
              onChange={(event) => setFormData({ ...formData, date: event.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              required
              value={formData.description}
              onChange={(event) => setFormData({ ...formData, description: event.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editingExpense ? 'Update' : 'Add'} Expense
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
