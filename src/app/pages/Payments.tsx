import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import Badge from '../components/Badge';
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

interface ContractorItem {
  id: number;
  name: string;
}

interface Payment {
  id: number;
  contractorId: number;
  contractorName: string;
  projectId: number;
  projectName: string;
  amount: number;
  date: string;
  status: 'Paid' | 'Pending';
}

interface ProjectsResponse {
  projects?: ProjectItem[];
  error?: string;
}

interface ContractorsResponse {
  contractors?: ContractorItem[];
  error?: string;
}

interface PaymentsResponse {
  payments?: Payment[];
  payment?: Payment;
  error?: string;
}

export default function Payments() {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [contractors, setContractors] = useState<ContractorItem[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [formData, setFormData] = useState({
    contractorId: 0,
    projectId: 0,
    amount: 0,
    date: '',
    status: 'Pending' as 'Paid' | 'Pending',
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [projectsResponse, contractorsResponse, paymentsResponse] = await Promise.all([
        fetch('/api/projects/', { method: 'GET', credentials: 'include' }),
        fetch('/api/finance/contractors/', { method: 'GET', credentials: 'include' }),
        fetch('/api/finance/payments/', { method: 'GET', credentials: 'include' }),
      ]);

      const projectsData = (await parseJsonResponse<ProjectsResponse>(projectsResponse)) as ProjectsResponse;
      const contractorsData = (await parseJsonResponse<ContractorsResponse>(contractorsResponse)) as ContractorsResponse;
      const paymentsData = (await parseJsonResponse<PaymentsResponse>(paymentsResponse)) as PaymentsResponse;

      if (!projectsResponse.ok) {
        throw new Error(projectsData.error || `Failed to load projects (HTTP ${projectsResponse.status}).`);
      }
      if (!contractorsResponse.ok) {
        throw new Error(contractorsData.error || `Failed to load contractors (HTTP ${contractorsResponse.status}).`);
      }
      if (!paymentsResponse.ok) {
        throw new Error(paymentsData.error || `Failed to load payments (HTTP ${paymentsResponse.status}).`);
      }

      setProjects(projectsData.projects || []);
      setContractors(contractorsData.contractors || []);
      setPayments(paymentsData.payments || []);
    } catch (loadError) {
      setProjects([]);
      setContractors([]);
      setPayments([]);
      setError(loadError instanceof Error ? loadError.message : 'Unable to load payments.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdd = () => {
    if (projects.length === 0) {
      setError('Create a project first before adding payments.');
      return;
    }
    if (contractors.length === 0) {
      setError('Add a contractor first before adding payments.');
      return;
    }

    setEditingPayment(null);
    setFormData({
      contractorId: contractors[0].id,
      projectId: projects[0].id,
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      status: 'Pending',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (payment: Payment) => {
    setEditingPayment(payment);
    setFormData({
      contractorId: payment.contractorId,
      projectId: payment.projectId,
      amount: payment.amount,
      date: payment.date,
      status: payment.status,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this payment?')) {
      return;
    }

    try {
      const response = await fetch(`/api/finance/payments/${id}/`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = (await parseJsonResponse<PaymentsResponse>(response)) as PaymentsResponse;
      if (!response.ok) {
        throw new Error(data.error || `Delete failed (HTTP ${response.status}).`);
      }
      setPayments((prev) => prev.filter((payment) => payment.id !== id));
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete payment.');
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const targetUrl = editingPayment ? `/api/finance/payments/${editingPayment.id}/` : '/api/finance/payments/';
    const method = editingPayment ? 'PUT' : 'POST';

    try {
      const response = await fetch(targetUrl, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(formData),
      });
      const data = (await parseJsonResponse<PaymentsResponse>(response)) as PaymentsResponse;
      if (!response.ok || !data.payment) {
        throw new Error(data.error || `Save failed (HTTP ${response.status}).`);
      }

      if (editingPayment) {
        setPayments((prev) => prev.map((payment) => (payment.id === data.payment!.id ? data.payment! : payment)));
      } else {
        setPayments((prev) => [data.payment!, ...prev]);
      }

      setIsModalOpen(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save payment.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-800">Payments</h1>
        <Button onClick={handleAdd} disabled={!loading && (projects.length === 0 || contractors.length === 0)}>
          <Plus className="w-4 h-4 inline mr-2" />
          Add Payment
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {!loading && projects.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg px-4 py-3 text-sm">
          No projects found. Add a project first.
        </div>
      )}

      {!loading && contractors.length === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg px-4 py-3 text-sm">
          No contractors found. Add a contractor first.
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contractor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Project
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-500">Loading payments...</td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-500">No payments found.</td>
                </tr>
              ) : (
                payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{payment.contractorName}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-700">{payment.projectName}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {formatCurrency(payment.amount)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-700">{payment.date}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge variant={payment.status === 'Paid' ? 'success' : 'warning'}>
                        {payment.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(payment)}
                          className="text-green-600 hover:text-green-800"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(payment.id)}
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
        title={editingPayment ? 'Edit Payment' : 'Add New Payment'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contractor
            </label>
            <select
              required
              value={formData.contractorId}
              onChange={(event) => setFormData({ ...formData, contractorId: Number(event.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {contractors.map((contractor) => (
                <option key={contractor.id} value={contractor.id}>
                  {contractor.name}
                </option>
              ))}
            </select>
          </div>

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
              Status
            </label>
            <select
              value={formData.status}
              onChange={(event) => setFormData({ ...formData, status: event.target.value as 'Paid' | 'Pending' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Pending">Pending</option>
              <option value="Paid">Paid</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editingPayment ? 'Update' : 'Add'} Payment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
