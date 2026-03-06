import React from 'react';
import { EstimateInput } from '../../lib/calculateCost';
import Button from './Button';

interface PredictionFormProps {
    formData: EstimateInput;
    onChange: (data: EstimateInput) => void;
    onSubmit: (e: React.FormEvent) => void;
    isLoading: boolean;
    isSmartMode: boolean;
}

const ADD_ONS_LIST = [
    { id: 'lift', label: 'Elevator / Lift' },
    { id: 'solar', label: 'Solar Panels' },
    { id: 'generator', label: 'Backup Generator' },
    { id: 'landscaping', label: 'Landscaping' }
];

export default function PredictionForm({ formData, onChange, onSubmit, isLoading, isSmartMode }: PredictionFormProps) {
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        onChange({ ...formData, [name]: name === 'area' || name === 'floors' ? Number(value) : value });
    };

    const handleCheckbox = (id: string, checked: boolean) => {
        if (checked) {
            onChange({ ...formData, addOns: [...formData.addOns, id] });
        } else {
            onChange({ ...formData, addOns: formData.addOns.filter(a => a !== id) });
        }
    };

    return (
        <form onSubmit={onSubmit} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">Project Requirements</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Built-up Area (sq.ft)</label>
                    <input
                        type="number"
                        name="area"
                        required
                        min="100"
                        value={formData.area || ''}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                    <select
                        name="location"
                        value={formData.location}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="Kochi">Kochi</option>
                        <option value="Trivandrum">Trivandrum</option>
                        <option value="Bangalore">Bangalore</option>
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Building Type</label>
                    <select
                        name="buildingType"
                        value={formData.buildingType}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="Residential">Residential</option>
                        <option value="Commercial">Commercial</option>
                        <option value="Villa">Villa</option>
                        <option value="Apartment">Apartment</option>
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Number of Floors</label>
                    <input
                        type="number"
                        name="floors"
                        min="1"
                        value={formData.floors}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Soil Type</label>
                    <select
                        name="soilType"
                        value={formData.soilType}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="Normal">Normal</option>
                        <option value="Soft">Soft (Requires Pilings)</option>
                        <option value="Rocky">Rocky</option>
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Finishing Quality</label>
                    <select
                        name="finishType"
                        value={formData.finishType}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="Basic">Basic</option>
                        <option value="Standard">Standard</option>
                        <option value="Premium">Premium</option>
                        <option value="Luxury">Luxury</option>
                    </select>
                </div>
            </div>

            <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Optional Add-ons</label>
                <div className="grid grid-cols-2 gap-3">
                    {ADD_ONS_LIST.map((addon) => (
                        <label key={addon.id} className="flex items-center space-x-2 text-sm text-gray-600">
                            <input
                                type="checkbox"
                                checked={formData.addOns.includes(addon.id)}
                                onChange={(e) => handleCheckbox(addon.id, e.target.checked)}
                                className="rounded text-blue-600 focus:ring-blue-500"
                            />
                            <span>{addon.label}</span>
                        </label>
                    ))}
                </div>
            </div>

            <div className="mt-8">
                <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full flex justify-center py-3"
                    variant={isSmartMode ? 'primary' : 'success'}
                >
                    {isLoading ? (
                        <span className="flex items-center gap-2">
                            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Calculaing...
                        </span>
                    ) : (
                        isSmartMode ? 'Generate Smart Prediction' : 'Calculate Standard Estimate'
                    )}
                </Button>
            </div>
        </form>
    );
}
