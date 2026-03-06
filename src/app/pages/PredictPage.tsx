import React, { useState } from 'react';
import PredictionForm from '../components/PredictionForm';
import EstimateToggle from '../components/EstimateToggle';
import ResultCard from '../components/ResultCard';
import BreakdownChart from '../components/BreakdownChart';
import { EstimateInput, calculateStandardEstimate } from '../../lib/calculateCost';
import { apiService } from '../../lib/apiService';
import { Activity } from 'lucide-react';

export default function PredictPage() {
    const [isSmartMode, setIsSmartMode] = useState<boolean>(false);
    const [formData, setFormData] = useState<EstimateInput>({
        area: 1000,
        location: 'Kochi',
        buildingType: 'Residential',
        soilType: 'Normal',
        floors: 1,
        structureType: 'RCC Framed',
        finishType: 'Standard',
        addOns: []
    });

    const [isLoading, setIsLoading] = useState(false);
    const [results, setResults] = useState<{
        ruleBasedCost: number;
        predictedCost: number | null;
        confidenceScore: number;
        logId: number | null;
        breakdown: { baseCost: number; adjustments: number; addOnTotal: number };
    }>({
        ruleBasedCost: 0,
        predictedCost: null,
        confidenceScore: 0,
        logId: null,
        breakdown: { baseCost: 0, adjustments: 0, addOnTotal: 0 }
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            if (isSmartMode) {
                // Call Django Smart Estimator API
                const response = await apiService.predictBudget({
                    area: formData.area,
                    location: formData.location,
                    buildingType: formData.buildingType,
                    soilType: formData.soilType,
                    finishType: formData.finishType,
                    floors: formData.floors,
                    structureType: formData.structureType,
                    addOns: formData.addOns,
                });

                const standardDetails = calculateStandardEstimate(formData);
                setResults({
                    ruleBasedCost: response.ruleBasedCost,
                    predictedCost: response.predictedCost,
                    confidenceScore: response.confidenceScore,
                    logId: response.logId,
                    breakdown: {
                        baseCost: standardDetails.baseCost,
                        adjustments: standardDetails.adjustments,
                        addOnTotal: standardDetails.addOnTotal,
                    }
                });
            } else {
                // Standard rule-based calculation (local, no API needed)
                const localResults = calculateStandardEstimate(formData);
                setResults({
                    ruleBasedCost: localResults.finalEstimatedCost,
                    predictedCost: null,
                    confidenceScore: 0,
                    logId: null,
                    breakdown: {
                        baseCost: localResults.baseCost,
                        adjustments: localResults.adjustments,
                        addOnTotal: localResults.addOnTotal,
                    }
                });
            }
        } catch (error) {
            console.error(error);
            alert('Failed to generate estimation. Make sure Django server is running.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <Activity className="w-8 h-8 text-blue-600" />
                <h1 className="text-2xl font-semibold text-gray-800">Smart Construction Estimator</h1>
            </div>
            <p className="text-gray-600">
                Generate highly accurate project budget estimations instantly using standard rules or AI ML predictions.
            </p>

            <EstimateToggle isSmartMode={isSmartMode} onChange={setIsSmartMode} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <PredictionForm
                        formData={formData}
                        onChange={setFormData}
                        onSubmit={handleSubmit}
                        isLoading={isLoading}
                        isSmartMode={isSmartMode}
                    />
                </div>
                <div className="space-y-6">
                    <ResultCard
                        isSmartMode={isSmartMode}
                        ruleBasedCost={results.ruleBasedCost}
                        predictedCost={results.predictedCost}
                        confidenceScore={results.confidenceScore}
                        logId={results.logId}
                    />
                    <BreakdownChart {...results.breakdown} />
                </div>
            </div>
        </div>
    );
}
