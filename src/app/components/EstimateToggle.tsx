import React from 'react';

interface EstimateToggleProps {
    isSmartMode: boolean;
    onChange: (isSmart: boolean) => void;
}

export default function EstimateToggle({ isSmartMode, onChange }: EstimateToggleProps) {
    return (
        <div className="flex bg-gray-100 p-1 rounded-lg w-fit mx-auto mb-8 shadow-inner">
            <button
                type="button"
                onClick={() => onChange(false)}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-all ${!isSmartMode
                        ? 'bg-white shadow-sm text-blue-600'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
            >
                Standard Estimate
            </button>
            <button
                type="button"
                onClick={() => onChange(true)}
                className={`px-6 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${isSmartMode
                        ? 'bg-blue-600 shadow-sm text-white'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
            >
                <span>Smart Estimate (AI)</span>
                <span className="text-xs bg-blue-500 text-white rounded px-1">Beta</span>
            </button>
        </div>
    );
}
