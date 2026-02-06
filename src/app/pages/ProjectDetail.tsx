import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Trash2 } from 'lucide-react';
import Badge from '../components/Badge';
import Button from '../components/Button';
import { projects as initialProjects } from '../data/mockData';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const project = initialProjects.find(p => p.id === Number(id));

  const [budgetAllocation, setBudgetAllocation] = useState({
    materialCost: project?.materialCost || 0,
    labourCost: project?.labourCost || 0,
    equipmentCost: project?.equipmentCost || 0,
    miscCost: project?.miscCost || 0,
  });

  if (!project) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Project not found</p>
        <Button onClick={() => navigate('/projects')} className="mt-4">
          Back to Projects
        </Button>
      </div>
    );
  }

  const totalAllocated = 
    budgetAllocation.materialCost +
    budgetAllocation.labourCost +
    budgetAllocation.equipmentCost +
    budgetAllocation.miscCost;

  const allocationPercentage = (totalAllocated / project.totalBudget) * 100;

  const handleUpdateBudget = () => {
    alert('Budget allocation updated successfully!');
  };

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this project?')) {
      navigate('/projects');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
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
          <Button variant="outline">
            <Edit className="w-4 h-4 inline mr-2" />
            Edit
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            <Trash2 className="w-4 h-4 inline mr-2" />
            Delete
          </Button>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Card: Project Details */}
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
                <Badge variant={project.status === 'Active' ? 'success' : 'default'}>
                  {project.status}
                </Badge>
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
              <p className="text-2xl font-bold text-gray-900">
                ${(project.totalBudget / 1000000).toFixed(2)}M
              </p>
            </div>
          </div>
        </div>

        {/* Right Card: Budget Allocation */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Budget Allocation</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Material Cost ($)
              </label>
              <input
                type="number"
                value={budgetAllocation.materialCost}
                onChange={(e) => setBudgetAllocation({
                  ...budgetAllocation,
                  materialCost: Number(e.target.value)
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Labour Cost ($)
              </label>
              <input
                type="number"
                value={budgetAllocation.labourCost}
                onChange={(e) => setBudgetAllocation({
                  ...budgetAllocation,
                  labourCost: Number(e.target.value)
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Equipment Cost ($)
              </label>
              <input
                type="number"
                value={budgetAllocation.equipmentCost}
                onChange={(e) => setBudgetAllocation({
                  ...budgetAllocation,
                  equipmentCost: Number(e.target.value)
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Miscellaneous Cost ($)
              </label>
              <input
                type="number"
                value={budgetAllocation.miscCost}
                onChange={(e) => setBudgetAllocation({
                  ...budgetAllocation,
                  miscCost: Number(e.target.value)
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <Button onClick={handleUpdateBudget} className="w-full">
              Update Budget
            </Button>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Budget Allocation Progress</h2>
        
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">
              Allocated: ${(totalAllocated / 1000000).toFixed(2)}M
            </span>
            <span className="text-gray-600">
              Total: ${(project.totalBudget / 1000000).toFixed(2)}M
            </span>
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
            <span className={`font-medium ${
              allocationPercentage > 100
                ? 'text-red-600'
                : allocationPercentage > 90
                ? 'text-orange-600'
                : 'text-green-600'
            }`}>
              {allocationPercentage.toFixed(1)}% Allocated
            </span>
            {allocationPercentage > 100 && (
              <span className="text-red-600 font-medium">
                Over budget by ${((totalAllocated - project.totalBudget) / 1000000).toFixed(2)}M
              </span>
            )}
          </div>
        </div>

        {/* Breakdown */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-xs text-gray-600 mb-1">Materials</p>
            <p className="text-lg font-semibold text-gray-900">
              ${(budgetAllocation.materialCost / 1000000).toFixed(2)}M
            </p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg">
            <p className="text-xs text-gray-600 mb-1">Labour</p>
            <p className="text-lg font-semibold text-gray-900">
              ${(budgetAllocation.labourCost / 1000000).toFixed(2)}M
            </p>
          </div>
          <div className="p-4 bg-orange-50 rounded-lg">
            <p className="text-xs text-gray-600 mb-1">Equipment</p>
            <p className="text-lg font-semibold text-gray-900">
              ${(budgetAllocation.equipmentCost / 1000000).toFixed(2)}M
            </p>
          </div>
          <div className="p-4 bg-purple-50 rounded-lg">
            <p className="text-xs text-gray-600 mb-1">Miscellaneous</p>
            <p className="text-lg font-semibold text-gray-900">
              ${(budgetAllocation.miscCost / 1000000).toFixed(2)}M
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
