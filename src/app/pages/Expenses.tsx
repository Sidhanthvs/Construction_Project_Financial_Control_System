import React, { useState, useEffect } from 'react';
import { Plus, FileText, Edit, Trash2 } from 'lucide-react';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { apiService, Expense, Project } from '../../lib/apiService';

const CATEGORIES = ['Material', 'Labour', 'Equipment', 'Transport', 'Misc'];

export default function Expenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [formData, setFormData] = useState({
    projectId: 0, category: 'Material', amount: 0, date: '', description: '',
  });

  const fetchAll = () => {
    setLoading(true);
    Promise.all([apiService.getExpenses(), apiService.getProjects()])
      .then(([exp, proj]) => { setExpenses(exp); setProjects(proj); })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchAll(); }, []);

  const handleAdd = () => {
    setEditingExpense(null);
    setFormData({ projectId: projects[0]?.id || 0, category: 'Material', amount: 0, date: new Date().toISOString().split('T')[0], description: '' });
    setIsModalOpen(true);
  };

  const handleEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setFormData({ projectId: expense.projectId, category: expense.category, amount: expense.amount, date: expense.date, description: expense.description });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this expense?')) return;
    await apiService.deleteExpense(id);
    fetchAll();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingExpense) {
      await apiService.updateExpense(editingExpense.id, formData);
    } else {
      await apiService.createExpense(formData);
    }
    setIsModalOpen(false);
    fetchAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-800">Expenses</h1>
        <Button onClick={handleAdd}><Plus className="w-4 h-4 inline mr-2" />Add Expense</Button>
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading expenses...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Project', 'Category', 'Amount', 'Date', 'Description', 'Receipt', 'Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {expenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4"><div className="text-sm font-medium text-gray-900">{expense.projectName}</div></td>
                    <td className="px-6 py-4"><div className="text-sm text-gray-700">{expense.category}</div></td>
                    <td className="px-6 py-4"><div className="text-sm font-medium text-gray-900">₹{expense.amount.toLocaleString()}</div></td>
                    <td className="px-6 py-4"><div className="text-sm text-gray-700">{expense.date}</div></td>
                    <td className="px-6 py-4"><div className="text-sm text-gray-700 max-w-xs truncate">{expense.description}</div></td>
                    <td className="px-6 py-4">
                      {expense.hasReceipt
                        ? <FileText className="w-4 h-4 text-green-600" />
                        : <span className="text-xs text-gray-400">No receipt</span>}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleEdit(expense)} className="text-green-600 hover:text-green-800"><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(expense.id)} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {expenses.length === 0 && (
                  <tr><td colSpan={7} className="px-6 py-8 text-center text-gray-400">No expenses recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingExpense ? 'Edit Expense' : 'Add New Expense'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Project</label>
            <select required value={formData.projectId} onChange={(e) => setFormData({ ...formData, projectId: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select required value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
            <input type="number" required value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
            <input type="date" required value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea required value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingExpense ? 'Update' : 'Add'} Expense</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
