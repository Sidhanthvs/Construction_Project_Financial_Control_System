import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { apiService, Contractor } from '../../lib/apiService';

export default function Contractors() {
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContractor, setEditingContractor] = useState<Contractor | null>(null);
  const [formData, setFormData] = useState({ name: '', contact: '', specialty: '' });

  const fetchContractors = () => {
    setLoading(true);
    apiService.getContractors()
      .then(setContractors)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchContractors(); }, []);

  const handleAdd = () => {
    setEditingContractor(null);
    setFormData({ name: '', contact: '', specialty: '' });
    setIsModalOpen(true);
  };

  const handleEdit = (c: Contractor) => {
    setEditingContractor(c);
    setFormData({ name: c.name, contact: c.contact, specialty: c.specialty });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this contractor?')) return;
    await apiService.deleteContractor(id);
    fetchContractors();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingContractor) {
      await apiService.updateContractor(editingContractor.id, formData);
    } else {
      await apiService.createContractor(formData);
    }
    setIsModalOpen(false);
    fetchContractors();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-800">Contractors</h1>
        <Button onClick={handleAdd}><Plus className="w-4 h-4 inline mr-2" />Add Contractor</Button>
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading contractors...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Contractor Name', 'Contact', 'Specialty', 'Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {contractors.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4"><div className="text-sm font-medium text-gray-900">{c.name}</div></td>
                    <td className="px-6 py-4"><div className="text-sm text-gray-700">{c.contact}</div></td>
                    <td className="px-6 py-4"><div className="text-sm text-gray-700">{c.specialty}</div></td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleEdit(c)} className="text-green-600 hover:text-green-800"><Edit className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(c.id)} className="text-red-600 hover:text-red-800"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {contractors.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-gray-400">No contractors yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingContractor ? 'Edit Contractor' : 'Add New Contractor'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contractor Name</label>
            <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contact</label>
            <input type="text" required value={formData.contact} onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
              placeholder="+1 234-567-8900"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Specialty</label>
            <input type="text" required value={formData.specialty} onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
              placeholder="e.g., Electrical Systems"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingContractor ? 'Update' : 'Add'} Contractor</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
