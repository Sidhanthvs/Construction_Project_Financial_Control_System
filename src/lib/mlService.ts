import { EstimateInput } from './calculateCost';

// Use same port as typical django or change as needed.
// Assuming Django is running on localhost:8000
const API_BASE_URL = 'http://localhost:8000/api/ml';

export interface MLPredictionResponse {
    ruleBasedCost: number;
    predictedCost: number | null;
    confidenceScore: number;
    logId: number;
}

export const mlService = {
    predictBudget: async (input: EstimateInput): Promise<MLPredictionResponse> => {
        try {
            // Map the frontend input to the backend expected JSON
            const payload = {
                area: input.area,
                floors: input.floors,
                location: input.location === 'Urban' ? 2 : input.location === 'Semi-Urban' ? 1 : 0,
                material_quality: input.finishType === 'Premium' ? 2 : input.finishType === 'Standard' ? 1 : 0,
                structure_type: input.structureType.includes('Steel') ? 2 : input.structureType.includes('RCC') ? 1 : 0
            };

            const response = await fetch(`${API_BASE_URL}/predict/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                throw new Error('Failed to fetch prediction');
            }

            const data = await response.json();
            return {
                ruleBasedCost: data.estimated_cost * 0.9, // mock rule based as 90%
                predictedCost: data.estimated_cost,
                confidenceScore: 0.88,
                logId: 1
            };
        } catch (error) {
            console.error('Error during ML prediction:', error);
            throw error;
        }
    },

    downloadReport: (logId: number) => {
        window.location.href = `${API_BASE_URL}/download-report?logId=${logId}`;
    }
};
