import React, { useState, useEffect } from 'react';
import { Plus, Eye, Edit, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { apiService, Project } from '../../lib/apiService';

export default function Projects() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    client: '',
    startDate: '',
    endDate: '',
    totalBudget: 0,
    materialCost: 0,
    labourCost: 0,
    equipmentCost: 0,
    miscCost: 0,
    status: 'planning',
  });

  const fetchProjects = () => {
    setLoading(true);
    apiService.getProjects()
      .then(setProjects)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchProjects(); }, []);

  const handleAdd = () => {
    setEditingProject(null);
    setFormData({ name: '', client: '', startDate: '', endDate: '', totalBudget: 0, materialCost: 0, labourCost: 0, equipmentCost: 0, miscCost: 0, status: 'planning' });
    setIsModalOpen(true);
  };

  const handleEdit = (project: Project) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      client: project.client,
      startDate: project.startDate,
      endDate: project.endDate,
      totalBudget: project.totalBudget,
      materialCost: project.materialCost,
      labourCost: project.labourCost,
      equipmentCost: project.equipmentCost,
      miscCost: project.miscCost,
      status: project.status,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this project?')) return;
    await apiService.deleteProject(id);
    fetchProjects();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProject) {
      await apiService.updateProject(editingProject.id, formData);
    } else {
      await apiService.createProject(formData);
    }
    setIsModalOpen(false);
    fetchProjects();
  };

  const statusLabel = (s: string) => {
    const map: Record<string, string> = { planning: 'Planning', in_progress: 'In Progress', completed: 'Completed', on_hold: 'On Hold' };
    return map[s] || s;
  };

  const statusVariant = (s: string) => (s === 'completed' || s === 'Completed') ? 'default' : s === 'in_progress' ? 'success' : 'warning';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-800">Projects</h1>
        <Button onClick={handleAdd}>
          <Plus className="w-4 h-4 inline mr-2" />Add Project
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading projects...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Project Name', 'Client', 'Start Date', 'End Date', 'Total Budget', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {projects.map((project) => (
                  <tr key={project.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4"><div className="text-sm font-medium text-gray-900">{project.name}</div></td>
                    <td className="px-6 py-4"><div className="text-sm text-gray-700">{project.client}</div></td>
                    <td className="px-6 py-4"><div className="text-sm text-gray-700">{project.startDate}</div></td>
                    <td className="px-6 py-4"><div className="text-sm text-gray-700">{project.endDate}</div></td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        ₹{(project.totalBudget / 1_000_000).toFixed(1)}M
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={statusVariant(project.status)}>{statusLabel(project.status)}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button onClick={() => navigate(`/projects/${project.id}`)} className="text-blue-600 hover:text-blue-800">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleEdit(project)} className="text-green-600 hover:text-green-800">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(project.id)} className="text-red-600 hover:text-red-800">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {projects.length === 0 && (
                  <tr><td colSpan={7} className="px-6 py-8 text-center text-gray-400">No projects yet. Add your first project!</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingProject ? 'Edit Project' : 'Add New Project'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Project Name</label>
            <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Client</label>
            <input type="text" required value={formData.client} onChange={(e) => setFormData({ ...formData, client: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input type="date" required value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input type="date" required value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="planning">Planning</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="on_hold">On Hold</option>
            </select>
          </div>
          <p className="text-xs text-gray-500 font-medium pt-1">Budget Allocation</p>
          <div className="grid grid-cols-2 gap-3">
            {(['materialCost', 'labourCost', 'equipmentCost', 'miscCost'] as const).map((field) => (
              <div key={field}>
                <label className="block text-xs font-medium text-gray-600 mb-1 capitalize">{field.replace('Cost', ' Cost (₹)')}</label>
                <input type="number" value={(formData as any)[field]}
                  onChange={(e) => setFormData({ ...formData, [field]: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingProject ? 'Update' : 'Create'} Project</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
