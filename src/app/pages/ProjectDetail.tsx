import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2 } from 'lucide-react';
import Badge from '../components/Badge';
import Button from '../components/Button';
import { apiService, Project } from '../../lib/apiService';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [budgetAllocation, setBudgetAllocation] = useState({
    materialCost: 0, labourCost: 0, equipmentCost: 0, miscCost: 0,
  });

  useEffect(() => {
    if (!id) return;
    apiService.getProject(Number(id))
      .then((p) => {
        setProject(p);
        setBudgetAllocation({
          materialCost: p.materialCost,
          labourCost: p.labourCost,
          equipmentCost: p.equipmentCost,
          miscCost: p.miscCost,
        });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-gray-500">Loading project...</div>;
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Project not found</p>
        <Button onClick={() => navigate('/projects')} className="mt-4">Back to Projects</Button>
      </div>
    );
  }

  const totalAllocated = budgetAllocation.materialCost + budgetAllocation.labourCost +
    budgetAllocation.equipmentCost + budgetAllocation.miscCost;
  const allocationPercentage = totalAllocated > 0 && project.totalBudget > 0
    ? (totalAllocated / project.totalBudget) * 100
    : 0;

  const handleUpdateBudget = async () => {
    setSaving(true);
    try {
      await apiService.updateProject(project.id, { ...budgetAllocation });
      alert('Budget allocation updated successfully!');
    } catch (e) {
      alert('Failed to update budget.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this project?')) return;
    await apiService.deleteProject(project.id);
    navigate('/projects');
  };

  const statusLabel = (s: string) => {
    const map: Record<string, string> = { planning: 'Planning', in_progress: 'In Progress', completed: 'Completed', on_hold: 'On Hold' };
    return map[s] || s;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/projects')} className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-2xl font-semibold text-gray-800">{project.name}</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="danger" onClick={handleDelete}>
            <Trash2 className="w-4 h-4 inline mr-2" />Delete
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project Details */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Project Details</h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-gray-600">Client Name</p>
              <p className="text-base font-medium text-gray-900">{project.client}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Status</p>
              <div className="mt-1">
                <Badge variant={project.status === 'completed' ? 'default' : project.status === 'in_progress' ? 'success' : 'warning'}>
                  {statusLabel(project.status)}
                </Badge>
              </div>
            </div>
            {project.stage && (
              <div>
                <p className="text-sm text-gray-600">Stage</p>
                <p className="text-base text-gray-900">{project.stage}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-gray-600">Timeline</p>
              <p className="text-base text-gray-900">{project.startDate} → {project.endDate}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Budget</p>
              <p className="text-2xl font-bold text-gray-900">₹{(project.totalBudget / 1_000_000).toFixed(2)}M</p>
            </div>
            {project.totalSpent !== undefined && (
              <div>
                <p className="text-sm text-gray-600">Total Spent</p>
                <p className="text-xl font-semibold text-red-600">₹{(project.totalSpent / 1_000_000).toFixed(2)}M</p>
              </div>
            )}
          </div>
        </div>

        {/* Budget Allocation */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Budget Allocation</h2>
          <div className="space-y-4">
            {(['materialCost', 'labourCost', 'equipmentCost', 'miscCost'] as const).map((field) => {
              const labels: Record<string, string> = { materialCost: 'Material Cost (₹)', labourCost: 'Labour Cost (₹)', equipmentCost: 'Equipment Cost (₹)', miscCost: 'Miscellaneous Cost (₹)' };
              return (
                <div key={field}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{labels[field]}</label>
                  <input type="number" value={budgetAllocation[field]}
                    onChange={(e) => setBudgetAllocation({ ...budgetAllocation, [field]: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              );
            })}
            <Button onClick={handleUpdateBudget} className="w-full" disabled={saving}>
              {saving ? 'Saving...' : 'Update Budget'}
            </Button>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Budget Allocation Progress</h2>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Allocated: ₹{(totalAllocated / 1_000_000).toFixed(2)}M</span>
            <span className="text-gray-600">Total: ₹{(project.totalBudget / 1_000_000).toFixed(2)}M</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${allocationPercentage > 100 ? 'bg-red-500' : allocationPercentage > 90 ? 'bg-orange-500' : 'bg-green-500'}`}
              style={{ width: `${Math.min(allocationPercentage, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-sm">
            <span className={`font-medium ${allocationPercentage > 100 ? 'text-red-600' : allocationPercentage > 90 ? 'text-orange-600' : 'text-green-600'}`}>
              {allocationPercentage.toFixed(1)}% Allocated
            </span>
            {allocationPercentage > 100 && (
              <span className="text-red-600 font-medium">Over budget by ₹{((totalAllocated - project.totalBudget) / 1_000_000).toFixed(2)}M</span>
            )}
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Materials', value: budgetAllocation.materialCost, color: 'blue' },
            { label: 'Labour', value: budgetAllocation.labourCost, color: 'green' },
            { label: 'Equipment', value: budgetAllocation.equipmentCost, color: 'orange' },
            { label: 'Miscellaneous', value: budgetAllocation.miscCost, color: 'purple' },
          ].map(({ label, value, color }) => (
            <div key={label} className={`p-4 bg-${color}-50 rounded-lg`}>
              <p className="text-xs text-gray-600 mb-1">{label}</p>
              <p className="text-lg font-semibold text-gray-900">₹{(value / 1_000_000).toFixed(2)}M</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
