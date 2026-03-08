import React, { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import Button from '../components/Button';
import { parseJsonResponse } from '../utils/http';

interface SummaryTotals {
  totalBudget: number;
  totalSpent: number;
  remainingBudget: number;
  predictedFinalCost: number;
  pendingPayments: number;
  projectCount: number;
  expenseCount: number;
  paymentCount: number;
}

interface SummaryResponse {
  totals?: SummaryTotals;
  error?: string;
}

const defaultTotals: SummaryTotals = {
  totalBudget: 0,
  totalSpent: 0,
  remainingBudget: 0,
  predictedFinalCost: 0,
  pendingPayments: 0,
  projectCount: 0,
  expenseCount: 0,
  paymentCount: 0,
};

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  (typeof window !== 'undefined' && window.location.port === '5173' ? 'http://127.0.0.1:8000' : '');

export default function Reports() {
  const [totals, setTotals] = useState<SummaryTotals>(defaultTotals);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/finance/summary/', {
        method: 'GET',
        credentials: 'include',
      });
      const data = (await parseJsonResponse<SummaryResponse>(response)) as SummaryResponse;
      if (!response.ok) {
        throw new Error(data.error || `Failed to load reports data (HTTP ${response.status}).`);
      }
      setTotals(data.totals || defaultTotals);
    } catch (loadError) {
      setTotals(defaultTotals);
      setError(loadError instanceof Error ? loadError.message : 'Unable to load reports data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-800">Reports</h1>
        <p className="text-sm text-gray-600 mt-1">
          Export your current project and expense data.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Project Financial Summary</h3>
          <p className="text-sm text-gray-600 mb-4">Download all current project-level budget and spend data as PDF.</p>
          <a href={`${API_BASE_URL}/reports/export/pdf/`} target="_blank" rel="noreferrer">
            <Button className="w-full">
              <FileDown className="w-4 h-4 inline mr-2" />
              Download PDF
            </Button>
          </a>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Expense Report</h3>
          <p className="text-sm text-gray-600 mb-4">Download the latest expense rows as an Excel file.</p>
          <a href={`${API_BASE_URL}/reports/export/excel/`} target="_blank" rel="noreferrer">
            <Button variant="success" className="w-full">
              <FileSpreadsheet className="w-4 h-4 inline mr-2" />
              Download Excel
            </Button>
          </a>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Current Data Snapshot</h2>
        {loading ? (
          <p className="text-sm text-gray-500">Loading report stats...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-blue-600">{totals.projectCount}</p>
              <p className="text-sm text-gray-600 mt-1">Projects</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-green-600">{totals.expenseCount}</p>
              <p className="text-sm text-gray-600 mt-1">Expenses</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-orange-600">{totals.paymentCount}</p>
              <p className="text-sm text-gray-600 mt-1">Payments</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-red-600">{totals.pendingPayments}</p>
              <p className="text-sm text-gray-600 mt-1">Pending Payments</p>
            </div>
          </div>
        )}
      </div>

      {!loading && totals.projectCount === 0 && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg px-4 py-3 text-sm">
          No projects yet. Reports will become meaningful after you add project data.
        </div>
      )}
    </div>
  );
}
