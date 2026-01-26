
import React from 'react';
import { Category, Budget } from '../types';
import { MaterialCard } from '../components/MaterialCard';
import { Target, TrendingUp, Calendar } from 'lucide-react';

interface BudgetManagerProps {
  categories: Category[];
  budgets: Budget[];
  onUpdateBudgets: (budgets: Budget[]) => void;
}

const BudgetManager: React.FC<BudgetManagerProps> = ({ categories, budgets, onUpdateBudgets }) => {
  const updateLimit = (catId: string, type: 'weekly' | 'monthly', value: string) => {
    const val = value === '' ? undefined : parseFloat(value);
    
    onUpdateBudgets(prev => {
      const existing = prev.find(b => b.categoryId === catId);
      if (existing) {
        return prev.map(b => b.categoryId === catId ? {
          ...b,
          [type === 'weekly' ? 'weeklyLimit' : 'monthlyLimit']: val
        } : b);
      } else {
        return [...prev, {
          categoryId: catId,
          [type === 'weekly' ? 'weeklyLimit' : 'monthlyLimit']: val
        }];
      }
    });
  };

  return (
    <div className="p-4 space-y-6">
      <header className="bg-slate-800 text-white p-6 rounded-3xl space-y-2">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Target size={24} className="text-blue-400" /> Budgeting
        </h2>
        <p className="text-slate-400 text-sm">
          Set deterministic limits for each category. We'll alert you at 80% and 100% consumption.
        </p>
      </header>

      <div className="space-y-4">
        {categories.map(cat => {
          const budget = budgets.find(b => b.categoryId === cat.id);
          return (
            <MaterialCard key={cat.id} className="space-y-4">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-50">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl" style={{ backgroundColor: `${cat.color}15` }}>
                  {cat.icon}
                </div>
                <h3 className="font-bold text-slate-800">{cat.name}</h3>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-slate-400 font-bold text-[10px] uppercase">
                    <TrendingUp size={12} /> Weekly Limit
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                    <input 
                      type="number" 
                      value={budget?.weeklyLimit || ''}
                      onChange={(e) => updateLimit(cat.id, 'weekly', e.target.value)}
                      placeholder="No limit"
                      className="w-full pl-7 pr-3 py-3 bg-slate-50 border border-slate-100 rounded-xl font-bold text-slate-700 outline-none focus:border-blue-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-slate-400 font-bold text-[10px] uppercase">
                    <Calendar size={12} /> Monthly Limit
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                    <input 
                      type="number" 
                      value={budget?.monthlyLimit || ''}
                      onChange={(e) => updateLimit(cat.id, 'monthly', e.target.value)}
                      placeholder="No limit"
                      className="w-full pl-7 pr-3 py-3 bg-slate-50 border border-slate-100 rounded-xl font-bold text-slate-700 outline-none focus:border-blue-500 transition-colors"
                    />
                  </div>
                </div>
              </div>
            </MaterialCard>
          );
        })}
      </div>
      
      <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100 flex gap-4">
        <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
          <Info size={24} />
        </div>
        <div>
          <h4 className="font-bold text-blue-900 text-sm">Proactive Monitoring</h4>
          <p className="text-blue-700 text-xs leading-relaxed mt-1">
            Rules are applied instantly upon SMS detection. Limits are computed in real-time. No cloud required.
          </p>
        </div>
      </div>
    </div>
  );
};

// Fixed component definition: made className optional and added default value
const Info = ({ size, className = '' }: { size: number, className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
  </svg>
);

export default BudgetManager;
