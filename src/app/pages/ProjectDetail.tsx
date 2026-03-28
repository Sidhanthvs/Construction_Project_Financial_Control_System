import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Trash2 } from 'lucide-react';
import Badge from '../components/Badge';
import Button from '../components/Button';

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
  client: string;
  startDate: string;
  endDate: string;
  totalBudget: number;
  status: 'Active' | 'Completed';
}

interface ProjectResponse {
  project?: ProjectItem;
  error?: string;
}

async function parseResponse(response: Response): Promise<ProjectResponse> {
  const raw = await response.text();
  if (!raw) {
    return {};
  }
  try {
    return JSON.parse(raw) as ProjectResponse;
  } catch {
    return { error: `Invalid server response (HTTP ${response.status}).` };
  }
}

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState<ProjectItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [budgetAllocation, setBudgetAllocation] = useState({
    materialCost: 0,
    labourCost: 0,
    equipmentCost: 0,
    miscCost: 0,
  });

  const loadProject = async () => {
    if (!id) {
      setError('Project not found.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${id}/`, {
        method: 'GET',
        credentials: 'include',
      });
      const data = await parseResponse(response);
      if (!response.ok || !data.project) {
        throw new Error(data.error || `Unable to load project (HTTP ${response.status}).`);
      }
      setProject(data.project);
      setBudgetAllocation({
        materialCost: data.project.totalBudget,
        labourCost: 0,
        equipmentCost: 0,
        miscCost: 0,
      });
    } catch (loadError) {
      setProject(null);
      setError(loadError instanceof Error ? loadError.message : 'Project not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProject();
  }, [id]);

  const totalAllocated = useMemo(
    () =>
      budgetAllocation.materialCost +
      budgetAllocation.labourCost +
      budgetAllocation.equipmentCost +
      budgetAllocation.miscCost,
    [budgetAllocation]
  );

  const allocationPercentage = useMemo(() => {
    if (!project || project.totalBudget <= 0) {
      return 0;
    }
    return (totalAllocated / project.totalBudget) * 100;
  }, [totalAllocated, project]);

  const handleUpdateBudget = async () => {
    if (!project) {
      return;
    }

    setError(null);

    try {
      const response = await fetch(`/api/projects/${project.id}/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          name: project.name,
          client: project.client,
          startDate: project.startDate,
          endDate: project.endDate,
          status: project.status,
          totalBudget: totalAllocated,
        }),
      });
      const data = await parseResponse(response);
      if (!response.ok || !data.project) {
        throw new Error(data.error || `Unable to update budget (HTTP ${response.status}).`);
      }
      setProject(data.project);
      alert('Budget allocation updated successfully.');
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Unable to update budget.');
    }
  };

  const handleDelete = async () => {
    if (!project) {
      return;
    }
    if (!confirm('Are you sure you want to delete this project?')) {
      return;
    }

    try {
      const response = await fetch(`/api/projects/${project.id}/`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await parseResponse(response);
      if (!response.ok) {
        throw new Error(data.error || `Unable to delete project (HTTP ${response.status}).`);
      }
      navigate('/projects');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete project.');
    }
  };

  if (loading) {
    return <div className="text-sm text-gray-600">Loading project...</div>;
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Project not found</p>
        {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
        <Button onClick={() => navigate('/projects')} className="mt-4">
          Back to Projects
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/projects')}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-2xl font-semibold text-gray-800">{project.name}</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="danger" onClick={handleDelete}>
            <Trash2 className="w-4 h-4 inline mr-2" />
            Delete
          </Button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                <Badge variant={project.status === 'Active' ? 'success' : 'default'}>{project.status}</Badge>
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-600">Timeline</p>
              <p className="text-base text-gray-900">
                {project.startDate} to {project.endDate}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-600">Total Budget</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(project.totalBudget)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Budget Allocation</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Material Cost (₹)</label>
              <input
                type="number"
                min={0}
                value={budgetAllocation.materialCost}
                onChange={(event) =>
                  setBudgetAllocation({
                    ...budgetAllocation,
                    materialCost: Number(event.target.value),
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Labour Cost (₹)</label>
              <input
                type="number"
                min={0}
                value={budgetAllocation.labourCost}
                onChange={(event) =>
                  setBudgetAllocation({
                    ...budgetAllocation,
                    labourCost: Number(event.target.value),
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Equipment Cost (₹)</label>
              <input
                type="number"
                min={0}
                value={budgetAllocation.equipmentCost}
                onChange={(event) =>
                  setBudgetAllocation({
                    ...budgetAllocation,
                    equipmentCost: Number(event.target.value),
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Miscellaneous Cost (₹)</label>
              <input
                type="number"
                min={0}
                value={budgetAllocation.miscCost}
                onChange={(event) =>
                  setBudgetAllocation({
                    ...budgetAllocation,
                    miscCost: Number(event.target.value),
                  })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <Button onClick={handleUpdateBudget} className="w-full">
              Update Budget
            </Button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Budget Allocation Progress</h2>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Allocated: {formatCurrency(totalAllocated)}</span>
            <span className="text-gray-600">Total: {formatCurrency(project.totalBudget)}</span>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                allocationPercentage > 100
                  ? 'bg-red-500'
                  : allocationPercentage > 90
                  ? 'bg-orange-500'
                  : 'bg-green-500'
              }`}
              style={{ width: `${Math.min(allocationPercentage, 100)}%` }}
            ></div>
          </div>

          <div className="flex justify-between text-sm">
            <span
              className={`font-medium ${
                allocationPercentage > 100
                  ? 'text-red-600'
                  : allocationPercentage > 90
                  ? 'text-orange-600'
                  : 'text-green-600'
              }`}
            >
              {allocationPercentage.toFixed(1)}% Allocated
            </span>
            {allocationPercentage > 100 && (
              <span className="text-red-600 font-medium">
                Over budget by {formatCurrency(totalAllocated - project.totalBudget)}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
