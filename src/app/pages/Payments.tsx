import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { apiService, Payment, Contractor, Project } from '../../lib/apiService';

export default function Payments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [formData, setFormData] = useState({
    contractorId: 0, projectId: 0, amount: 0, date: '', status: 'Pending' as 'Paid' | 'Pending',
  });

  const fetchAll = () => {
    setLoading(true);
    Promise.all([apiService.getPayments(), apiService.getContractors(), apiService.getProjects()])
      .then(([pay, cont, proj]) => { setPayments(pay); setContractors(cont); setProjects(proj); })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchAll(); }, []);

  const handleAdd = () => {
    setEditingPayment(null);
    setFormData({ contractorId: contractors[0]?.id || 0, projectId: projects[0]?.id || 0, amount: 0, date: new Date().toISOString().split('T')[0], status: 'Pending' });
    setIsModalOpen(true);
  };

  const handleEdit = (p: Payment) => {
    setEditingPayment(p);
    setFormData({ contractorId: p.contractorId, projectId: p.projectId, amount: p.amount, date: p.date, status: p.status });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this payment?')) return;
    await apiService.deletePayment(id);
    fetchAll();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingPayment) {
      await apiService.updatePayment(editingPayment.id, formData);
    } else {
      await apiService.createPayment(formData);
    }
    setIsModalOpen(false);
    fetchAll();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-800">Payments</h1>
        <Button onClick={handleAdd}><Plus className="w-4 h-4 inline mr-2" />Add Payment</Button>
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading payments...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Contractor', 'Project', 'Amount', 'Date', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4"><div className="text-sm font-medium text-gray-900">{p.contractorName}</div></td>
                    <td className="px-6 py-4"><div className="text-sm text-gray-700">{p.projectName}</div></td>
                    <td className="px-6 py-4"><div className="text-sm font-medium text-gray-900">₹{p.amount.toLocaleString()}</div></td>
                    <td className="px-6 py-4"><div className="text-sm text-gray-700">{p.date}</div></td>
                    <td className="px-6 py-4">
                      <Badge variant={p.status === 'Paid' ? 'success' : 'warning'}>{p.status}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleEdit(p)} className="text-green-600 hover:text-green-800"><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(p.id)} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-400">No payments recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingPayment ? 'Edit Payment' : 'Add New Payment'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contractor</label>
            <select required value={formData.contractorId} onChange={(e) => setFormData({ ...formData, contractorId: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              {contractors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Project</label>
            <select required value={formData.projectId} onChange={(e) => setFormData({ ...formData, projectId: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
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
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as 'Paid' | 'Pending' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="Pending">Pending</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingPayment ? 'Update' : 'Add'} Payment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
