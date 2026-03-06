import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface BreakdownChartProps {
    baseCost: number;
    adjustments: number;
    addOnTotal: number;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28'];

export default function BreakdownChart({ baseCost, adjustments, addOnTotal }: BreakdownChartProps) {
    const data = [
        { name: 'Base Cost', value: baseCost },
        { name: 'Adjustments (Location/Soil/Finish)', value: adjustments },
        { name: 'Add-ons', value: addOnTotal }
    ].filter(d => d.value > 0);

    if (baseCost === 0) return null;

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col h-full">
            <h3 className="text-lg font-semibold text-gray-800 mb-6 border-b pb-2">Cost Breakdown</h3>
            <div className="flex-grow w-full" style={{ minHeight: '300px' }}>
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                        >
                            {data.map((_, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)} />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
