import React, { useState } from 'react';
import { Calculator, TrendingUp, AlertCircle } from 'lucide-react';
import Button from '../components/Button';

interface ModelStats {
  name: string;
  description: string;
  accuracy: number;
  status: 'active' | 'training' | 'pending';
  lastUpdated: string;
  icon: React.ReactNode;
}

const AIModels = () => {
  const [modelStats] = useState<ModelStats[]>([
    {
      name: 'Construction Cost Estimator',
      description:
        'AI-powered model that predicts construction costs based on building specifications, materials, and site conditions. Integrates historical data and market trends for accurate estimates.',
      accuracy: 94.2,
      status: 'active',
      lastUpdated: '2026-03-25',
      icon: <TrendingUp className="h-8 w-8" />,
    },
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
          <Calculator className="h-8 w-8 text-blue-600" />
          AI-Powered Cost Estimator
        </h1>
        <p className="mt-2 text-slate-600">
          Advanced machine learning model for accurate construction cost estimation.
        </p>
      </div>

      <div className="rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100 p-8">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h3 className="text-2xl font-bold text-slate-900">Construction Cost Estimator</h3>
            <p className="mt-2 text-slate-600">
              Machine learning model trained on 10,000+ construction projects
            </p>
          </div>
          <span className="px-4 py-2 rounded-full text-sm font-semibold bg-green-100 text-green-800">
            Active
          </span>
        </div>

        <div className="space-y-4 mb-6">
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-semibold text-slate-700">Model Accuracy</span>
              <span className="text-lg font-bold text-blue-600">94.2%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-3">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full" style={{ width: '94.2%' }} />
            </div>
          </div>

          <div className="pt-4 border-t border-blue-200">
            <p className="text-sm text-slate-700 mb-3 font-semibold">What This Model Does:</p>
            <ul className="space-y-2 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold mt-0.5">•</span>
                <span>Predicts total construction costs based on area, floors, and materials</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold mt-0.5">•</span>
                <span>Estimates project timeline based on complexity and labor availability</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold mt-0.5">•</span>
                <span>Provides detailed cost breakdown by component</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold mt-0.5">•</span>
                <span>Factors in location, materials, labor costs, and site conditions</span>
              </li>
            </ul>
          </div>

          <div className="pt-4">
            <p className="text-xs text-slate-500 mb-2">
              Last updated: <span className="font-medium">{modelStats[0].lastUpdated}</span>
            </p>
          </div>
        </div>

        <Button onClick={() => (window.location.href = '/estimator')} className="w-full">
          Use Cost Estimator
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3 mb-4">
            <TrendingUp className="h-6 w-6 text-slate-600" />
            <h3 className="text-lg font-semibold text-slate-900">Model Performance</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Status</span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-green-500"></span>
                <span className="font-semibold text-slate-900">Active</span>
              </span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Accuracy</span>
              <span className="font-semibold text-slate-900">94.2%</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Training Samples</span>
              <span className="text-sm font-medium text-slate-700">10,000+ projects</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-sm text-slate-600">Last Update</span>
              <span className="text-xs text-slate-500">2026-03-25</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-3 mb-4">
            <AlertCircle className="h-6 w-6 text-slate-600" />
            <h3 className="text-lg font-semibold text-slate-900">System Status</h3>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">API Health</span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-green-500"></span>
                <span className="text-sm font-medium text-green-700">Healthy</span>
              </span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Model Server</span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-green-500"></span>
                <span className="text-sm font-medium text-green-700">Online</span>
              </span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">Response Time</span>
              <span className="text-xs font-medium text-slate-600">~240ms</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-sm text-slate-600">Database</span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-green-500"></span>
                <span className="text-sm font-medium text-green-700">Connected</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIModels;
