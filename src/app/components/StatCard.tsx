import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  trend?: 'up' | 'down';
  trendValue?: string;
  accentColor: 'green' | 'red' | 'blue' | 'orange';
  icon?: LucideIcon;
}

export default function StatCard({ title, value, trend, trendValue, accentColor, icon: Icon }: StatCardProps) {
  const colorClasses = {
    green: 'border-green-200 bg-green-50',
    red: 'border-red-200 bg-red-50',
    blue: 'border-blue-200 bg-blue-50',
    orange: 'border-orange-200 bg-orange-50',
  };

  const iconColorClasses = {
    green: 'text-green-600',
    red: 'text-red-600',
    blue: 'text-blue-600',
    orange: 'text-orange-600',
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm border-l-4 ${colorClasses[accentColor]} p-6`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-800">{value}</p>
          
          {trend && trendValue && (
            <div className="flex items-center gap-1 mt-2">
              {trend === 'up' ? (
                <TrendingUp className="w-4 h-4 text-green-600" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-600" />
              )}
              <span className={`text-sm ${trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                {trendValue}
              </span>
            </div>
          )}
        </div>
        
        {Icon && (
          <div className={`p-3 rounded-lg ${colorClasses[accentColor]}`}>
            <Icon className={`w-6 h-6 ${iconColorClasses[accentColor]}`} />
          </div>
        )}
      </div>
    </div>
  );
}
