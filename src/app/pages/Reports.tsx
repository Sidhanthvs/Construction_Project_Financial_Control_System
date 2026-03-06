import React from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import Button from '../components/Button';

export default function Reports() {
  const handleDownloadPDF = (reportName: string) => {
    alert(`Downloading ${reportName} as PDF...`);
  };

  const handleDownloadExcel = (reportName: string) => {
    alert(`Downloading ${reportName} as Excel...`);
  };

  const reports = [
    {
      id: 1,
      title: 'Project Financial Summary',
      description: 'Comprehensive financial overview of all active and completed projects',
      lastUpdated: '2026-02-05',
    },
    {
      id: 2,
      title: 'Monthly Expense Report',
      description: 'Detailed breakdown of expenses by category and project for the current month',
      lastUpdated: '2026-02-05',
    },
    {
      id: 3,
      title: 'Contractor Payment Report',
      description: 'Summary of all contractor payments including pending and completed transactions',
      lastUpdated: '2026-02-05',
    },
    {
      id: 4,
      title: 'Budget Variance Analysis',
      description: 'Analysis of budget vs actual spending with variance calculations',
      lastUpdated: '2026-02-05',
    },
    {
      id: 5,
      title: 'Cash Flow Projection',
      description: 'Projected cash flow for the next 6 months based on current trends',
      lastUpdated: '2026-02-05',
    },
    {
      id: 6,
      title: 'Project Timeline Report',
      description: 'Overview of project timelines with milestone tracking and completion status',
      lastUpdated: '2026-02-05',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-800">Reports</h1>
        <p className="text-sm text-gray-600 mt-1">
          Download detailed financial reports in PDF or Excel format
        </p>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reports.map((report) => (
          <div
            key={report.id}
            className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              {report.title}
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              {report.description}
            </p>
            <p className="text-xs text-gray-500 mb-4">
              Last updated: {report.lastUpdated}
            </p>
            
            <div className="flex gap-2">
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => handleDownloadPDF(report.title)}
              >
                <FileDown className="w-4 h-4 inline mr-2" />
                PDF
              </Button>
              <Button
                variant="success"
                className="flex-1"
                onClick={() => handleDownloadExcel(report.title)}
              >
                <FileSpreadsheet className="w-4 h-4 inline mr-2" />
                Excel
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Stats */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Report Generation Statistics</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <p className="text-3xl font-bold text-blue-600">47</p>
            <p className="text-sm text-gray-600 mt-1">Reports Generated This Month</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-green-600">156</p>
            <p className="text-sm text-gray-600 mt-1">Total Reports YTD</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-orange-600">23</p>
            <p className="text-sm text-gray-600 mt-1">Scheduled Reports</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-purple-600">8</p>
            <p className="text-sm text-gray-600 mt-1">Custom Reports</p>
          </div>
        </div>
      </div>

      {/* Recent Downloads */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">Recent Downloads</h2>
        </div>
        <div className="divide-y divide-gray-200">
          <div className="px-6 py-4 flex items-center justify-between hover:bg-gray-50">
            <div>
              <p className="text-sm font-medium text-gray-900">Project Financial Summary</p>
              <p className="text-xs text-gray-500">Downloaded on 2026-02-04 at 3:45 PM</p>
            </div>
            <span className="text-xs text-gray-500">PDF</span>
          </div>
          <div className="px-6 py-4 flex items-center justify-between hover:bg-gray-50">
            <div>
              <p className="text-sm font-medium text-gray-900">Monthly Expense Report</p>
              <p className="text-xs text-gray-500">Downloaded on 2026-02-03 at 11:20 AM</p>
            </div>
            <span className="text-xs text-gray-500">Excel</span>
          </div>
          <div className="px-6 py-4 flex items-center justify-between hover:bg-gray-50">
            <div>
              <p className="text-sm font-medium text-gray-900">Contractor Payment Report</p>
              <p className="text-xs text-gray-500">Downloaded on 2026-02-01 at 9:15 AM</p>
            </div>
            <span className="text-xs text-gray-500">PDF</span>
          </div>
        </div>
      </div>
    </div>
  );
}
