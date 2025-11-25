'use client';

import { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';

interface ChartCardProps {
  title: string;
  description?: string;
}

export default function ChartCard({ title, description }: ChartCardProps) {
  const [chartData, setChartData] = useState<number[]>([]);

  useEffect(() => {
    // Generate random data for demonstration
    // In real implementation, fetch from Supabase
    const data = Array.from({ length: 12 }, () => Math.floor(Math.random() * 100));
    setChartData(data);
  }, []);

  const maxValue = Math.max(...chartData, 1);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700/50">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-white mb-1">{title}</h3>
          {description && (
            <p className="text-sm text-slate-400">{description}</p>
          )}
        </div>
        <div className="p-2 bg-purple-600/20 rounded-lg">
          <TrendingUp className="w-5 h-5 text-purple-400" />
        </div>
      </div>

      {/* Simple Bar Chart */}
      <div className="space-y-2">
        {chartData.map((value, index) => {
          const percentage = (value / maxValue) * 100;
          return (
            <div key={index} className="flex items-center gap-3">
              <span className="text-xs text-slate-400 w-8">{months[index]}</span>
              <div className="flex-1 bg-slate-700/50 rounded-full h-6 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-end px-2 transition-all duration-500"
                  style={{ width: `${percentage}%` }}
                >
                  {percentage > 20 && (
                    <span className="text-xs text-white font-semibold">{value}</span>
                  )}
                </div>
              </div>
              {percentage <= 20 && (
                <span className="text-xs text-slate-400 w-8">{value}</span>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6 pt-4 border-t border-slate-700">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-400">Total</span>
          <span className="text-white font-semibold">
            {chartData.reduce((sum, val) => sum + val, 0)}
          </span>
        </div>
      </div>
    </div>
  );
}