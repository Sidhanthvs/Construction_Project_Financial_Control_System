import { costConfig } from './costConfig';

export interface EstimateInput {
    area: number;
    location: string;
    buildingType: string;
    soilType: string;
    floors: number;
    structureType: string;
    finishType: string;
    addOns: string[];
}

export function calculateStandardEstimate(input: EstimateInput): {
    baseCost: number;
    adjustments: number;
    addOnTotal: number;
    finalEstimatedCost: number;
} {
    const { area, location, soilType, finishType, addOns } = input;

    const baseRate = costConfig.baseRate[location] || 2000;
    const soilMult = costConfig.soilImpact[soilType] || 1.0;
    const finishMult = costConfig.finishingMultiplier[finishType] || 1.0;

    const baseCost = area * baseRate;

    const multTotal = soilMult * finishMult;
    const adjustments = (baseCost * multTotal) - baseCost;

    const addOnTotal = addOns.reduce((total, addon) => {
        return total + (costConfig.addOnCosts[addon] || 0);
    }, 0);

    const finalEstimatedCost = baseCost + adjustments + addOnTotal;

    return {
        baseCost,
        adjustments,
        addOnTotal,
        finalEstimatedCost
    };
}
