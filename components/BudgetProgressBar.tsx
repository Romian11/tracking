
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
  const exceededBy = current - limit;

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
        <div className="flex flex-col">
          <span>{label}</span>
          {isOver && (
            <span className="text-[9px] font-black text-red-500 uppercase tracking-tight">
              Overspent by ₹{exceededBy.toLocaleString()}
            </span>
          )}
        </div>
        <span className={isOver ? 'text-red-500 font-bold' : 'dark:text-slate-300'}>
          ₹{current.toLocaleString()} / ₹{limit.toLocaleString()}
        </span>
      </div>
      <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/50 dark:border-slate-700/50">
        <div 
          className="h-full transition-all duration-700 rounded-full ease-out"
          style={{ 
            width: `${percentage}%`, 
            backgroundColor: isOver ? '#ef4444' : color 
          }}
        />
      </div>
    </div>
  );
};
