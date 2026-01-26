
import React from 'react';

interface BudgetProgressBarProps {
  current: number;
  limit: number;
  label: string;
  color: string;
}

export const BudgetProgressBar: React.FC<BudgetProgressBarProps> = ({ current, limit, label, color }) => {
  const percentage = Math.min((current / limit) * 100, 100);
  const isOver = current > limit;

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
        <span>{label}</span>
        <span className={isOver ? 'text-red-500 font-bold' : 'dark:text-slate-300'}>
          ₹{current.toLocaleString()} / ₹{limit.toLocaleString()}
        </span>
      </div>
      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <div 
          className="h-full transition-all duration-500 rounded-full"
          style={{ 
            width: `${percentage}%`, 
            backgroundColor: isOver ? '#ef4444' : color 
          }}
        />
      </div>
    </div>
  );
};
