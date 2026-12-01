
import React from 'react';

interface BudgetProgressBarProps {
  current: number;
  limit: number;
  label: string;
  color: string;
  isGoal?: boolean; // If true, exceeding is positive (emerald), else it's negative (red)
}

export const BudgetProgressBar: React.FC<BudgetProgressBarProps> = React.memo(({ current, limit, label, color, isGoal = false }) => {
  const percentage = Math.min((current / limit) * 100, 100);
  const isOver = current > limit;
  const exceededBy = current - limit;

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
        <div className="flex flex-col">
          <span>{label}</span>
          {isOver && (
            <span className={`text-[9px] font-black uppercase tracking-tight ${isGoal ? 'text-emerald-500' : 'text-red-500'}`}>
              {isGoal ? 'Surplus of' : 'Overspent by'} ₹{exceededBy.toLocaleString()}
            </span>
          )}
        </div>
        <span className={isOver ? (isGoal ? 'text-emerald-500 font-bold' : 'text-red-500 font-bold') : 'dark:text-slate-300'}>
          ₹{current.toLocaleString()} / ₹{limit.toLocaleString()}
        </span>
      </div>
      <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200/50 dark:border-slate-700/50">
        <div 
          className="h-full transition-all duration-700 rounded-full ease-out"
          style={{ 
            width: `${percentage}%`, 
            backgroundColor: isOver ? (isGoal ? '#10b981' : '#ef4444') : color 
          }}
        />
      </div>
    </div>
  );
});
