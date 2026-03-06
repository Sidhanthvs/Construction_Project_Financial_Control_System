import React from 'react';
import { Download } from 'lucide-react';
import Button from './Button';
import { mlService } from '../../lib/mlService';

interface ResultCardProps {
    isSmartMode: boolean;
    ruleBasedCost: number;
    predictedCost: number | null;
    confidenceScore: number;
    logId: number | null;
}

export default function ResultCard({
    isSmartMode,
    ruleBasedCost,
    predictedCost,
    confidenceScore,
    logId
}: ResultCardProps) {

    const handleDownload = () => {
        if (logId) {
            mlService.downloadReport(logId);
        }
    };

    const formatCurrency = (val: number) =>
        new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col h-full">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold text-gray-800">Estimation Result</h3>
                {logId && (
                    <Button variant="outline" onClick={handleDownload} className="text-xs px-3 py-1 flex items-center gap-1">
                        <Download className="w-3 h-3" /> Report
                    </Button>
                )}
            </div>

            <div className="flex-grow space-y-6">
                <div>
                    <p className="text-sm text-gray-500 mb-1">Standard (Rule-Based) Estimate</p>
                    <p className="text-2xl font-bold text-gray-800">{formatCurrency(ruleBasedCost)}</p>
                </div>

                {isSmartMode && predictedCost !== null && (
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 relative overflow-hidden">
                        <div className="absolute top-0 right-0 bg-blue-500 text-white text-[10px] uppercase font-bold px-2 py-1 rounded-bl-lg">
                            AI Predicted
                        </div>
                        <p className="text-sm text-blue-700 mb-1 font-medium">Smart Machine Learning Estimate</p>
                        <p className="text-3xl font-extrabold text-blue-900">{formatCurrency(predictedCost)}</p>

                        <div className="mt-4 flex items-center gap-2">
                            <div className="text-xs font-semibold text-blue-800 bg-blue-100 px-2 py-1 rounded">
                                {confidenceScore}% Confidence Score
                            </div>
                            <div className="text-xs text-gray-500">
                                Difference: {formatCurrency(Math.abs(predictedCost - ruleBasedCost))}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {!logId && (
                <div className="mt-6 p-4 bg-gray-50 text-center text-sm text-gray-500 rounded-lg">
                    Submit the form to see calculation results.
                </div>
            )}
        </div>
    );
}
