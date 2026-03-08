import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { parseJsonResponse } from '../utils/http';

interface Contractor {
  id: number;
  name: string;
  contact: string;
  specialty: string;
}

interface ContractorResponse {
  contractors?: Contractor[];
  contractor?: Contractor;
  error?: string;
}

export default function Contractors() {
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContractor, setEditingContractor] = useState<Contractor | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    contact: '',
    specialty: '',
  });

  const loadContractors = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/finance/contractors/', {
        method: 'GET',
        credentials: 'include',
      });
      const data = (await parseJsonResponse<ContractorResponse>(response)) as ContractorResponse;
      if (!response.ok) {
        throw new Error(data.error || `Failed to load contractors (HTTP ${response.status}).`);
      }
      setContractors(data.contractors || []);
    } catch (loadError) {
      setContractors([]);
      setError(loadError instanceof Error ? loadError.message : 'Unable to load contractors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContractors();
  }, []);

  const handleAdd = () => {
    setEditingContractor(null);
    setFormData({
      name: '',
      contact: '',
      specialty: '',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (contractor: Contractor) => {
    setEditingContractor(contractor);
    setFormData({
      name: contractor.name,
      contact: contractor.contact,
      specialty: contractor.specialty,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this contractor?')) {
      return;
    }

    try {
      const response = await fetch(`/api/finance/contractors/${id}/`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = (await parseJsonResponse<ContractorResponse>(response)) as ContractorResponse;
      if (!response.ok) {
        throw new Error(data.error || `Delete failed (HTTP ${response.status}).`);
      }
      setContractors((prev) => prev.filter((contractor) => contractor.id !== id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete contractor.');
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const targetUrl = editingContractor ? `/api/finance/contractors/${editingContractor.id}/` : '/api/finance/contractors/';
    const method = editingContractor ? 'PUT' : 'POST';

    try {
      const response = await fetch(targetUrl, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(formData),
      });
      const data = (await parseJsonResponse<ContractorResponse>(response)) as ContractorResponse;
      if (!response.ok || !data.contractor) {
        throw new Error(data.error || `Save failed (HTTP ${response.status}).`);
      }

      if (editingContractor) {
        setContractors((prev) => prev.map((contractor) => (contractor.id === data.contractor!.id ? data.contractor! : contractor)));
      } else {
        setContractors((prev) => [data.contractor!, ...prev]);
      }

      setIsModalOpen(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save contractor.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-800">Contractors</h1>
        <Button onClick={handleAdd}>
          <Plus className="w-4 h-4 inline mr-2" />
          Add Contractor
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contractor Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Specialty
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-sm text-gray-500">Loading contractors...</td>
                </tr>
              ) : contractors.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-sm text-gray-500">No contractors found. Add your first contractor.</td>
                </tr>
              ) : (
                contractors.map((contractor) => (
                  <tr key={contractor.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{contractor.name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-700">{contractor.contact}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-700">{contractor.specialty}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(contractor)}
                          className="text-green-600 hover:text-green-800"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(contractor.id)}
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
        title={editingContractor ? 'Edit Contractor' : 'Add New Contractor'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contractor Name
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(event) => setFormData({ ...formData, name: event.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contact
            </label>
            <input
              type="text"
              required
              value={formData.contact}
              onChange={(event) => setFormData({ ...formData, contact: event.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Specialty
            </label>
            <input
              type="text"
              required
              value={formData.specialty}
              onChange={(event) => setFormData({ ...formData, specialty: event.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editingContractor ? 'Update' : 'Add'} Contractor
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
